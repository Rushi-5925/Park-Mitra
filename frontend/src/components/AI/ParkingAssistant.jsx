import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaRobot, FaTimes } from 'react-icons/fa';
import organizationService from '../../services/organizationService';
import api from '../../services/api';

const istDate = (days = 0) => new Date(Date.now() + (330 * 60000) + days * 86400000).toISOString().slice(0, 10);
const normalize = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();
const formatHour = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}`;
const timestamp = (d, h) => Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00+05:30`);

export function parseHours(value) {
  if (/^(24\s*hours?|24\/7)$/i.test(String(value || '').trim())) return [0, 1440];
  const m = String(value || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*(?:[-–—]|to)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!m) return null;
  const minute = (h, min, p) => Number(h) < 1 || Number(h) > 12 || Number(min || 0) > 59 ? NaN : (Number(h) % 12) * 60 + Number(min || 0) + (p.toUpperCase() === 'PM' ? 720 : 0);
  const a = minute(m[1], m[2], m[3]), b = minute(m[4], m[5], m[6]);
  return Number.isFinite(a) && Number.isFinite(b) && a !== b ? [a, b] : null;
}
export function recommend(rows, date, operatingHours, now = Date.now()) {
  const hours = parseHours(operatingHours);
  if (!hours || !Array.isArray(rows)) return [];
  const [a, b] = hours;
  return rows.filter(r => Number.isInteger(r.hour) && r.hour >= 0 && r.hour < 24 && Number.isFinite(r.available_slots) && r.available_slots > 0 && timestamp(date, r.hour) > now && (a < b ? r.hour * 60 >= a && r.hour * 60 < b : r.hour * 60 >= a || r.hour * 60 < b)).sort((x, y) => y.available_slots - x.available_slots || x.hour - y.hour).slice(0, 3);
}
export function findOrganization(question, organizations, selected) {
  const q = ` ${normalize(question)} `;
  const full = organizations.filter(o => normalize(o.org_name) && q.includes(` ${normalize(o.org_name)} `));
  if (full.length === 1) return full[0];
  if (full.length > 1) return null;
  const generic = new Set(['parking','area','demo','main','college','mall','hospital','office','general','shopping','campus','the','a']);
  const partial = organizations.filter(o => normalize(o.org_name).split(' ').some(w => w.length >= 3 && !generic.has(w) && q.includes(` ${w} `)));
  if (partial.length === 1) return partial[0];
  if (partial.length > 1) return null;
  const type = ['college','mall','hospital','office'].find(t => q.includes(` ${t} `));
  if (type) {
    const candidates = organizations.filter(o => o.organization_category === type);
    if (candidates.length === 1) return candidates[0];
    if (candidates.length > 1) return candidates.find(o => String(o.id) === String(selected)) || null;
  }
  return organizations.find(o => String(o.id) === String(selected)) || null;
}
export function classify(question) {
  const q = normalize(question);
  if (/\b(best|recommend|suggest|forecast|prediction|predict|peak|rush|tomorrow|kal)\b|कल|भविष्य/.test(q)) return 'forecast';
  if (/\b(cancel|cancellation|refund|checkout|check out|check in|qr|penalty|overstay|exit|entry)\b|रद्द/.test(q)) return 'help';
  if (/\b(how to book|book parking|book a slot|booking kaise|book kaise)\b/.test(q)) return 'booking';
  if (/\b(available|availability|slots?|space|khali|khaali|free|vacant|capacity|rate|price|cost|charge|charges|fees|kitna|kitne|timing|hours|open|close|address|location|kaha|where|parking)\b|खाली|कितने|समय|किराया/.test(q)) return 'details';
  return 'unknown';
}
const greeting = { role: 'assistant', text: 'Hi! I am ParkMitra AI Assistant. Select an organization and ask about live parking, visitor rates, operating hours, or the best parking time.' };
const ParkingAssistant = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([greeting]);
  const [question, setQuestion] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [selected, setSelected] = useState('');
  const [date, setDate] = useState(istDate());
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);
  const assistantRef = useRef(null);
  const locked = useRef(false);
  useEffect(() => {
  if (!open) return;

  const handleOutsideClick = (event) => {
    if (
      assistantRef.current &&
      !assistantRef.current.contains(event.target)
    ) {
      setOpen(false);
    }
  };

  const handleEscape = (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  document.addEventListener('pointerdown', handleOutsideClick);
  document.addEventListener('keydown', handleEscape);

  return () => {
    document.removeEventListener('pointerdown', handleOutsideClick);
    document.removeEventListener('keydown', handleEscape);
  };
}, [open]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    organizationService.getAllOrganizations().then(list => { if (active) setOrganizations(list); }).catch(() => {});
    return () => { active = false; };
  }, [open]);
  useEffect(() => { if (open) bottom.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy, open]);
  const send = async (value) => {
    const text = String(value || '').trim();
    if (!text || locked.current) return;
    locked.current = true;
    setBusy(true); setQuestion('');
    setMessages(m => [...m, { role: 'user', text }]);
    let reply;
    try {
      const intent = classify(text);
      if (intent === 'booking') {
        reply = { text: 'Open Book Parking, choose an organization and your booking time, then check availability before confirming. I can guide you, but I do not create bookings.', link: '/book-parking', label: 'Book Parking' };
      } else if (intent === 'help') {
        reply = { text: 'Open My Bookings to view your booking and available actions. Follow the QR entry and exit process at the parking location. For cancellation, refunds or penalties, check the booking details or contact parking support. I cannot change bookings or payments.', link: '/my-bookings', label: 'My Bookings' };
      } else if (intent === 'unknown') {
        reply = { text: 'I can help with current parking availability, visitor charges, operating hours, addresses and AI parking forecasts. Try a quick question below, or select an organization.' };
      } else {
        const list = await organizationService.getAllOrganizations();
        setOrganizations(list);
        const org = findOrganization(text, list, selected);
        if (!org) {
          reply = { text: 'Please choose the organization in the dropdown, or include its exact name in your question.' };
        } else {
          setSelected(String(org.id));
          if (intent === 'forecast') {
            const explicit = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
            const d = explicit ? explicit[0] : /\b(tomorrow|kal)\b|कल/.test(normalize(text)) ? istDate(1) : /\b(today|aaj)\b|आज/.test(normalize(text)) ? istDate() : date;
            if (d < istDate() || !Number.isFinite(timestamp(d, 0)) || new Date(timestamp(d, 0) + 330 * 60000).toISOString().slice(0, 10) !== d) {
              reply = { text: 'Please select a valid date today or later.' };
            } else if (!parseHours(org.operating_hours)) {
              reply = { text: `${org.org_name}: operating hours are missing or unrecognized, so I cannot safely recommend a time.`, link: '/ai-prediction', label: 'AI Parking Prediction' };
            } else {
              const forecast = await api.post('/ai/forecast', { organization_id: Number(org.id), date: d }, { timeout: 35000 });
              const top = recommend(forecast.hourly_forecast, d, org.operating_hours);
              const slots = top.map(r => `${formatHour(r.hour)} — ${r.available_slots} predicted available`).join('\n');
              reply = { text: `${org.org_name} · ${d} (IST)\n${top.length ? slots : 'No suitable future hourly parking time found during operating hours.'}\n\nEstimates use the existing Random Forest model trained on synthetic data. Actual availability may differ.`, link: '/ai-prediction', label: 'View full AI forecast' };
            }
          } else {
            const total = Number(org.total_slots), available = Number(org.available_slots);
            const count = org.total_slots != null && org.available_slots != null && Number.isFinite(total) && Number.isFinite(available) ? `${available} of ${total} slots currently available` : 'Current availability unavailable';
            const rate = org.visitor_hourly_rate != null && Number.isFinite(Number(org.visitor_hourly_rate)) ? `₹${Number(org.visitor_hourly_rate).toFixed(2)}/hour (visitor base rate)` : 'Not provided';
            reply = { text: `${org.org_name}\n${count}\nVisitor rate: ${rate}\nOperating hours: ${org.operating_hours || 'Not provided'}\nAddress: ${org.address || 'Not provided'}\n\nCurrent availability is not a guarantee for your chosen booking period.`, link: '/book-parking', label: 'Check booking availability' };
          }
        }
      }
    } catch (error) {
      reply = { text: 'Unable to retrieve parking information right now. Please check that the backend and (for forecasts) AI service are running, then try again.' };
    } finally {
      setMessages(m => [...m, { role: 'assistant', ...(reply || { text: 'Please try again.' }) }]);
      setBusy(false); locked.current = false;
    }
  };
  return (
    <div ref={assistantRef} className="fixed bottom-4 right-4 z-50" style={{ maxWidth: 'calc(100vw - 2rem)' }}>
      {open ? <section aria-label="ParkMitra AI Assistant" className="bg-white shadow-2xl rounded-2xl border border-gray-200 overflow-hidden flex flex-col" style={{ width: 390, maxWidth: 'calc(100vw - 2rem)', height: 620, maxHeight: 'calc(100dvh - 2rem)' }}>
        <header className="bg-indigo-700 text-white flex items-center gap-3 p-4"><FaRobot size={25} /><div className="flex-1"><h2 className="font-bold">ParkMitra AI Assistant</h2><p className="text-xs text-indigo-100">Live parking & AI forecasts</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="p-2"><FaTimes /></button></header>
        <div className="p-3 border-b space-y-2 bg-gray-50">
          <label className="text-xs font-medium block" htmlFor="assistant-org">Organization</label>
          <select id="assistant-org" value={selected} onChange={e => setSelected(e.target.value)} disabled={busy} className="w-full rounded border border-gray-300 p-2 text-sm"><option value="">Select organization</option>{organizations.map(o => <option key={o.id} value={o.id}>{o.org_name}</option>)}</select>
          <label className="text-xs flex gap-2 items-center">Forecast date <input type="date" min={istDate()} value={date} onChange={e => setDate(e.target.value)} disabled={busy} className="border rounded p-1 flex-1" /></label>
        </div>
        <div role="log" aria-live="polite" className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 bg-white">
          {messages.map((m,i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-full rounded-xl px-3 py-2 text-sm break-words whitespace-pre-wrap ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-800'}`}>{m.text}{m.link && <Link to={m.link} onClick={() => setOpen(false)} className="block mt-2 font-medium text-indigo-700 underline">{m.label}</Link>}</div></div>)}
          {busy && <p className="text-xs text-gray-500">Checking parking information…</p>}<div ref={bottom} />
        </div>
        <div className="p-3 border-t space-y-2">
          <div className="flex flex-wrap gap-1">{['Available slots?', 'Parking charges?', 'Best time?', 'How to book?'].map(q => <button key={q} type="button" disabled={busy} onClick={() => send(q)} className="text-xs border border-indigo-200 rounded-full px-2 py-1 text-indigo-700 disabled:opacity-50">{q}</button>)}</div>
          <form onSubmit={e => { e.preventDefault(); send(question); }} className="flex gap-2"><input value={question} onChange={e => setQuestion(e.target.value)} maxLength={300} aria-label="Ask a parking question" placeholder="Ask about parking…" className="min-w-0 flex-1 border rounded-lg p-2 text-sm" disabled={busy} /><button type="submit" disabled={busy || !question.trim()} className="rounded-lg bg-indigo-700 text-white px-3 text-sm disabled:opacity-50">Send</button></form>
          <p className="text-xs text-gray-500">Intent-based assistant · Predictions are estimates.</p>
        </div>
      </section> : <button type="button" onClick={() => setOpen(true)} aria-label="Open ParkMitra AI Assistant" className="flex items-center gap-2 bg-indigo-700 hover:bg-indigo-800 text-white px-4 py-3 rounded-full shadow-lg font-semibold"><FaRobot size={20} /> AI Assistant</button>}
    </div>
  );
};
export default ParkingAssistant;
