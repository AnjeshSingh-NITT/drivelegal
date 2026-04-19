const express = require('express');
const router = express.Router();
const { query, validationResult } = require('express-validator');
const NodeCache = require('node-cache');
const { Violation, VehicleType, FineRule } = require('../models');
const ruleEngine = require('../services/ruleEngine');

const cache = new NodeCache({ stdTTL: 3600 });

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
};

/**
 * GET /api/rules
 * Get all rules for a location
 * Query: ?stateCode=TN&countryCode=IN
 */
router.get('/', [
  query('countryCode').optional().isAlpha().isLength({ min: 2, max: 3 }).toUpperCase(),
  query('stateCode').optional().isAlphanumeric().isLength({ min: 2, max: 4 }).toUpperCase()
], async (req, res, next) => {
  if (!validate(req, res)) return;
  try {
    const { stateCode, countryCode = 'IN' } = req.query;
    const cacheKey = `rules_${countryCode}_${stateCode || 'national'}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json({ success: true, ...cached, cached: true });

    const [rules, stats] = await Promise.all([
      ruleEngine.getRulesForLocation({ stateCode, countryCode }),
      ruleEngine.getLocationStats({ stateCode, countryCode })
    ]);

    const payload = { data: rules, stats, stateCode: stateCode || null, countryCode };
    cache.set(cacheKey, payload);
    res.json({ success: true, ...payload });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/rules/violations
 * List all violation types
 */
router.get('/violations', async (req, res, next) => {
  try {
    const cached = cache.get('violations_all');
    if (cached) return res.json({ success: true, data: cached, cached: true });

    const violations = await Violation.find({ active: true }).sort({ category: 1, name: 1 }).lean();
    cache.set('violations_all', violations);
    res.json({ success: true, data: violations, count: violations.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/rules/vehicles
 * List all vehicle types
 */
router.get('/vehicles', async (req, res, next) => {
  try {
    const cached = cache.get('vehicles_all');
    if (cached) return res.json({ success: true, data: cached, cached: true });

    const vehicles = await VehicleType.find().sort({ name: 1 }).lean();
    cache.set('vehicles_all', vehicles);
    res.json({ success: true, data: vehicles, count: vehicles.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/rules/categories
 * Get violations grouped by category
 */
router.get('/categories', async (req, res, next) => {
  try {
    const cached = cache.get('categories');
    if (cached) return res.json({ success: true, data: cached, cached: true });

    const violations = await Violation.find({ active: true }).lean();
    const grouped = {};
    for (const v of violations) {
      if (!grouped[v.category]) grouped[v.category] = [];
      grouped[v.category].push(v);
    }

    cache.set('categories', grouped);
    res.json({ success: true, data: grouped, categories: Object.keys(grouped) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
