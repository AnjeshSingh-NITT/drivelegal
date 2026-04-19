const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const chatbot = require('../services/chatbot');
const { ChatLog } = require('../models');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
};

/**
 * POST /api/chat
 * Body: { message, history, locationContext, sessionId }
 */
router.post('/', [
  body('message')
    .notEmpty().withMessage('message is required')
    .isString().withMessage('message must be a string')
    .isLength({ min: 1, max: 1000 }).withMessage('message must be 1–1000 characters')
    .trim(),
  body('history')
    .optional({ nullable: true })
    .isArray().withMessage('history must be an array'),
  body('sessionId')
    .optional({ nullable: true })
    .isString()
    .trim(),
  // Validate locationContext as a whole object — NOT nested dot notation
  body('locationContext')
    .optional({ nullable: true })
    .isObject().withMessage('locationContext must be an object'),
], async (req, res, next) => {
  if (!validate(req, res)) return;
  try {
    const { message, history = [], sessionId } = req.body;

    // Safely extract locationContext — never trust nested validation
    const rawCtx = req.body.locationContext || {};
    const locationContext = {
      stateCode: typeof rawCtx.stateCode === 'string' ? rawCtx.stateCode.toUpperCase().trim() : null,
      countryCode: typeof rawCtx.countryCode === 'string' ? rawCtx.countryCode.toUpperCase().trim() : 'IN',
    };

    // Sanitise history — only keep valid {role, content} pairs
    const validHistory = Array.isArray(history)
      ? history
          .filter(h => h && typeof h.role === 'string' && typeof h.content === 'string')
          .slice(-10) // last 10 turns max
          .map(h => ({ role: h.role, content: h.content }))
      : [];

    const reply = await chatbot.chat({ message, history: validHistory, locationContext });

    // Log to DB asynchronously — never block the response
    if (sessionId && typeof sessionId === 'string') {
      ChatLog.insertMany([
        { sessionId, role: 'user', content: message, locationContext },
        { sessionId, role: 'assistant', content: reply, locationContext }
      ]).catch(e => console.warn('ChatLog save failed:', e.message));
    }

    res.json({ success: true, reply, timestamp: new Date().toISOString() });
  } catch (err) {
    if (err.message === 'Message is required' || err.message.includes('too long')) {
      return res.status(400).json({ success: false, error: err.message });
    }
    next(err);
  }
});

module.exports = router;