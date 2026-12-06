import React, { useState, useRef, useEffect } from 'react';
import api from '../../services/api';

const normalize = text => text.toUpperCase().replace(/[^A-Z0-9]/g, '');
const AUTO_SCAN_SECONDS = 10;
const valid = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;

function takeFrame(v, maxSize, crop = false) {
  const c=document.createElement('canvas');
  const w=v.videoWidth, h=v.videoHeight;
  const sw=crop?Math.round(w*.88):w, sh=crop?Math.round(h*.58):h;
  const scale=Math.min(1,maxSize/Math.max(sw,sh));
  c.width=Math.max(1,Math.round(sw*scale)); c.height=Math.max(1,Math.round(sh*scale));
  c.getContext('2d').drawImage(v,Math.round((w-sw)/2),Math.round((h-sh)/2),sw,sh,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',0.85);
}

export default function NumberPlateScanner({ onConfirmed }) {
  const [open, setOpen] = useState(true);
  const [image, setImage] = useState('');
  const [plate, setPlate] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [matches, setMatches] = useState(null);
  const [possible, setPossible] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [camera, setCamera] = useState(false);
  const [remaining, setRemaining] = useState(AUTO_SCAN_SECONDS);
  const [verified, setVerified] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const video = useRef(null);
  const stream = useRef(null);
  const locked = useRef(false);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; stream.current?.getTracks().forEach(t=>t.stop()); }, []);
  // A single sequential OCR request at a time. Stop at the 10-second deadline.
  useEffect(() => {
    if (!camera || !video.current) return;
    const v = video.current;
    v.srcObject = stream.current;
    const g = generation.current;
    const controller = new AbortController();
    const deadline = Date.now() + AUTO_SCAN_SECONDS * 1000;
    let stopped = false, best = null, retryTimer, attempt = 0;
    const current = () => !stopped && generation.current === g;
    const stopStream = () => {
      stream.current?.getTracks().forEach(t=>t.stop());
      stream.current = null;
      setCamera(false);
    };
    const finish = (text) => {
      if (!current()) return;
      stopped = true;
      controller.abort();
      clearTimeout(retryTimer);
      clearInterval(ticker);
      clearTimeout(limit);
      setMessage(text);
      setScanStatus('');
      stopStream();
    };
    const ticker = setInterval(() => {
      if (current()) setRemaining(Math.max(0, Math.ceil((deadline-Date.now())/1000)));
    }, 200);
    const limit = setTimeout(() => {
      if (!current()) return;
      setRemaining(0);
      if (best) {
        setImage(best.frame); setSuggestions(best.items); setPlate(best.items[0].plate);
        finish('Scan time ended. Verify the suggested number and search manually.');
      } else finish('No reliable plate found within 10 seconds. Reopen the camera or enter the plate manually.');
    }, AUTO_SCAN_SECONDS * 1000);
    const schedule = (ms) => { if(current()) retryTimer = setTimeout(run, ms); };
    async function run() {
      if (!current() || Date.now() >= deadline) return;
      if (v.readyState < 2 || !v.videoWidth) { schedule(200); return; }
      try {
        const frame = takeFrame(v, 960, attempt % 2 === 0);
        setScanStatus('Scanning number plate...');
        const r = await api.post('/anpr/recognize', {
          image: frame.split(',')[1], fast: true, contrast: (attempt++ % 2) === 0
        }, { signal: controller.signal, timeout: Math.max(1, deadline-Date.now()) });
        if (!current() || Date.now() >= deadline) return;
        const rank = x => x.confidence * (x.corrected ? 0.85 : 1);
        const items = (r.candidates || []).filter(x=>valid.test(x.plate) && Number.isFinite(x.confidence)).sort((a,b)=>rank(b)-rank(a));
        if (items.length && (!best || rank(items[0])>rank(best.items[0]))) best={frame,items};
        if (!items.length || rank(items[0]) < 0.60) {
          setScanStatus('Searching... hold one clear plate close to the camera.');
          schedule(300); return;
        }
        setImage(frame); setSuggestions(items); setPlate(items[0].plate);
        setScanStatus('Plate detected. Finding current booking...');
        // Lookup is read-only. Entry/exit always requires a separate confirmation.
        try {
          const result = await api.post('/anpr/lookup', {plate:items[0].plate}, {signal:controller.signal, timeout:Math.max(1,deadline-Date.now())});
          if (!current() || Date.now() >= deadline) return;
          const found = result.matches || [];
          setMatches(found); setPossible(result.possible || []);
          finish(found.length===1?'Booking found. Verify the actual vehicle number before confirming.':found.length>1?'Multiple matching bookings. Use manual assistance.':result.possible?.length?'Similar booking found. Compare the plate and select the correct number.':'No current booking found. Verify the number or search manually.');
        } catch(e) {
          if(current()) finish('Plate detected, but booking lookup failed. Verify the number and search manually.');
        }
      } catch(e) {
        if(current()) { setScanStatus('Scanner is busy or unavailable. Retrying...'); schedule(400); }
      }
    }
    setRemaining(AUTO_SCAN_SECONDS);
    setScanStatus('Center one clear number plate in the camera.');
    schedule(250);
    return () => {
      stopped = true; controller.abort(); clearTimeout(retryTimer); clearInterval(ticker); clearTimeout(limit);
    };
  }, [camera]);
  function stopCamera() { generation.current++; stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null; setCamera(false); setScanStatus(''); }
  function resetResult() { setPossible([]); setVerified(false); setSuggestions([]); setMatches(null); setMessage(''); setPlate(''); }
  function close() { stopCamera(); setOpen(false); setImage(''); resetResult(); }
  async function work(fn) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setMessage('');
    try { await fn(); } catch(e) { setMessage(e.message || 'Request failed. Please try again.'); }
    finally { locked.current=false; setBusy(false); }
  }
  function selectFile(e) {
    const file=e.target.files?.[0]; e.target.value=''; if(!file) return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4*1024*1024){setMessage('Use a JPEG, PNG or WebP image under 4 MB.');return;}
    work(async()=>{stopCamera(); resetResult(); setImage(''); const data=await new Promise((resolve,reject)=>{const reader=new FileReader(); reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Image could not be read.'));reader.readAsDataURL(file);});setImage(data);});
  }
  async function startCamera(){
    work(async()=>{
      if(!navigator.mediaDevices?.getUserMedia) throw new Error('Camera requires localhost or HTTPS. You can upload a photo instead.');
      const g=++generation.current;
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
      if(g!==generation.current){s.getTracks().forEach(t=>t.stop());return;}
      stream.current=s;setCamera(true);setImage('');resetResult();
    });
  }
  function capture(){
    const v=video.current;if(!v?.videoWidth){setMessage('Camera is not ready.');return;}
    setImage(takeFrame(v, 1280));resetResult();stopCamera();
  }
  function scan(){work(async()=>{resetResult();const r=await api.post('/anpr/recognize',{image:image.split(',')[1]},{timeout:125000});const s=r.candidates||[];setSuggestions(s);if(s.length)setPlate(s[0].plate);setMessage(s.length?'Check the suggested plate against the actual vehicle before searching.':'No valid plate detected. Enter the plate manually or retake a clear close-up.');});}
  function changePlate(v){setPossible([]);setVerified(false);setPlate(normalize(v));setMatches(null);setMessage('');}
  function lookup(value=plate, suggest=true){work(async()=>{setPlate(value);setVerified(false);setMatches(null);setPossible([]);const r=await api.post('/anpr/lookup',{plate:value,suggest});setMatches(r.matches||[]);setPossible(r.possible||[]);if(!r.matches?.length)setMessage(r.possible?.length?'Possible match — compare the physical plate before selecting.':'No current booking for this plate in your organization.');else if(r.matches.length>1)setMessage('Multiple matching bookings. Use the visitor QR pass to identify the booking.');});}
  function confirm(b,action){if(!verified)return;work(async()=>{const r=await api.post('/anpr/confirm',{booking_id:b.id,plate,action});setMatches(null);setVerified(false);setMessage(r.message);if(onConfirmed)onConfirmed();});}
  const button='px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50';
  return <section className="bg-gray-800 rounded-2xl p-5 text-white space-y-3">
    <div className="flex items-center justify-between gap-2"><div><h2 className="text-lg font-bold">Number Plate Recognition (ANPR)</h2><p className="text-sm text-gray-300">AI-assisted vehicle verification</p></div><button type="button" disabled={busy} className={button} onClick={()=>open?close():setOpen(true)}>{open?'Close':'Scan Plate'}</button></div>
    {open && <div className="space-y-3">
      <p className="text-sm text-gray-300">Open the camera and center one clear plate in view, close enough to fill the frame. Auto-scan runs for up to 10 seconds. Verify the number and vehicle in person before confirming.</p>
      <div className="flex flex-wrap gap-2"><label className={`${button} cursor-pointer`}><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy||camera} onChange={selectFile}/>Upload Photo</label>{!camera && <button type="button" className={button} disabled={busy} onClick={startCamera}>Open Camera</button>}</div>
      {camera && <div className="space-y-2"><video ref={video} autoPlay muted playsInline className="w-full max-h-64 rounded-lg bg-black"/><div className="flex justify-between items-center gap-2"><p role="status" className="text-indigo-200 text-sm">{scanStatus}</p><span className="font-bold tabular-nums">{remaining}s</span></div><div className="h-2 rounded-full bg-gray-600 overflow-hidden"><div className="h-full bg-indigo-400 transition-all" style={{width:`${remaining/AUTO_SCAN_SECONDS*100}%`}}/></div><button type="button" className={button} onClick={capture}>Capture Manually</button> <button type="button" className={button} onClick={stopCamera}>Stop Camera</button></div>}
      {image && <div className="space-y-2"><img src={image} alt="Vehicle plate for verification" className="max-h-64 max-w-full object-contain rounded-lg mx-auto"/><button type="button" className={button} disabled={busy||camera} onClick={scan}>Recognize Number Plate</button></div>}
      {suggestions.length>0 && <div className="flex flex-wrap gap-2">{suggestions.map(s=><button key={s.plate} type="button" className="bg-gray-700 border border-gray-500 rounded px-3 py-2" disabled={busy||camera} onClick={()=>changePlate(s.plate)}>{s.plate} ({Math.round(s.confidence*100)}% OCR score){s.corrected ? ` — suggested from ${s.raw_plate}; verify` : ""}</button>)}</div>}
      <label className="block text-sm">Verify / edit vehicle number<input value={plate} disabled={busy||camera} onChange={e=>changePlate(e.target.value)} maxLength={12} placeholder="MH12AB1234" className="block w-full mt-1 p-3 rounded bg-white text-gray-900 uppercase"/></label>
      <button type="button" disabled={busy||camera||!valid.test(plate)} className={button} onClick={()=>lookup()}>Find Current Booking</button>
      {possible.length>0 && <div className="rounded-lg border border-yellow-500 p-3 space-y-2"><p className="font-semibold text-yellow-200">Possible booking matches — not confirmed</p><p className="text-sm">Compare every character with the physical plate. Select only the correct number.</p>{possible.map(v=><button type="button" key={v} disabled={busy||camera} className={`${button} mr-2`} onClick={()=>lookup(v,false)}>{v}</button>)}</div>}
      {busy && <p role="status">Processing...</p>}
      {message && <p role="status" className="text-sm bg-gray-700 p-3 rounded">{message}</p>}
      {suggestions.some(s=>s.plate===plate && s.corrected) && <p className="text-yellow-200 text-sm" role="status">State prefix correction suggested. Check every character against the physical number plate. The OCR score is for the original reading.</p>}
      {matches?.length===1 && !matches[0].overdue && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)} disabled={busy||camera}/><span>I verified the physical number plate and matching vehicle.</span></label>}
      {matches?.map(b=><div key={b.id} className="bg-gray-700 rounded-lg p-3 space-y-2"><p className="font-bold">Booking #{b.id} — {b.vehicle_number}</p><p>Slot: {b.slot_number} | Status: {b.booking_status}</p><p>Payment: {b.payment_status} | Amount: ₹{b.amount}</p><p className="text-sm">{b.entry_time?'Vehicle checked in':'Vehicle not checked in'}{b.overdue?' — overstay checkout required':''}</p>{matches.length===1 && !b.overdue && <button type="button" className={button} disabled={busy||camera||!verified} onClick={()=>confirm(b,b.entry_time?'exit':'entry')}>{b.entry_time?'Confirm Vehicle Exit':'Confirm Vehicle Entry'}</button>}{b.overdue===1 && <p className="text-yellow-200 text-sm">Use the existing penalty checkout workflow. No automatic exit or penalty waiver.</p>}</div>)}
      <p className="text-xs text-gray-400">Photos are processed in memory. OCR scores are estimates, not guarantees. QR scanning remains available.</p>
    </div>}
  </section>;
}
