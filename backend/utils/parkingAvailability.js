// ParkingMitra booking times: offset-less timestamps are IST; explicit offsets are respected.
const parseBookingTime = (value) => {
  if (typeof value !== 'string' || !value.trim()) return new Date(NaN);
  const v = value.trim().replace(' ', 'T');
  return new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(v) ? v : `${v}+05:30`);
};
const utc = (column) => `CASE WHEN UPPER(SUBSTR(TRIM(${column}), -1)) = 'Z'
  OR SUBSTR(TRIM(${column}), -6) GLOB '[+-][0-9][0-9]:[0-9][0-9]'
  THEN julianday(${column}) ELSE julianday(${column}, '-330 minutes') END`;
// An actual checked-in vehicle remains reserved until checkout, even when overdue.
const overdue = (a) => `(${a}.booking_status = 'overstay' OR
  (${a}.booking_status = 'active' AND ${a}.entry_time IS NOT NULL AND ${a}.exit_time IS NULL
   AND ${utc(`${a}.booking_end_time`)} <= julianday('now')))`;
const live = (a = 'b') => `${a}.booking_status IN ('confirmed','active','overstay')
  AND ${utc(`${a}.booking_start_time`)} <= julianday('now')
  AND (${overdue(a)} OR ${utc(`${a}.booking_end_time`)} > julianday('now'))`;
// Half-open intervals [start, end): back-to-back bookings do not conflict.
// An unresolved overstay blocks its slot until released.
const overlaps = (a = 'b') => `${a}.booking_status IN ('confirmed','active','overstay')
  AND ${utc(`${a}.booking_start_time`)} < julianday(?)
  AND (${overdue(a)} OR ${utc(`${a}.booking_end_time`)} > julianday(?))`;
const range = (start, end) => {
  const s = parseBookingTime(start), e = parseBookingTime(end);
  if (!Number.isFinite(+s) || !Number.isFinite(+e) || e <= s) {
    const { BadRequestError } = require('../middleware/errorHandler');
    throw new BadRequestError('Invalid booking times: end time must be after start time');
  }
  return { start: s.toISOString(), end: e.toISOString() };
};
const normalizeVehicle = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const vehicleSQL = (a = 'b') => `REPLACE(REPLACE(UPPER(TRIM(${a}.vehicle_number)), '-', ''), ' ', '')`;
module.exports = { parseBookingTime, utc, overdue, live, overlaps, range, normalizeVehicle, vehicleSQL };
