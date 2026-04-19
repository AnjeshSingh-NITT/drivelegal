const express = require('express');
const router = express.Router();
const axios = require('axios');

// Models to try in order of preference
const MODELS_TO_TRY = [
  'gemini-2.5-flash-lite-preview-06-17',
  'gemini-2.5-flash',
  'gemini-2.5-flash-preview-05-20',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
];

async function testModel(key, model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  try {
    const res = await axios.post(url, {
      contents: [{ role: 'user', parts: [{ text: 'Say ok.' }] }],
      generationConfig: { maxOutputTokens: 5 },
    }, { headers: { 'Content-Type': 'application/json' }, timeout: 8000 });
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return { model, status: 'OK', response: text };
  } catch (err) {
    return {
      model,
      status: err.response?.status || 'ERROR',
      error: err.response?.data?.error?.message?.slice(0, 120) || err.message,
    };
  }
}

router.get('/gemini', async (req, res) => {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return res.json({ verdict: 'NO_KEY — set GEMINI_API_KEY in .env' });

  const results = [];
  let workingModel = null;

  for (const model of MODELS_TO_TRY) {
    const result = await testModel(key, model);
    results.push(result);
    if (result.status === 'OK' && !workingModel) workingModel = model;
    // Small gap between tests
    await new Promise(r => setTimeout(r, 500));
  }

  res.json({
    keyPrefix: key.slice(0, 6) + '...',
    keyLength: key.length,
    workingModel: workingModel || 'NONE — all models failed',
    recommendation: workingModel
      ? `Set MODEL_NAME=${workingModel} in your .env`
      : 'Create a new API key at https://aistudio.google.com/apikey',
    modelResults: results,
  });
});

module.exports = router;