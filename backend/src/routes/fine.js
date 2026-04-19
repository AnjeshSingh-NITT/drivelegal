const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const ruleEngine = require('../services/ruleEngine');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
};

/**
 * POST /api/calculate-fine
 * Body: { violationCode, vehicleTypeCode, stateCode, countryCode, isRepeatOffender }
 */
router.post('/', [
  body('violationCode')
    .notEmpty().withMessage('violationCode is required')
    .isString().withMessage('violationCode must be a string')
    .trim().toUpperCase(),
  body('vehicleTypeCode')
    .notEmpty().withMessage('vehicleTypeCode is required')
    .isString()
    .trim().toUpperCase(),
  body('stateCode')
    .optional({ nullable: true })
    .isString()
    .trim().toUpperCase(),
  body('countryCode')
    .optional()
    .isAlpha().isLength({ min: 2, max: 3 })
    .trim().toUpperCase()
    .default('IN'),
  body('isRepeatOffender')
    .optional()
    .isBoolean()
    .toBoolean()
    .default(false)
], async (req, res, next) => {
  if (!validate(req, res)) return;
  try {
    const { violationCode, vehicleTypeCode, stateCode, countryCode, isRepeatOffender } = req.body;
    const result = await ruleEngine.calculateFine({
      violationCode,
      vehicleTypeCode,
      stateCode: stateCode || null,
      countryCode: countryCode || 'IN',
      isRepeatOffender: isRepeatOffender || false
    });
    const status = result.success ? 200 : 400;
    res.status(status).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
