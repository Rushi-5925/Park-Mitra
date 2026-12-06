// Start-hour demand pricing for new online bookings only. All amounts in INR.
const { range } = require('./parkingAvailability');
const { BadRequestError } = require('../middleware/errorHandler');
const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
const settings = (enabled, min, max) => {
  if (typeof enabled !== 'boolean' || !Number.isInteger(min) || min < 50 || min > 100 ||
      !Number.isInteger(max) || max < 100 || max > 200) {
    throw new BadRequestError('Use a boolean setting, minimum 50–100%, and maximum 100–200%.');
  }
  return { dynamic_pricing_enabled: enabled ? 1 : 0, dynamic_min_percent: min, dynamic_max_percent: max };
};
const band = occupancy => occupancy <= 30 ? { demand: 'Low', percent: 80 } :
  occupancy <= 60 ? { demand: 'Normal', percent: 100 } :
  occupancy <= 85 ? { demand: 'High', percent: 120 } : { demand: 'Very High', percent: 150 };
const samePrice = (submitted, actual) => typeof submitted === 'number' && Number.isFinite(submitted) &&
  submitted >= 0 && Math.abs(submitted - actual) < 0.000001;
async function quote({ organization, user, start, end, predict, now = Date.now() }) {
  const period = range(start, end);
  const startMs = Date.parse(period.start), endMs = Date.parse(period.end);
  if (endMs <= now) throw new BadRequestError('Booking end time must be in the future.');
  const hours = Math.ceil((endMs - startMs) / 3600000);
  const base = Number(organization.visitor_hourly_rate ?? 0);
  if (!Number.isFinite(base) || base < 0) throw new BadRequestError('Invalid parking rate.');
  const baseRate = round(base);
  const free = user.user_type === 'organization_member' && Number(user.organization_id) === Number(organization.id);
  const result = { duration_hours: hours, base_rate: baseRate, hourly_rate: free ? 0 : baseRate,
    total_amount: free ? 0 : round(baseRate * hours), base_total: free ? 0 : round(baseRate * hours),
    pricing_mode: free ? 'member_free' : 'standard', multiplier: free ? 0 : 1,
    occupancy_percentage: null, demand: null, pricing_basis: 'booking_start_hour' };
  if (free || baseRate === 0 || Number(organization.dynamic_pricing_enabled) !== 1) return result;
  const limits = settings(true, Number(organization.dynamic_min_percent), Number(organization.dynamic_max_percent));
  const ist = new Date(startMs + 330 * 60000);
  const date = ist.toISOString().slice(0,10), hour = ist.getUTCHours();
  const occupancy = await predict({ date, hour });
  if (typeof occupancy !== 'number' || !Number.isFinite(occupancy) || occupancy < 0 || occupancy > 100) {
    throw new Error('Invalid AI occupancy prediction');
  }
  const demand = band(occupancy);
  const percent = Math.min(limits.dynamic_max_percent, Math.max(limits.dynamic_min_percent, demand.percent));
  const rate = round(baseRate * percent / 100);
  return { ...result, pricing_mode: 'dynamic', hourly_rate: rate, total_amount: round(rate * hours),
    multiplier: percent / 100, occupancy_percentage: occupancy, demand: demand.demand, forecast_date: date, forecast_hour: hour };
}
async function quoteForBooking(organization, user, start, end) {
  return quote({ organization, user, start, end, predict: async ({date, hour}) => {
    try {
      const { getRow } = require('../config/db');
      const count = await getRow('SELECT COALESCE(SUM(total_slots),0) AS total_slots FROM parking_lots WHERE organization_id = ? AND is_active = 1', [organization.id]);
      const capacity = Number(count?.total_slots);
      if (!Number.isInteger(capacity) || capacity <= 0) throw new Error('No parking capacity');
      const axios = require('axios');
      const url = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
      const response = await axios.post(`${url}/predict`, {date, hour, total_slots: capacity,
        organization_category: organization.organization_category || 'general'}, {timeout: 6000});
      const occupancy = response.data?.occupancy_percentage;
      if (typeof occupancy !== 'number' || !Number.isFinite(occupancy) || occupancy < 0 || occupancy > 100) throw new Error('Invalid AI response');
      return occupancy;
    } catch (err) {
      // Do not silently switch prices when the model is unavailable.
      const error = new Error('AI pricing is temporarily unavailable. Please retry.');
      error.statusCode = 503; error.status = 503;
      throw error;
    }
  }});
}
module.exports = { settings, band, samePrice, quote, quoteForBooking };
