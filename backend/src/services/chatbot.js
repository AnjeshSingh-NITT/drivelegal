/**
 * Chatbot Service
 * Uses Google Gemini 2.0 Flash (free tier: 15 RPM, 1500 req/day)
 * Includes retry with exponential backoff for 429 rate limits.
 * Falls back to rule-based responses if Gemini is unavailable.
 */
const NodeCache = require('node-cache');
const axios = require('axios');

const cache = new NodeCache({ stdTTL: 300 });

// ── Simple in-memory request queue to respect 15 RPM limit ───────
// 15 RPM = 1 request per 4 seconds max
const RATE_MS = 4100; // slightly over 4s to be safe
let lastCallTime = 0;

async function respectRateLimit() {
  const now = Date.now();
  const wait = RATE_MS - (now - lastCallTime);
  if (wait > 0) {
    await new Promise(r => setTimeout(r, wait));
  }
  lastCallTime = Date.now();
}

// ── System prompt ─────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are DriveLegal, an expert AI assistant specializing in Indian traffic laws, the Motor Vehicles Act, and road safety regulations.

Your role:
- Answer questions about traffic violations, fines, and penalties in India
- Explain Motor Vehicles Act sections in plain, simple language
- Help users understand their rights during traffic stops
- Provide state-specific information when the user's state is known
- Explain challan (fine) procedures and online payment methods
- Discuss driving license, suspension, and renewal processes

Rules:
- Always be accurate. Cite relevant MV Act sections (e.g. Section 183, Section 185)
- If unsure, say so and recommend consulting the local RTO or a lawyer
- Keep responses concise but complete — aim for under 200 words
- Always use ₹ symbol for amounts (not Rs. or INR)
- Format fines clearly: ₹1,000 or ₹10,000
- Be empathetic — users may be stressed about receiving a challan
- Use bullet points for lists

DO NOT:
- Give legal advice for court proceedings or criminal cases
- Help users evade, avoid, or bribe their way out of fines
- Discuss corruption or unofficial payments to police

Format: Use **bold** for important terms and amounts. Use bullet points (•) for lists.`;

// ── Fallback rule-based responses ────────────────────────────────
const FALLBACK = {
  greeting: `Namaste! 🚗 I'm DriveLegal, your AI traffic law assistant for India.\n\nI can help you with:\n• Traffic fine amounts for any violation\n• Motor Vehicles Act explanations\n• State-specific traffic rules\n• Challan payment procedures\n• License-related queries\n\nWhat would you like to know?`,
  drunk: `🍺 **Drunk Driving (Section 185 MV Act)**\n\nFirst offence: **₹10,000** and/or 6 months imprisonment\nSecond offence (within 3 years): **₹15,000** and/or 2 years imprisonment\n\nBAC limit: 30mg per 100ml blood. License suspended minimum 3 months. This is a **criminal offence**.`,
  speed: `⚡ **Speeding (Section 183 MV Act)**\n\n• Car (LMV): **₹1,000–₹2,000**\n• Truck/Bus (HMV): **₹2,000–₹4,000**\n• Two-wheeler: **₹1,000–₹2,000**\n\nRepeat offence doubles the fine. License suspension for serious violations.`,
  helmet: `🪖 **No Helmet (Section 129 MV Act)**\n\nFine: **₹1,000**\nLicense suspension: 3 months (discretionary)\n\nBoth rider AND pillion must wear ISI-marked helmets. Applies to all two-wheelers.`,
  seatbelt: `🔒 **No Seatbelt (Section 194B MV Act)**\n\nFine: **₹1,000** per person\n\nApplies to ALL passengers. Children under 4 need a child restraint seat.`,
  signal: `🚦 **Red Light Jumping (Section 177/119 MV Act)**\n\nFine: **₹1,000–₹5,000** (varies by state)\n• Delhi: ₹1,000–₹5,000\n• Karnataka: ₹1,000\n• Maharashtra: ₹500–₹1,500\n\nANPR cameras in major cities send challans automatically.`,
  phone: `📱 **Phone While Driving (Section 184 MV Act)**\n\nFirst offence: **₹1,000**\nRepeat offence: **₹10,000**\n\nHands-free is allowed. Handheld — even at red lights — is an offence.`,
  documents: `📄 **Document Violations**\n\n• No license (Sec 181): **₹5,000**\n• No RC (Sec 192): **₹2,000–₹5,000**\n• No insurance (Sec 196): **₹2,000–₹4,000** + possible jail\n• No PUC (Sec 190): **₹1,000–₹10,000**\n\nUse **DigiLocker** — digital docs are legally valid.`,
  parking: `🅿️ **Parking Violations**\n\n• Delhi: ₹500–₹2,000\n• Mumbai: ₹1,000–₹5,000\n• Chennai: ₹500\n• Bangalore: ₹500–₹2,000\n\nTowing adds ₹500–₹1,500 extra.`,
  payment: `💳 **Paying a Challan**\n\n1. **parivahan.gov.in/echallan** — enter vehicle number\n2. **Umang App** — search e-Challan\n3. State RTO portals\n4. In person at nearest RTO\n\nPay within 60 days to avoid extra penalties.`,
  mvact: `⚖️ **MV Amendment Act 2019**\n\n• Fines increased **2–10x**\n• Juvenile driving: **₹25,000** + guardian's license cancelled\n• Hit and run: **₹2,00,000** compensation mandatory\n• License suspended 3 months for repeat offenders`,
  default: `I can help with traffic fines, MV Act sections, document requirements, and challan payment. Could you rephrase your question or ask about a specific violation?`,
};

function getFallback(text, locationCtx) {
  const t = text.toLowerCase();
  const loc = locationCtx?.stateCode ? `\n\n_Applies in ${locationCtx.stateCode}, India_` : '';
  if (/\b(hello|hi|hey|namaste|start|help)\b/.test(t)) return FALLBACK.greeting;
  if (/drunk|alcohol|dui|drink|bac/.test(t)) return FALLBACK.drunk + loc;
  if (/speed|overspeed|speeding/.test(t)) return FALLBACK.speed + loc;
  if (/helmet/.test(t)) return FALLBACK.helmet + loc;
  if (/seatbelt|seat.belt/.test(t)) return FALLBACK.seatbelt;
  if (/red.light|signal|traffic.light/.test(t)) return FALLBACK.signal + loc;
  if (/phone|mobile|call.while/.test(t)) return FALLBACK.phone;
  if (/document|licen[cs]e|\brc\b|insurance|\bpuc\b/.test(t)) return FALLBACK.documents;
  if (/parking|no.parking/.test(t)) return FALLBACK.parking + loc;
  if (/pay|payment|challan/.test(t)) return FALLBACK.payment;
  if (/mv.act|motor.vehicle|amendment|act.2019/.test(t)) return FALLBACK.mvact;
  return `I understand you're asking about: "${text.slice(0, 80)}"\n\n` + FALLBACK.default;
}

// ── Gemini REST call with retry ───────────────────────────────────
async function callGemini(apiKey, message, history, locationContext) {
  const contextNote = locationContext?.stateCode
    ? `\n\n[User location: ${locationContext.stateCode}, India — give state-specific info where relevant]`
    : '\n\n[User location: India, state unspecified — use national rules]';

  const contents = [
    // Prior conversation turns
    ...history.slice(-6).map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    // Current message
    { role: 'user', parts: [{ text: message }] },
  ];

  const body = {
    system_instruction: { parts: [{ text: SYSTEM_PROMPT + contextNote }] },
    contents,
    generationConfig: { temperature: 0.4, maxOutputTokens: 450, topP: 0.9 },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent?key=${apiKey}`;

  // ── Retry with exponential backoff (handles 429) ──────────────
  const MAX_RETRIES = 3;
  let lastError;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      await respectRateLimit();

      const response = await axios.post(url, body, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 20000,
      });

      const candidate = response.data?.candidates?.[0];
      if (!candidate) throw new Error('No candidates in Gemini response');
      if (candidate.finishReason === 'SAFETY') throw new Error('SAFETY_BLOCK');

      const text = candidate.content?.parts?.[0]?.text?.trim();
      if (!text) throw new Error('Empty text in Gemini response');

      return text;

    } catch (err) {
      lastError = err;
      const status = err.response?.status;

      if (status === 429) {
        // Rate limited — wait longer before retry
        const retryAfter = parseInt(err.response?.headers?.['retry-after'] || '0') * 1000;
        const backoff = retryAfter || (2 ** attempt) * 3000; // 3s, 6s, 12s
        console.warn(`Gemini 429 (attempt ${attempt + 1}/${MAX_RETRIES}), retrying in ${backoff}ms…`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }

      if (status === 400) {
        // Bad request — no point retrying
        console.error('Gemini 400 Bad Request:', err.response?.data?.error?.message);
        throw new Error('Bad request to Gemini API');
      }

      if (status >= 500) {
        // Server error — retry with backoff
        const backoff = (2 ** attempt) * 2000;
        console.warn(`Gemini ${status} server error, retrying in ${backoff}ms…`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }

      // Any other error — throw immediately
      throw err;
    }
  }

  // All retries exhausted
  console.error(`Gemini failed after ${MAX_RETRIES} attempts:`, lastError?.message);
  throw lastError;
}

// ── ChatbotService ────────────────────────────────────────────────
class ChatbotService {
  constructor() {
    this.apiKey = null;
    this._init();
  }

  _init() {
    const key = process.env.GEMINI_API_KEY;
    if (key && key.trim() && key !== 'your_gemini_api_key_here') {
      this.apiKey = key.trim();
      const m = process.env.GEMINI_MODEL || 'gemini-2.5-flash'; console.log(`✅ Gemini AI initialized (${m})`);
    } else {
      console.log('ℹ️  Gemini not configured — using rule-based fallback');
      console.log('   Get free key: https://aistudio.google.com/apikey');
    }
  }

  async chat({ message, history = [], locationContext = {} }) {
    if (!message || typeof message !== 'string' || !message.trim()) {
      throw new Error('Message is required');
    }
    if (message.trim().length > 1000) {
      throw new Error('Message too long (max 1000 characters)');
    }

    const msg = message.trim();

    // Cache key — for identical standalone questions, skip the API call
    const cacheKey = `g_${msg.toLowerCase().replace(/\s+/g, '_').slice(0, 80)}_${locationContext.stateCode || 'IN'}`;
    const cached = cache.get(cacheKey);
    if (cached && history.length === 0) {
      return cached;
    }

    let reply;
    if (this.apiKey) {
      try {
        reply = await callGemini(this.apiKey, msg, history, locationContext);
      } catch (err) {
        // Never crash — always fall back gracefully
        if (err.message === 'SAFETY_BLOCK') {
          reply = "I'm not able to answer that question. Please ask about traffic laws, fines, or road safety in India.";
        } else {
          console.error('Gemini unavailable, using fallback:', err.message);
          reply = getFallback(msg, locationContext);
        }
      }
    } else {
      reply = getFallback(msg, locationContext);
    }

    // Cache standalone questions for 5 minutes
    if (history.length === 0) {
      cache.set(cacheKey, reply);
    }

    return reply;
  }
}

module.exports = new ChatbotService();