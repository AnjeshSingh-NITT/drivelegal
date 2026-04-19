/**
 * DriveLegal Test Suite
 * Tests: Rule Engine, API endpoints, edge cases
 */
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/drivelegal_test';
process.env.OPENAI_API_KEY = '';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const { Country, State, VehicleType, Violation, FineRule } = require('../models');
const ruleEngine = require('../services/ruleEngine');

// ─── Test Setup ──────────────────────────────────────────────────

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // Seed minimal test data
  await Promise.all([
    Country.deleteMany({}), State.deleteMany({}),
    VehicleType.deleteMany({}), Violation.deleteMany({}),
    FineRule.deleteMany({})
  ]);

  await Country.insertMany([
    { code: 'IN', name: 'India', currency: 'INR', currencySymbol: '₹', locale: 'en-IN' }
  ]);
  await State.insertMany([
    { stateCode: 'TN', countryCode: 'IN', name: 'Tamil Nadu', capital: 'Chennai' },
    { stateCode: 'MH', countryCode: 'IN', name: 'Maharashtra', capital: 'Mumbai' },
    { stateCode: 'DL', countryCode: 'IN', name: 'Delhi', capital: 'New Delhi' }
  ]);
  await VehicleType.insertMany([
    { code: 'ALL', name: 'All Vehicles', description: 'All types', examples: [] },
    { code: '2W', name: 'Two Wheeler', description: 'Bikes/scooters', examples: ['Motorcycle'] },
    { code: 'LMV', name: 'Light Motor Vehicle', description: 'Cars', examples: ['Car'] },
    { code: 'HMV', name: 'Heavy Motor Vehicle', description: 'Trucks', examples: ['Truck'] }
  ]);
  await Violation.insertMany([
    { code: 'NO_HELMET', name: 'No Helmet', category: 'safety', description: 'Riding without helmet', section: 'Section 129', isCriminal: false },
    { code: 'DRUNK_DRIVING', name: 'Drunk Driving', category: 'alcohol', description: 'DUI', section: 'Section 185', isCriminal: true },
    { code: 'OVERSPEED', name: 'Over Speeding', category: 'speed', description: 'Exceeding speed limit', section: 'Section 183', isCriminal: false },
    { code: 'RED_LIGHT', name: 'Red Light Jump', category: 'signal', description: 'Signal jumping', section: 'Section 177', isCriminal: false },
    { code: 'NO_INSURANCE', name: 'No Insurance', category: 'documents', description: 'No third-party insurance', section: 'Section 196', isCriminal: false }
  ]);
  await FineRule.insertMany([
    // National rules
    { violationCode: 'NO_HELMET', vehicleTypeCode: '2W', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0 },
    { violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 15000, repeatMultiplier: 1.5, licensePoints: 0, imprisonmentDays: 180 },
    { violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0 },
    { violationCode: 'OVERSPEED', vehicleTypeCode: 'HMV', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 4000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0 },
    { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 5000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0 },
    { violationCode: 'NO_INSURANCE', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 4000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 90 },
    // State-specific: TN has different helmet fine
    { violationCode: 'NO_HELMET', vehicleTypeCode: '2W', stateCode: 'TN', countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'TN strict enforcement' },
    // MH has different red light fine
    { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'MH', countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0 }
  ]);
}, 30000);

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

// ─── RULE ENGINE UNIT TESTS ──────────────────────────────────────

describe('Rule Engine', () => {
  describe('calculateFine()', () => {
    test('TC1: calculates helmet fine for 2W nationally', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'NO_HELMET', vehicleTypeCode: '2W', countryCode: 'IN' });
      expect(result.success).toBe(true);
      expect(result.found).toBe(true);
      expect(result.finalFine).toBe(1000);
      expect(result.currency).toBe('INR');
      expect(result.currencySymbol).toBe('₹');
    });

    test('TC2: repeat offender doubles drunk driving fine correctly', async () => {
      const first = await ruleEngine.calculateFine({ violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', countryCode: 'IN', isRepeatOffender: false });
      const repeat = await ruleEngine.calculateFine({ violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', countryCode: 'IN', isRepeatOffender: true });
      expect(first.finalFine).toBe(10000);
      expect(repeat.finalFine).toBe(15000); // 10000 * 1.5 = 15000, capped at maxFine
      expect(repeat.multiplier).toBe(1.5);
    });

    test('TC3: repeat offender fine never exceeds maxFine', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', countryCode: 'IN', isRepeatOffender: true });
      expect(result.finalFine).toBeLessThanOrEqual(result.maxFine);
      expect(result.finalFine).toBe(2000); // 1000 * 2 = 2000, maxFine is 2000
    });

    test('TC4: state-specific rule takes precedence over national', async () => {
      const mhResult = await ruleEngine.calculateFine({ violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'MH', countryCode: 'IN' });
      const nationalResult = await ruleEngine.calculateFine({ violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', countryCode: 'IN' });
      expect(mhResult.baseFine).toBe(500); // MH specific
      expect(nationalResult.baseFine).toBe(1000); // National
      expect(mhResult.ruleScope).toBe('state');
      expect(nationalResult.ruleScope).toBe('national');
    });

    test('TC5: fallback to ALL vehicle type when specific not found', async () => {
      // RED_LIGHT has rule for 'ALL' not for '2W' specifically
      const result = await ruleEngine.calculateFine({ violationCode: 'RED_LIGHT', vehicleTypeCode: '2W', countryCode: 'IN' });
      expect(result.success).toBe(true);
      expect(result.found).toBe(true);
      expect(result.finalFine).toBe(1000); // falls back to ALL vehicle rule
    });

    test('TC6: unknown violation returns not-found gracefully', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'NONEXISTENT_CODE', vehicleTypeCode: 'LMV', countryCode: 'IN' });
      expect(result.success).toBe(false);
      expect(result.found).toBe(false);
      expect(result.error).toMatch(/Unknown violation/i);
    });

    test('TC7: unknown vehicle type returns error', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'NO_HELMET', vehicleTypeCode: 'SPACESHIP', countryCode: 'IN' });
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Unknown vehicle type/i);
    });

    test('TC8: missing stateCode returns national rule', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'OVERSPEED', vehicleTypeCode: 'HMV', countryCode: 'IN' });
      expect(result.found).toBe(true);
      expect(result.ruleScope).toBe('national');
      expect(result.baseFine).toBe(2000);
    });

    test('TC9: criminal violation is flagged correctly', async () => {
      const result = await ruleEngine.calculateFine({ violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', countryCode: 'IN' });
      expect(result.isCriminal).toBe(true);
      expect(result.imprisonmentDays).toBeGreaterThan(0);
    });

    test('TC10: throws on missing violationCode', async () => {
      await expect(ruleEngine.calculateFine({ vehicleTypeCode: 'LMV', countryCode: 'IN' }))
        .rejects.toThrow('violationCode is required');
    });

    test('TC11: state with no specific rule falls back to national', async () => {
      // DL has no specific overspeed rule → should use national
      const result = await ruleEngine.calculateFine({ violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', stateCode: 'DL', countryCode: 'IN' });
      expect(result.found).toBe(true);
      expect(result.ruleScope).toBe('national'); // No DL-specific rule seeded
      expect(result.baseFine).toBe(1000);
    });

    test('TC12: no matching rule at all returns found:false gracefully', async () => {
      // NO_HELMET for HMV — no rule exists
      const result = await ruleEngine.calculateFine({ violationCode: 'NO_HELMET', vehicleTypeCode: 'HMV', countryCode: 'IN' });
      expect(result.success).toBe(true);
      expect(result.found).toBe(false);
      expect(result.message).toBeDefined();
    });
  });

  describe('getRulesForLocation()', () => {
    test('returns rules for a state', async () => {
      const rules = await ruleEngine.getRulesForLocation({ stateCode: 'MH', countryCode: 'IN' });
      expect(Array.isArray(rules)).toBe(true);
      expect(rules.length).toBeGreaterThan(0);
    });

    test('returns national rules when no state given', async () => {
      const rules = await ruleEngine.getRulesForLocation({ countryCode: 'IN' });
      expect(Array.isArray(rules)).toBe(true);
      expect(rules.length).toBeGreaterThan(0);
    });
  });
});

// ─── API ENDPOINT TESTS ──────────────────────────────────────────

describe('API: Health', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });
});

describe('API: Location', () => {
  test('GET /api/location/countries returns countries', async () => {
    const res = await request(app).get('/api/location/countries');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('GET /api/location/states?countryCode=IN returns states', async () => {
    const res = await request(app).get('/api/location/states?countryCode=IN');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0]).toHaveProperty('stateCode');
  });

  test('GET /api/location/detect handles local IP gracefully', async () => {
    const res = await request(app).get('/api/location/detect');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Local IP → should say not detected
  });

  test('POST /api/location/reverse validates lat/lng', async () => {
    const res = await request(app).post('/api/location/reverse').send({ lat: 999, lng: 0 });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });
});

describe('API: Rules', () => {
  test('GET /api/rules returns rules for India', async () => {
    const res = await request(app).get('/api/rules?countryCode=IN');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.stats).toBeDefined();
  });

  test('GET /api/rules/violations returns all violations', async () => {
    const res = await request(app).get('/api/rules/violations');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
    expect(res.body.data[0]).toHaveProperty('code');
    expect(res.body.data[0]).toHaveProperty('category');
  });

  test('GET /api/rules/vehicles returns vehicle types', async () => {
    const res = await request(app).get('/api/rules/vehicles');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('GET /api/rules/categories returns grouped violations', async () => {
    const res = await request(app).get('/api/rules/categories');
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
    expect(typeof res.body.data).toBe('object');
  });
});

describe('API: Calculate Fine', () => {
  test('POST /api/calculate-fine returns correct fine', async () => {
    const res = await request(app).post('/api/calculate-fine').send({
      violationCode: 'NO_HELMET', vehicleTypeCode: '2W', countryCode: 'IN'
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.found).toBe(true);
    expect(res.body.finalFine).toBe(1000);
  });

  test('POST /api/calculate-fine rejects missing violationCode', async () => {
    const res = await request(app).post('/api/calculate-fine').send({ vehicleTypeCode: 'LMV' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  test('POST /api/calculate-fine rejects missing vehicleTypeCode', async () => {
    const res = await request(app).post('/api/calculate-fine').send({ violationCode: 'OVERSPEED' });
    expect(res.status).toBe(400);
  });

  test('POST /api/calculate-fine handles unknown violation gracefully', async () => {
    const res = await request(app).post('/api/calculate-fine').send({
      violationCode: 'TOTALLY_FAKE', vehicleTypeCode: 'LMV', countryCode: 'IN'
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/calculate-fine with repeat offender flag', async () => {
    const res = await request(app).post('/api/calculate-fine').send({
      violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', countryCode: 'IN', isRepeatOffender: true
    });
    expect(res.status).toBe(200);
    expect(res.body.isRepeatOffender).toBe(true);
    expect(res.body.multiplier).toBe(2);
  });

  test('POST /api/calculate-fine with state code uses state rule', async () => {
    const res = await request(app).post('/api/calculate-fine').send({
      violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'MH', countryCode: 'IN'
    });
    expect(res.status).toBe(200);
    expect(res.body.ruleScope).toBe('state');
    expect(res.body.baseFine).toBe(500);
  });
});

describe('API: Chat', () => {
  test('POST /api/chat responds to hello', async () => {
    const res = await request(app).post('/api/chat').send({ message: 'hello' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.reply).toBe('string');
    expect(res.body.reply.length).toBeGreaterThan(10);
  });

  test('POST /api/chat rejects empty message', async () => {
    const res = await request(app).post('/api/chat').send({ message: '' });
    expect(res.status).toBe(400);
  });

  test('POST /api/chat rejects message over 1000 chars', async () => {
    const res = await request(app).post('/api/chat').send({ message: 'a'.repeat(1001) });
    expect(res.status).toBe(400);
  });

  test('POST /api/chat handles drunk driving question', async () => {
    const res = await request(app).post('/api/chat').send({
      message: 'What is the fine for drunk driving?',
      locationContext: { stateCode: 'TN', countryCode: 'IN' }
    });
    expect(res.status).toBe(200);
    expect(res.body.reply).toMatch(/₹/);
  });

  test('POST /api/chat with conversation history', async () => {
    const res = await request(app).post('/api/chat').send({
      message: 'What about repeat offences?',
      history: [{ role: 'user', content: 'What is the fine for no helmet?' }, { role: 'assistant', content: '₹1,000 fine.' }]
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/chat rejects missing message', async () => {
    const res = await request(app).post('/api/chat').send({});
    expect(res.status).toBe(400);
  });
});

describe('API: 404 handling', () => {
  test('Unknown route returns 404', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
