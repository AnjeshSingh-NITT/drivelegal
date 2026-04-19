require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./utils/db');
const errorHandler = require('./middleware/errorHandler');
const locationRoutes = require('./routes/location');
const rulesRoutes = require('./routes/rules');
const fineRoutes = require('./routes/fine');
const chatRoutes = require('./routes/chat');
const debugRoutes = require('./routes/debug');

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, error: 'Chat rate limit exceeded. Please wait a moment.' }
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV,
    geminiConfigured: !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
  });
});

app.use('/api/location', locationRoutes);
app.use('/api/rules', rulesRoutes);
app.use('/api/calculate-fine', fineRoutes);
app.use('/api/chat', chatLimiter, chatRoutes);

// Debug route — only in development
if (process.env.NODE_ENV !== 'production') {
  app.use('/api/debug', debugRoutes);
  console.log('🔧 Debug routes enabled: GET /api/debug/gemini');
}

app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.path} not found` });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚗 DriveLegal API running on port ${PORT}`);
    console.log(`📖 Health: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;