"""On-device OCR suggestions only. The watchman must verify the plate."""
import base64
import binascii
import re
import threading
import logging
from io import BytesIO
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()
PLATE = re.compile(r'[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}')
# State/UT prefixes for the standard registration layout. Keep manual lookup
# available for registrations outside this supported OCR format.
STATE_CODES = frozenset('AN AP AR AS BR CG CH DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TN TR TS TG UA UK UP WB'.split())
MAX_BYTES = 4 * 1024 * 1024
_reader = None
_lock = threading.Lock()

class ScanImage(BaseModel):
    image: str = Field(max_length=5600000)
    fast: bool = False
    contrast: bool = False


def candidates(results):
    """Combine adjacent OCR fragments, including the two-line plate layout."""
    boxes = []
    for bounds, text, confidence in results:
        text = re.sub(r'[^A-Z0-9]', '', text.upper())
        if not text or text == 'IND':
            continue
        xs, ys = zip(*bounds)
        boxes.append((min(xs), min(ys), max(xs), max(ys), text, float(confidence)))
    boxes.sort(key=lambda b: (b[1], b[0]))
    found = {}
    def add(text, score):
        if PLATE.fullmatch(text):
            found[text] = max(found.get(text, 0), score)
    for b in boxes:
        add(b[4], b[5])
    # Group nearby fragments by row; never concatenate distant unrelated rows.
    rows = []
    for b in boxes:
        cy = (b[1]+b[3])/2
        row = next((r for r in rows if abs(cy-(r[0][1]+r[0][3])/2) <= .55*max(b[3]-b[1],r[0][3]-r[0][1])), None)
        if row is None:
            rows.append([b])
        else:
            row.append(b)
    groups = []
    for row in rows:
        row.sort(key=lambda b:b[0])
        for i in range(len(row)):
            for j in range(i,min(i+4,len(row))):
                part = row[i:j+1]
                if any(y[0]-x[2] > 2.5*max(x[3]-x[1],y[3]-y[1]) for x,y in zip(part,part[1:])):
                    break
                s=''.join(b[4] for b in part)
                score=min(b[5] for b in part)
                add(s,score)
                groups.append((min(b[0] for b in part),min(b[1] for b in part),max(b[2] for b in part),max(b[3] for b in part),s,score))
    for a in groups:
        for b in groups:
            if a[3] <= b[1] and b[1]-a[3] <= 1.5*max(a[3]-a[1],b[3]-b[1]) and min(a[2],b[2])>max(a[0],b[0]):
                add(a[4]+b[4],min(a[5],b[5]))
    return found

def rank_candidates(found):
    """Keep valid prefixes; offer narrow NH/HH -> MH as a reviewable suggestion.

    Confidence is the original OCR score, not confidence in the correction.
    Never rewrite a valid state prefix or any other part of the registration.
    """
    ranked = {}
    for raw, score in found.items():
        if not PLATE.fullmatch(raw):
            continue
        prefix = raw[:2]
        corrected = prefix in ('NH', 'HH')
        if prefix not in STATE_CODES and not corrected:
            continue
        plate = 'MH' + raw[2:] if corrected else raw
        score = max(0.0, min(1.0, float(score)))
        rank = score * (0.85 if corrected else 1.0)
        item = {'plate': plate, 'confidence': round(score, 3),
                'corrected': corrected, 'raw_plate': raw, 'rank': rank}
        prev = ranked.get(plate)
        # Prefer a direct observation of this plate over a corrected one.
        if prev is None or (prev['corrected'] and not corrected) or (
            prev['corrected'] == corrected and rank > prev['rank']):
            ranked[plate] = item
    return [{k:v for k,v in item.items() if k != 'rank'} for item in
            sorted(ranked.values(), key=lambda item: (-item['rank'], item['plate']))[:5]]


def get_reader():
    global _reader
    if _reader is None:
        import easyocr
        _reader = easyocr.Reader(['en'], gpu=False, download_enabled=False)
    return _reader


@router.on_event('startup')
def prewarm_ocr():
    # Load the installed model outside the first camera request. Prediction
    # endpoints can continue to serve while this background thread loads OCR.
    def load():
        with _lock:
            try:
                get_reader()
            except Exception:
                logging.getLogger(__name__).warning('OCR preload failed; next scan will retry initialization.')
    threading.Thread(target=load, daemon=True, name='anpr-preload').start()


@router.post('/anpr/recognize')
def recognize(body: ScanImage):
    global _reader
    from PIL import Image, ImageOps
    try:
        raw = base64.b64decode(body.image, validate=True)
        if len(raw)>MAX_BYTES or not raw:
            raise ValueError('size')
        with Image.open(BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width*im.height>12000000:
                raise ValueError('format or dimensions')
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((960,960) if body.fast else (1600,1600))
            import numpy as np
            rgb = np.asarray(im)
    except (ValueError, OSError, binascii.Error, Image.DecompressionBombError):
        raise HTTPException(400,'Use a clear JPEG, PNG or WebP image under 4 MB and 12 megapixels.')
    if not _lock.acquire(blocking=False):
        raise HTTPException(429,'OCR is busy. Please try again.')
    try:
        import cv2
        reader = get_reader()
        gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
        if not body.fast and max(gray.shape)<1000:
            factor=min(2,1600/max(gray.shape))
            gray=cv2.resize(gray,None,fx=factor,fy=factor,interpolation=cv2.INTER_CUBIC)
        # Upscale small centered camera crops; keep the fast OCR canvas bounded.
        if body.fast and max(gray.shape)<900:
            factor=min(1.5, 960/max(gray.shape))
            gray=cv2.resize(gray,None,fx=factor,fy=factor,interpolation=cv2.INTER_CUBIC)
        contrast=cv2.createCLAHE(clipLimit=2.0,tileGridSize=(8,8)).apply(gray)
        found={}; raw_text=[]
        passes = (contrast if body.contrast else gray,) if body.fast else (gray, contrast)
        for image in passes:
            results=reader.readtext(image,detail=1,allowlist='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',workers=0, **({'canvas_size':960, 'mag_ratio':1.0} if body.fast else {}))
            raw_text.extend(str(x[1]) for x in results[:20])
            for plate,score in candidates(results[:60]).items():
                found[plate]=max(found.get(plate,0),score)
        return {'candidates':rank_candidates(found), 'raw_text':list(dict.fromkeys(raw_text))[:30]}
    except Exception:
        raise HTTPException(503,'OCR unavailable. Check that EasyOCR and its English models are installed; or enter the plate manually.')
    finally:
        _lock.release()
