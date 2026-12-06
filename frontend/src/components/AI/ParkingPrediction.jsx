import React, { useState, useEffect } from 'react';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

import {
  FaRobot,
  FaParking,
  FaCar,
  FaCalendarAlt,
  FaClock,
  FaChartLine
} from 'react-icons/fa';

// Operating hours are interpreted in Indian Standard Time (IST).
const parseOperatingHours = (value) => {
  if (typeof value !== 'string') return null;
  const hours = value.trim();
  if (/^(24\s*hours?|24\/7)$/i.test(hours)) {
    return { open: 0, close: 1440 };
  }
  const match = hours.match(
    /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*(?:[-–—]|to)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i
  );
  if (!match) return null;

  const toMinutes = (h, m, period) => {
    const hour = Number(h);
    const minute = Number(m || 0);
    if (hour < 1 || hour > 12 || minute > 59) return NaN;
    return (hour % 12) * 60 + minute +
      (period.toUpperCase() === 'PM' ? 720 : 0);
  };

  const open = toMinutes(match[1], match[2], match[3]);
  const close = toMinutes(match[4], match[5], match[6]);
  if (!Number.isFinite(open) || !Number.isFinite(close) || open === close) {
    return null;
  }
  return { open, close };
};

const isOpenAt = (hours, hour) => {
  if (!hours) return false;
  const minutes = Number(hour) * 60;
  return hours.open < hours.close
    ? minutes >= hours.open && minutes < hours.close
    : minutes >= hours.open || minutes < hours.close;
};

const timestampIST = (date, hour) =>
  Date.parse(`${date}T${String(hour).padStart(2, '0')}:00:00+05:30`);

const formatHour = (hour) =>
  `${Number(hour) % 12 || 12}:00 ${Number(hour) < 12 ? 'AM' : 'PM'}`;

const getSmartRecommendations = (forecast, hours, selectedHour, now) => {
  if (!forecast || !hours) return [];
  return (forecast.hourly_forecast || [])
    .filter(item =>
      isOpenAt(hours, item.hour) &&
      timestampIST(forecast.date, item.hour) > now &&
      Math.abs(item.hour - selectedHour) <= 3 &&
      item.available_slots > 0
    )
    .sort((a, b) =>
      b.available_slots - a.available_slots ||
      Math.abs(a.hour - selectedHour) - Math.abs(b.hour - selectedHour) ||
      a.hour - b.hour
    )
    .slice(0, 3);
};

const ParkingPrediction = () => {
  const today = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

const [organizations, setOrganizations] = useState([]);
const [organizationId, setOrganizationId] = useState('');
const [orgError, setOrgError] = useState('');
const [orgLoading, setOrgLoading] = useState(true);

const apiUrl =
  process.env.REACT_APP_API_BASE_URL ||
  'http://localhost:5000/api';

useEffect(() => {
  const fetchOrganizations = async () => {
    try {
      const response = await fetch(
        `${apiUrl}/organizations/all`
      );

      if (!response.ok) {
        throw new Error('Failed to load organizations');
      }

      const data = await response.json();
      setOrganizations(data.data.organizations || []);

    } catch (error) {
      setOrgError('Unable to load organizations.');
    } finally {
      setOrgLoading(false);
    }
  };

  fetchOrganizations();
}, [apiUrl]);

const selectedOrg = organizations.find(
  org => String(org.id) === organizationId
);

  const [date, setDate] = useState(
    today
  );

  const [hour, setHour] = useState(10);
  const [result, setResult] = useState(null);
  const [forecast, setForecast] = useState(null);
const [forecastError, setForecastError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const operatingHours = parseOperatingHours(selectedOrg?.operating_hours);
  const selectedTimeIsPast = timestampIST(date, hour) <= now;
  const selectedTimeIsClosed = operatingHours && !isOpenAt(operatingHours, hour);
  const smartRecommendations = getSmartRecommendations(
    forecast, operatingHours, Number(hour), now
  );
  const smartRecommendation = smartRecommendations[0];


  const predictParking = async (e) => {
    e.preventDefault();
    if (!selectedOrg || Number(selectedOrg.total_slots) <= 0) {
      setError('No active parking capacity configured for this organization.');
      return;
    }
    setNow(Date.now());
    setLoading(true);
    setError('');
    setResult(null);
    setForecast(null);
    setForecastError('');

    try {
      const apiUrl =
        process.env.REACT_APP_API_BASE_URL ||
        'http://localhost:5000/api';

      const response = await fetch(
        `${apiUrl}/ai/predict`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
         body: JSON.stringify({
  organization_id: Number(organizationId),
  date: date,
  hour: Number(hour)
})
        }
      );

      if (!response.ok) {
        throw new Error('Prediction service unavailable.');
      }

      const data = await response.json();
      setResult(data);

// Fetch 24-hour parking forecast
try {
  const forecastResponse = await fetch(
    `${apiUrl}/ai/forecast`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        organization_id: Number(organizationId),
        date: date
      })
    }
  );

  if (!forecastResponse.ok) {
    throw new Error('Forecast service unavailable');
  }

  const forecastData = await forecastResponse.json();
  setForecast(forecastData);

} catch (forecastErr) {
  setForecastError(
    'Unable to load 24-hour parking forecast.'
  );
}


    } catch (err) {
      setError(
        'Unable to get prediction. Please check the AI server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-100 py-10 px-4">

      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-lg p-8 mb-8 text-white">

          <div className="flex items-center gap-4">
            <FaRobot className="text-4xl" />

            <div>
              <h1 className="text-3xl font-bold">
                AI Parking Prediction
              </h1>

              <p className="text-indigo-100 mt-2">
                Plan your parking before you arrive.
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm">
            Powered by Machine Learning and Random Forest
          </p>
        </div>

        {/* Prediction Form */}
        <form
          onSubmit={predictParking}
          className="bg-white rounded-2xl shadow-lg p-8 mb-8"
        >

          <h2 className="text-xl font-bold text-gray-800 mb-6">
            Predict Parking Availability
          </h2>

          <div className="mb-6">
            <label className="block font-medium mb-2">
              Parking Organization
            </label>

            
<select
  required
  value={organizationId}
  disabled={orgLoading || loading}
 onChange={(e) => {
  setOrganizationId(e.target.value);
  setResult(null);
  setForecast(null);
  setForecastError('');
  setError('');
}}
  className="w-full border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-indigo-500"
>
  <option value="">
    {orgLoading
      ? 'Loading organizations...'
      : '-- Select Organization --'}
  </option>

  {organizations.map((org) => (
    <option key={org.id} value={org.id}>
      {org.org_name} - {org.address}
    </option>
  ))}
</select>

{orgError && (
  <p className="text-red-600 mt-2">
    {orgError}
  </p>
)}

{selectedOrg && (
  <div className="mt-4 bg-indigo-50 border border-indigo-200 rounded-xl p-4">

    <h3 className="font-bold text-indigo-700">
      {selectedOrg.org_name}
    </h3>

    <p className="text-gray-600 mt-2">
      {selectedOrg.address}
    </p>

    <p className="mt-2 font-semibold">
      Total Parking Slots: {selectedOrg.total_slots}
    </p>

    <p className="text-green-600 font-semibold">
      Reported Available Slots: {selectedOrg.available_slots}
    </p>

    <p className="mt-2 text-gray-700 capitalize">
      Category: {selectedOrg.organization_category || 'general'}
    </p>
    <p className="text-gray-700">
      Operating Hours: {selectedOrg.operating_hours || 'Not configured'}
    </p>
    {!operatingHours && (
      <p className="mt-2 text-sm text-amber-700">
        Operating hours are missing or unrecognized. Smart recommendations
        will be unavailable until an administrator configures them.
      </p>
    )}
    {Number(selectedOrg.total_slots) <= 0 && (
      <p className="mt-2 text-sm text-red-700">
        No active parking capacity configured.
      </p>
    )}

  </div>
)}

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div>
              <label className="flex items-center gap-2 font-medium mb-2">
                <FaCalendarAlt />
                Select Date
              </label>

              <input
                type="date"
                required
                value={date}
                disabled={loading}
                onChange={(e) => {
                setDate(e.target.value);
                setResult(null);
                setForecast(null);
                setForecastError('');
                setError('');
                }}
                className="w-full border border-gray-300 rounded-lg p-3"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-medium mb-2">
                <FaClock />
                Select Time
              </label>

              <select
                value={hour}
                disabled={loading}
                onChange={(e) => {
                setHour(Number(e.target.value));
                setResult(null);
                setForecast(null);
                setForecastError('');
                setError('');
                }}
                className="w-full border border-gray-300 rounded-lg p-3"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i % 12 || 12}:00 {i < 12 ? 'AM' : 'PM'}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {selectedOrg && (selectedTimeIsClosed || selectedTimeIsPast) && (
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
              {selectedTimeIsClosed && (
                <p>Selected time is outside operating hours.</p>
              )}
              {selectedTimeIsPast && (
                <p>Selected time has passed (IST).</p>
              )}
              <p className="mt-1">
                You can view the model estimate, but this time will not be recommended.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !organizationId || orgLoading ||
              Number(selectedOrg?.total_slots) <= 0}
            className="w-full mt-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold py-4 rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            <FaRobot />

            {loading
              ? 'Analyzing Parking Demand...'
              : 'Predict Availability'}
          </button>

          {error && (
            <div className="mt-4 bg-red-50 text-red-600 p-4 rounded-lg">
              {error}
            </div>
          )}

        </form>

        {/* Prediction Results */}
        {result && (
          <>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-indigo-500">
                <FaParking className="text-indigo-600 text-3xl mb-4" />

                <p className="text-gray-500">Total Slots</p>

                <h2 className="text-4xl font-bold text-gray-800">
                  {result.total_slots}
                </h2>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
                <FaParking className="text-green-600 text-3xl mb-4" />

                <p className="text-gray-500">
                  Predicted Available
                </p>

                <h2 className="text-4xl font-bold text-green-600">
                  {result.predicted_available_slots}
                </h2>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-red-500">
                <FaCar className="text-red-600 text-3xl mb-4" />

                <p className="text-gray-500">
                  Predicted Occupied
                </p>

                <h2 className="text-4xl font-bold text-red-600">
                  {result.predicted_occupied_slots}
                </h2>
              </div>

            </div>

            {/* Demand Indicator */}
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">

              <h2 className="flex items-center gap-3 text-xl font-bold mb-6">
                <FaChartLine className="text-purple-600" />
                Predicted Parking Demand
              </h2>

              <div className="flex justify-between mb-3">

                <span className="font-semibold">
                  {result.demand_level} Demand
                </span>

                <span className="font-bold">
                  {result.occupancy_percentage}%
                </span>

              </div>

              <div className="w-full bg-gray-200 rounded-full h-4">

                <div
                  className={`h-4 rounded-full ${
                    result.demand_level === 'High'
                      ? 'bg-red-500'
                      : result.demand_level === 'Medium'
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{
                    width: `${result.occupancy_percentage}%`
                  }}
                />

              </div>

              <div className="mt-6 bg-indigo-50 rounded-lg p-4 text-indigo-700">

                {result.demand_level === 'High'
                  ? 'High parking demand expected. Consider choosing another time.'
                  : result.demand_level === 'Medium'
                  ? 'Moderate parking demand expected.'
                  : 'Low parking demand expected.'}

              </div>

            </div>

          </>
        )}

{/* 24-Hour AI Parking Forecast */}

{forecastError && (
  <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6">
    {forecastError}
  </div>
)}

{forecast && (
  <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">

    <h2 className="flex items-center gap-3 text-2xl font-bold text-gray-800 mb-2">
      <FaChartLine className="text-purple-600" />
      24-Hour Parking Forecast
    </h2>

    <p className="text-gray-500 mb-6">
      {forecast.organization_name} | {forecast.date}
      {' | '}
      {forecast.total_slots} Total Slots
    </p>

    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={forecast.hourly_forecast}>

        <CartesianGrid strokeDasharray="3 3" />

        <XAxis dataKey="time" />

        <YAxis
          domain={[0, forecast.total_slots]}
          allowDecimals={false}
        />

        <Tooltip />

        <Legend />

        <Line
          type="monotone"
          dataKey="available_slots"
          name="Available Slots"
          stroke="#16a34a"
          strokeWidth={3}
          dot={{ r: 3 }}
        />

        <Line
          type="monotone"
          dataKey="occupied_slots"
          name="Occupied Slots"
          stroke="#ef4444"
          strokeWidth={3}
          dot={{ r: 3 }}
        />

      </LineChart>
    </ResponsiveContainer>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">

      <div className="bg-green-50 border border-green-200 rounded-xl p-6">

        <h3 className="flex items-center gap-2 font-bold text-green-700 mb-3">
          <FaClock />
          Smart Parking Recommendation
        </h3>

        {!operatingHours ? (
          <p className="text-amber-800">
            Operating hours are not configured or recognized.
            Please contact the organization administrator.
          </p>
        ) : smartRecommendation ? (
          <>
            <p className="text-3xl font-bold text-green-600">
              {formatHour(smartRecommendation.hour)}
            </p>
            <p className="mt-2 text-green-700">
              {smartRecommendation.available_slots} slots predicted available
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Best future option within 3 hours of your selected time
              and within operating hours (IST).
            </p>

            {smartRecommendations.length > 1 && (
              <div className="mt-4 pt-3 border-t border-green-200">
                <p className="font-semibold text-sm text-green-800 mb-2">
                  Other suggested times
                </p>
                {smartRecommendations.slice(1).map(item => (
                  <div key={item.hour} className="flex justify-between gap-2 text-sm py-2">
                    <span>{formatHour(item.hour)}</span>
                    <span>{item.available_slots} predicted available</span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-amber-800">
            No suitable future parking time within 3 hours of your
            selection. Try a different date or time.
          </p>
        )}

        <p className="text-xs text-gray-600 mt-3">
          Operating hours: {selectedOrg?.operating_hours || 'Not configured'}
        </p>

      </div>

      <div className="bg-red-50 border border-red-200 rounded-xl p-6">

        <h3 className="flex items-center gap-2 font-bold text-red-700 mb-3">
          <FaCar />
          Peak Parking Time (Full Day)
        </h3>

        <p className="text-3xl font-bold text-red-600">
          {forecast.peak_time.time}
        </p>

        <p className="mt-2 text-red-700">
          {forecast.peak_time.occupied_slots}
          {' slots predicted occupied'}
        </p>

        <p className="text-sm text-gray-600 mt-2">
          Highest modeled demand across all 24 hours, including closed hours.
        </p>

      </div>

    </div>

    <p className="mt-6 text-sm text-gray-500">
      Forecasts are based on synthetic training data.
      The chart shows all 24 hours; only smart recommendations filter operating hours and past times.
      Actual parking availability may vary.
    </p>

  </div>
)}

        <div className="text-center text-gray-500 text-sm mt-8">
          Powered by Random Forest Machine Learning
          <br />
          Predictions use synthetic demo data and do not
          represent actual live parking availability.
        </div>

      </div>

    </div>
  );
};

export default ParkingPrediction;
