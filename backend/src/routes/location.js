const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const axios = require('axios');
const NodeCache = require('node-cache');
const { State, Country } = require('../models');

const cache = new NodeCache({ stdTTL: 3600 });

// Helper: send validation errors
const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
};

/**
 * GET /api/location/detect
 * Auto-detect location from IP
 */
router.get('/detect', async (req, res, next) => {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] ||
                req.socket.remoteAddress || '127.0.0.1';

    // Skip for localhost
    if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168')) {
      return res.json({
        success: true,
        detected: false,
        message: 'Local IP detected — please enter location manually',
        suggestion: 'Use /api/location/states to browse available states'
      });
    }

    const cacheKey = `ip_${ip}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json({ success: true, ...cached, cached: true });

    // Try ip-api.com (free, no key needed)
    const response = await axios.get(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,region,city`, {
      timeout: 4000
    });

    if (response.data.status !== 'success') {
      return res.json({ success: true, detected: false, message: 'Could not detect location from IP' });
    }

    const data = {
      detected: true,
      ip,
      city: response.data.city,
      stateName: response.data.regionName,
      stateCode: response.data.region,
      countryName: response.data.country,
      countryCode: response.data.countryCode
    };

    cache.set(cacheKey, data);
    res.json({ success: true, ...data });
  } catch (err) {
    // Don't crash on IP detection failure — it's optional
    res.json({ success: true, detected: false, message: 'Location detection unavailable', error: err.message });
  }
});

/**
 * GET /api/location/countries
 * List all supported countries
 */
router.get('/countries', async (req, res, next) => {
  try {
    const cached = cache.get('countries');
    if (cached) return res.json({ success: true, data: cached, cached: true });

    const countries = await Country.find({ active: true }).sort({ name: 1 }).lean();
    cache.set('countries', countries);
    res.json({ success: true, data: countries, count: countries.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/location/states?countryCode=IN
 * List states for a country
 */
router.get('/states', [
  query('countryCode').optional().isAlpha().isLength({ min: 2, max: 3 }).toUpperCase()
], async (req, res, next) => {
  if (!validate(req, res)) return;
  try {
    const countryCode = req.query.countryCode || 'IN';
    const cacheKey = `states_${countryCode}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached, cached: true });

    const states = await State.find({ countryCode, active: true }).sort({ name: 1 }).lean();
    cache.set(cacheKey, states);
    res.json({ success: true, data: states, count: states.length });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/location/reverse
 * Lat/lng to location (uses OpenStreetMap Nominatim — free, no key)
 */
router.post('/reverse', [
  body('lat').isFloat({ min: -90, max: 90 }).withMessage('lat must be between -90 and 90'),
  body('lng').isFloat({ min: -180, max: 180 }).withMessage('lng must be between -180 and 180')
], async (req, res, next) => {
  if (!validate(req, res)) return;
  try {
    const { lat, lng } = req.body;
    const cacheKey = `reverse_${parseFloat(lat).toFixed(2)}_${parseFloat(lng).toFixed(2)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json({ success: true, ...cached, cached: true });

    const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon: lng, format: 'json', addressdetails: 1 },
      headers: { 'User-Agent': 'DriveLegal/1.0' },
      timeout: 5000
    });

    const addr = response.data.address || {};
    const data = {
      detected: true,
      lat,
      lng,
      city: addr.city || addr.town || addr.village || null,
      stateName: addr.state || null,
      countryName: addr.country || null,
      countryCode: addr.country_code?.toUpperCase() || null
    };

    // Try to match stateCode from DB
    if (data.stateName && data.countryCode) {
      const stateMatch = await State.findOne({
        countryCode: data.countryCode,
        name: { $regex: new RegExp(`^${data.stateName}`, 'i') }
      }).lean();
      data.stateCode = stateMatch?.stateCode || null;
    }

    cache.set(cacheKey, data);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
