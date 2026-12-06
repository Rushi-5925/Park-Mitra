import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import api from '../../services/api';

const button = 'px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50';
function LiveQR({ onRead, onError }) {
  const callbacks = useRef({ onRead, onError });
  callbacks.current = { onRead, onError };
  const [status, setStatus] = useState('Opening camera...');
  useEffect(() => {
    let disposed = false, accepted = false;
    let scanner;
    let start;
    let stopping;
    const stop = () => {
      if (!scanner) return Promise.resolve();
      if (!stopping) stopping = Promise.resolve(start).catch(() => {}).then(async () => {
        try { if (scanner.isScanning) await scanner.stop(); } catch (_) { /* camera may already be stopped */ }
        try { scanner.clear(); } catch (_) { /* component may already be unmounted */ }
      });
      return stopping;
    };
    // Defer camera acquisition so React StrictMode's initial cleanup does not
    // open a second stream. Cancel before opening if the panel is dismissed.
    const launch = setTimeout(() => {
      if (disposed) return;
      try {
        scanner = new Html5Qrcode('parkmitra-live-qr', { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
        start = scanner.start({ facingMode: { ideal: 'environment' } }, { fps: 8 }, text => {
          if (disposed || accepted) return;
          accepted = true;
          setStatus('QR code detected. Verifying booking...');
          stop().then(() => { if (!disposed) callbacks.current.onRead(text); });
        }, () => {});
        start.then(() => { if (!disposed && !accepted) setStatus('Hold the visitor QR pass in view.'); }).catch(() => {
          if (!disposed) callbacks.current.onError('Could not open the camera. Allow camera access on localhost or HTTPS, or paste QR data.');
        });
      } catch (_) {
        if (!disposed) callbacks.current.onError('QR camera unavailable. Use localhost or HTTPS and allow camera access.');
      }
    }, 0);
    return () => { disposed = true; clearTimeout(launch); stop(); };
  }, []);
  return <div className="space-y-2"><div id="parkmitra-live-qr" className="mx-auto max-w-lg overflow-hidden rounded-lg bg-black"/><p role="status" className="text-sm text-indigo-200">{status}</p></div>;
}
export default function GateQRScanner({ onConfirmed }) {
  const [camera,setCamera]=useState(false);
  const [raw,setRaw]=useState('');
  const [match,setMatch]=useState(null);
  const [verified,setVerified]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [manual,setManual]=useState(false);
  const lock=useRef(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  function reset(){setMatch(null);setVerified(false);setMessage('');}
  async function read(value){
    if(lock.current)return;
    lock.current=true;setCamera(false);reset();setRaw(value);setBusy(true);
    try{
      const result=await api.post('/anpr/qr-lookup',{qr:value});
      if(!mounted.current)return;
      if(result.matches?.length===1){setMatch(result.matches[0]);setMessage('Booking found. Verify the actual vehicle before confirming.');}
      else setMessage('No eligible current booking for this QR pass in your organization.');
    }catch(e){if(mounted.current)setMessage(e.message||'QR verification failed.');}
    finally{lock.current=false;if(mounted.current)setBusy(false);}
  }
  async function confirm(){
    if(!verified||!match||lock.current)return;
    lock.current=true;setBusy(true);setVerified(false);
    try{
      const r=await api.post('/anpr/confirm',{booking_id:match.id,plate:match.vehicle_number,action:match.entry_time?'exit':'entry',qr:raw});
      if(mounted.current){setMatch(null);setMessage(r.message);setRaw('');}
      if(onConfirmed)onConfirmed();
    }catch(e){if(mounted.current)setMessage(e.message||'Confirmation failed. Scan again.');}
    finally{lock.current=false;if(mounted.current)setBusy(false);}
  }
  const paid=match&&(match.payment_status==='completed'||Number(match.amount)===0);
  return <section className="bg-gray-800 rounded-2xl p-5 space-y-3">
    <h2 className="text-lg font-bold">Scan Visitor QR Code</h2><p className="text-sm text-gray-300">Scan the QR code on the visitor's parking pass. Verify the vehicle before confirming entry or exit.</p>
    {!camera&&<button type="button" className={button} disabled={busy} onClick={()=>{reset();setManual(false);setCamera(true);}}>Open QR Camera</button>}
    {camera&&<><LiveQR onRead={read} onError={msg=>{setCamera(false);setMessage(msg);}}/><button type="button" className={button} onClick={()=>setCamera(false)}>Stop Camera</button></>}
    {!camera&&<button type="button" className="ml-2 underline text-indigo-300" disabled={busy} onClick={()=>setManual(v=>!v)}>Enter QR Data</button>}
    {!camera&&manual&&<div className="space-y-2"><textarea aria-label="QR data" value={raw} onChange={e=>{reset();setRaw(e.target.value);}} placeholder="Paste ParkMitra QR data" maxLength={4096} className="w-full p-3 rounded bg-white text-gray-900"/><button type="button" className={button} disabled={busy||!raw.trim()} onClick={()=>read(raw.trim())}>Verify QR Code</button></div>}
    {busy&&<p role="status">Processing...</p>}{message&&<p role="status" className="bg-gray-700 p-3 rounded">{message}</p>}
    {match&&<div className="bg-gray-700 rounded-lg p-4 space-y-2"><p className="font-bold">Booking #{match.id} — {match.vehicle_number}</p><p>Slot: {match.slot_number} | Status: {match.booking_status}</p><p>Payment: {match.payment_status} | Amount: ₹{match.amount}</p><p>{match.entry_time?'Vehicle checked in':'Vehicle not checked in'}</p>
    {match.overdue?<p className="text-yellow-200">Overstay checkout required. Use the existing penalty payment workflow.</p>:!paid?<p className="text-yellow-200">Payment is outstanding. Complete payment before confirmation.</p>:<><label className="flex items-center gap-2"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)} disabled={busy}/><span>I verified the physical vehicle and its booking.</span></label><button type="button" className={button} disabled={busy||!verified} onClick={confirm}>{match.entry_time?'Confirm Vehicle Exit':'Confirm Vehicle Entry'}</button></>}
    </div>}
    <p className="text-xs text-gray-400">Camera opens only when requested. QR passes are checked against current bookings in your organization.</p>
  </section>;
}
