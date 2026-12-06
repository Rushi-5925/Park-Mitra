const express = require('express');
const axios = require('axios');
const { getRow, getAllRows, runQuery } = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { utc, normalizeVehicle, vehicleSQL } = require('../utils/parkingAvailability');
const router = express.Router();
const validPlate = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;

// Always derive organization scope from the active watchman account, not the client.
router.use(verifyToken, async (req,res,next) => {
  try {
    const u=req.user;
    if (u?.user_type !== 'watchman') return res.status(403).json({message:'Watchman access required.'});
    const w=await getRow('SELECT id, organization_id FROM watchmen WHERE id=? AND email=? AND organization_id=? AND is_active=1',[u.user_id,u.email,u.organization_id]);
    if (!w) return res.status(403).json({message:'Active watchman account required.'});
    req.anprOrg=w.organization_id;
    next();
  } catch(e){next(e);}
});
router.post('/recognize', async (req,res) => {
  const image=req.body?.image;
  if(typeof image!=='string'||!image.length||image.length>5600000||!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) return res.status(400).json({message:'Invalid image. Maximum 4 MB.'});
  try {
    const url=(process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/,'');
    const fast=req.body?.fast===true;
    const contrast=req.body?.contrast===true;
    const result=await axios.post(`${url}/anpr/recognize`,{image,fast,contrast},{timeout:fast?8500:120000,maxBodyLength:6000000,maxContentLength:20000});
    res.json(result.data);
  } catch(e){res.status(503).json({message:'OCR unavailable or busy. Try a clearer image, or type the plate manually.'});}
});
const eligible = `b.exit_time IS NULL AND ((b.entry_time IS NULL AND b.booking_status IN ('confirmed','active') AND ${utc('b.booking_start_time')} <= julianday('now') AND ${utc('b.booking_end_time')} > julianday('now')) OR (b.entry_time IS NOT NULL AND b.booking_status IN ('active','overstay')))`;
const fields = `b.id,b.vehicle_number,b.slot_number,b.booking_start_time,b.booking_end_time,b.entry_time,b.booking_status,b.payment_status,b.amount, CASE WHEN b.booking_status='overstay' OR ${utc('b.booking_end_time')} <= julianday('now') THEN 1 ELSE 0 END AS overdue`;
const getMatches=(org,plate)=>getAllRows(`SELECT ${fields} FROM bookings b WHERE b.organization_id=? AND ${vehicleSQL('b')}=? AND ${eligible} ORDER BY b.id`,[org,plate]);
const oneCharacter = (a,b) => a.length===b.length && [...a].filter((c,i)=>c!==b[i]).length===1;
router.post('/lookup',async(req,res,next)=>{
  try{
    const plate=normalizeVehicle(req.body?.plate);
    if(!validPlate.test(plate))return res.status(400).json({message:'Enter a valid registration number, e.g. MH12AB1234.'});
    const matches=await getMatches(req.anprOrg,plate);
    let possible=[];
    if(!matches.length && req.body?.suggest!==false){
      const rows=await getAllRows(`SELECT b.vehicle_number FROM bookings b WHERE b.organization_id=? AND ${eligible} AND LENGTH(${vehicleSQL('b')})=? ORDER BY b.id`,[req.anprOrg,plate.length]);
      possible=[...new Set(rows.map(x=>normalizeVehicle(x.vehicle_number)).filter(x=>validPlate.test(x)&&oneCharacter(plate,x)))].sort();
    }
    res.json({matches,possible:possible.slice(0,8),more_possible:possible.length>8});
  }catch(e){next(e);}
});
// The two existing visitor pass formats use id or booking_id. Scope by the
// authenticated watchman AND the recorded booking owner; never trust QR alone.
function parsePass(raw){
  if(typeof raw!=='string'||raw.length>4096) return null;
  try{
    const q=JSON.parse(raw);
    if(!q||typeof q!=='object')return null;
    const id=Number(q.booking_id??q.id), user=Number(q.user_id);
    if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(user)||user<=0)return null;
    if(q.booking_id!=null&&q.id!=null&&Number(q.booking_id)!==Number(q.id))return null;
    return {id,user};
  }catch(e){return null;}
}
const getQRMatches=(org,q)=>getAllRows(`SELECT ${fields} FROM bookings b WHERE b.organization_id=? AND b.id=? AND b.user_id=? AND ${eligible}`,[org,q.id,q.user]);
router.post('/qr-lookup',async(req,res,next)=>{
  try{
    const q=parsePass(req.body?.qr);
    if(!q)return res.status(400).json({message:'Invalid ParkMitra booking QR code.'});
    res.json({matches:await getQRMatches(req.anprOrg,q)});
  }catch(e){next(e);}
});
router.post('/confirm',async(req,res,next)=>{
  try{
    const {booking_id, action, plate:raw}=req.body||{};
    const plate=normalizeVehicle(raw);
    if(!Number.isSafeInteger(booking_id)||!validPlate.test(plate)||!['entry','exit'].includes(action))return res.status(400).json({message:'Invalid confirmation.'});
    const qr=req.body?.qr;
    const q=qr===undefined?null:parsePass(qr);
    if(qr!==undefined&&(!q||q.id!==booking_id))return res.status(400).json({message:'Invalid booking QR confirmation.'});
    const matches=q?await getQRMatches(req.anprOrg,q):await getMatches(req.anprOrg,plate);
    if(matches.length!==1||normalizeVehicle(matches[0].vehicle_number)!==plate||matches[0].id!==booking_id)return res.status(409).json({message:'Booking missing or ambiguous. Verify again; use manual assistance for multiple matches.'});
    const b=matches[0];
    if(b.payment_status!=='completed' && Number(b.amount)>0)return res.status(409).json({message:'Payment is outstanding. Use the existing payment workflow.'});
    if(action==='exit' && (b.overdue||b.booking_status==='overstay'))return res.status(409).json({message:'Overstay requires the existing penalty checkout workflow. ANPR cannot waive the penalty.'});
    const base=`id=? AND organization_id=? AND exit_time IS NULL AND REPLACE(REPLACE(UPPER(TRIM(vehicle_number)), '-', ''), ' ', '')=? AND (payment_status='completed' OR amount=0)`;
    const now=new Date().toISOString();
    let changed;
    if(action==='entry'){
      changed=await runQuery(`UPDATE bookings SET entry_time=?, booking_status='active', updated_at=CURRENT_TIMESTAMP WHERE ${base} AND entry_time IS NULL AND booking_status IN ('confirmed','active') AND ${utc('booking_start_time')} <= julianday('now') AND ${utc('booking_end_time')} > julianday('now') AND NOT EXISTS (SELECT 1 FROM bookings other WHERE other.organization_id=bookings.organization_id AND other.parking_lot_id IS bookings.parking_lot_id AND other.slot_number=bookings.slot_number AND other.id<>bookings.id AND other.entry_time IS NOT NULL AND other.exit_time IS NULL AND other.booking_status IN ('active','overstay'))`,[now,booking_id,req.anprOrg,plate]);
    }else{
      changed=await runQuery(`UPDATE bookings SET exit_time=?,booking_status='completed',updated_at=CURRENT_TIMESTAMP WHERE ${base} AND entry_time IS NOT NULL AND booking_status='active' AND ${utc('booking_end_time')} > julianday('now')`,[now,booking_id,req.anprOrg,plate]);
    }
    if(!changed.changes)return res.status(409).json({message:'Booking changed or slot is occupied. Verify again.'});
    res.json({message:action==='entry'?'Vehicle entry confirmed.':'Vehicle exit confirmed.'});
  }catch(e){next(e);}
});
module.exports=router;
