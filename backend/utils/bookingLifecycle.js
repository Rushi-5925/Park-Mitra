const { runQuery } = require('../config/db');
const { utc } = require('./parkingAvailability');

// Existing overstay records are not silently rewritten: historical scans may be missing.
// A new no-show expires as cancelled, preserving the booking and payment history.
async function refreshBookingStatuses() {
  const expired = await runQuery(`UPDATE bookings SET
    booking_status = CASE
      WHEN exit_time IS NOT NULL THEN 'completed'
      WHEN entry_time IS NOT NULL THEN 'overstay'
      ELSE 'cancelled' END,
    updated_at = CURRENT_TIMESTAMP
    WHERE booking_status IN ('confirmed', 'active')
    AND ${utc('booking_end_time')} <= julianday('now')`);
  const activated = await runQuery(`UPDATE bookings SET booking_status = 'active', updated_at = CURRENT_TIMESTAMP
    WHERE booking_status = 'confirmed' AND ${utc('booking_start_time')} <= julianday('now')
    AND ${utc('booking_end_time')} > julianday('now')`);
  return { activated_count: activated.changes || 0, expired_count: expired.changes || 0 };
}
module.exports = { refreshBookingStatuses };
