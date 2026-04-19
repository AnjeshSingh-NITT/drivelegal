const mongoose = require('mongoose');

// ─────────────────────────── Country ────────────────────────────
const countrySchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g. "IN"
  name: { type: String, required: true, trim: true },
  currency: { type: String, required: true, default: 'INR' },
  currencySymbol: { type: String, default: '₹' },
  locale: { type: String, default: 'en-IN' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

// ─────────────────────────── State ──────────────────────────────
const stateSchema = new mongoose.Schema({
  stateCode: { type: String, required: true, uppercase: true, trim: true }, // e.g. "TN"
  countryCode: { type: String, required: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  capital: { type: String, trim: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });
stateSchema.index({ stateCode: 1, countryCode: 1 }, { unique: true });

// ─────────────────────────── VehicleType ────────────────────────
const vehicleTypeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g. "2W"
  name: { type: String, required: true, trim: true }, // e.g. "Two Wheeler"
  description: { type: String, trim: true },
  examples: [String] // e.g. ["Motorcycle", "Scooter"]
}, { timestamps: true });

// ─────────────────────────── Violation ──────────────────────────
const violationSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g. "OVERSPEED"
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: ['speed', 'alcohol', 'documents', 'safety', 'parking', 'signal', 'overloading', 'pollution', 'other']
  },
  description: { type: String, trim: true },
  isCriminal: { type: Boolean, default: false },
  section: { type: String, trim: true }, // Motor Vehicles Act section reference
  active: { type: Boolean, default: true }
}, { timestamps: true });

// ─────────────────────────── FineRule ───────────────────────────
const fineRuleSchema = new mongoose.Schema({
  violationCode: { type: String, required: true, uppercase: true, trim: true },
  vehicleTypeCode: { type: String, required: true, uppercase: true, trim: true }, // "ALL" means applies to all
  stateCode: { type: String, uppercase: true, trim: true, default: null }, // null = national rule
  countryCode: { type: String, required: true, uppercase: true, trim: true, default: 'IN' },
  baseFine: { type: Number, required: true, min: 0 },
  maxFine: { type: Number, min: 0 },
  // Repeat offender multipliers
  repeatMultiplier: { type: Number, default: 2 },
  // License points deducted (if applicable)
  licensePoints: { type: Number, default: 0 },
  // Imprisonment (days, 0 = none)
  imprisonmentDays: { type: Number, default: 0 },
  notes: { type: String, trim: true },
  legalRef: { type: String, trim: true }, // e.g. "Section 183 MV Act"
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Compound index: violation + vehicle + state (most specific)
fineRuleSchema.index({ violationCode: 1, vehicleTypeCode: 1, stateCode: 1, countryCode: 1 });

// ─────────────────────────── ChatLog ────────────────────────────
const chatLogSchema = new mongoose.Schema({
  sessionId: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  locationContext: {
    countryCode: String,
    stateCode: String
  }
}, { timestamps: true });
chatLogSchema.index({ sessionId: 1, createdAt: 1 });

const Country = mongoose.model('Country', countrySchema);
const State = mongoose.model('State', stateSchema);
const VehicleType = mongoose.model('VehicleType', vehicleTypeSchema);
const Violation = mongoose.model('Violation', violationSchema);
const FineRule = mongoose.model('FineRule', fineRuleSchema);
const ChatLog = mongoose.model('ChatLog', chatLogSchema);

module.exports = { Country, State, VehicleType, Violation, FineRule, ChatLog };
