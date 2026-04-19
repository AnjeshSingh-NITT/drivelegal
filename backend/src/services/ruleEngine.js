/**
 * Rule Engine
 * Handles fine lookup with cascading fallback:
 *   1. State-specific + vehicle-specific rule
 *   2. State-specific + "ALL" vehicle rule
 *   3. National + vehicle-specific rule
 *   4. National + "ALL" vehicle rule
 */
const { FineRule, Violation, VehicleType, State } = require('../models');

class RuleEngine {
  /**
   * Calculate fine with full fallback chain
   * @param {string} violationCode
   * @param {string} vehicleTypeCode
   * @param {string} stateCode
   * @param {string} countryCode
   * @param {boolean} isRepeatOffender
   * @returns {object} calculation result
   */
  async calculateFine({ violationCode, vehicleTypeCode, stateCode, countryCode = 'IN', isRepeatOffender = false }) {
    // Validate inputs
    if (!violationCode || typeof violationCode !== 'string') {
      throw new Error('violationCode is required and must be a string');
    }
    if (!vehicleTypeCode || typeof vehicleTypeCode !== 'string') {
      throw new Error('vehicleTypeCode is required and must be a string');
    }

    const vc = violationCode.toUpperCase().trim();
    const vtc = vehicleTypeCode.toUpperCase().trim();
    const sc = stateCode ? stateCode.toUpperCase().trim() : null;
    const cc = countryCode.toUpperCase().trim();

    // Verify violation and vehicle type exist
    const [violation, vehicleType] = await Promise.all([
      Violation.findOne({ code: vc, active: true }),
      VehicleType.findOne({ code: vtc })
    ]);

    if (!violation) {
      return {
        success: false,
        found: false,
        error: `Unknown violation code: ${vc}`,
        suggestion: 'Use /api/rules/violations to see valid violation codes'
      };
    }
    if (!vehicleType) {
      return {
        success: false,
        found: false,
        error: `Unknown vehicle type: ${vtc}`,
        suggestion: 'Use /api/rules/vehicles to see valid vehicle type codes'
      };
    }

    // Cascading lookup
    const rule = await this._findRule(vc, vtc, sc, cc);

    if (!rule) {
      return {
        success: true,
        found: false,
        violationCode: vc,
        violationName: violation.name,
        vehicleTypeCode: vtc,
        vehicleTypeName: vehicleType.name,
        stateCode: sc,
        countryCode: cc,
        message: 'No specific fine rule found for this combination. General traffic rules may apply.',
        suggestion: 'Check with local RTO for applicable fine.'
      };
    }

    // Calculate final fine
    const baseFine = rule.baseFine;
    const multiplier = isRepeatOffender ? (rule.repeatMultiplier || 2) : 1;
    const calculatedFine = baseFine * multiplier;
    const finalFine = rule.maxFine ? Math.min(calculatedFine, rule.maxFine) : calculatedFine;
    const ruleScope = rule.stateCode ? 'state' : 'national';

    return {
      success: true,
      found: true,
      violationCode: vc,
      violationName: violation.name,
      violationDescription: violation.description,
      violationCategory: violation.category,
      vehicleTypeCode: vtc,
      vehicleTypeName: vehicleType.name,
      stateCode: sc,
      countryCode: cc,
      ruleScope,
      isRepeatOffender,
      baseFine,
      multiplier,
      finalFine,
      maxFine: rule.maxFine || null,
      currency: 'INR',
      currencySymbol: '₹',
      licensePoints: rule.licensePoints || 0,
      imprisonmentDays: rule.imprisonmentDays || 0,
      notes: rule.notes || null,
      legalRef: rule.legalRef || null,
      isCriminal: violation.isCriminal,
      section: violation.section || null
    };
  }

  /**
   * Cascading rule lookup:
   * 1. state + specific vehicle
   * 2. state + ALL vehicles
   * 3. national + specific vehicle
   * 4. national + ALL vehicles
   */
  async _findRule(violationCode, vehicleTypeCode, stateCode, countryCode) {
    const queries = [];

    if (stateCode) {
      queries.push({ violationCode, vehicleTypeCode, stateCode, countryCode, active: true });
      queries.push({ violationCode, vehicleTypeCode: 'ALL', stateCode, countryCode, active: true });
    }
    queries.push({ violationCode, vehicleTypeCode, stateCode: null, countryCode, active: true });
    queries.push({ violationCode, vehicleTypeCode: 'ALL', stateCode: null, countryCode, active: true });

    for (const query of queries) {
      const rule = await FineRule.findOne(query);
      if (rule) return rule;
    }
    return null;
  }

  /**
   * Get all rules for a given location
   */
  async getRulesForLocation({ stateCode, countryCode = 'IN' }) {
    const sc = stateCode ? stateCode.toUpperCase().trim() : null;
    const cc = countryCode.toUpperCase().trim();

    const query = {
      countryCode: cc,
      active: true,
      $or: [{ stateCode: sc }, { stateCode: null }]
    };

    const rules = await FineRule.find(query).lean();

    // Deduplicate: prefer state-specific over national
    const ruleMap = new Map();
    for (const rule of rules) {
      const key = `${rule.violationCode}_${rule.vehicleTypeCode}`;
      if (!ruleMap.has(key) || rule.stateCode !== null) {
        ruleMap.set(key, rule);
      }
    }

    return Array.from(ruleMap.values());
  }

  /**
   * Get summary stats for a location
   */
  async getLocationStats({ stateCode, countryCode = 'IN' }) {
    const rules = await this.getRulesForLocation({ stateCode, countryCode });
    const violations = await Violation.find({ active: true }).lean();

    return {
      totalRules: rules.length,
      totalViolations: violations.length,
      averageFine: rules.length > 0
        ? Math.round(rules.reduce((sum, r) => sum + r.baseFine, 0) / rules.length)
        : 0,
      highestFine: rules.length > 0 ? Math.max(...rules.map(r => r.baseFine)) : 0,
      lowestFine: rules.length > 0 ? Math.min(...rules.map(r => r.baseFine)) : 0,
      criminalViolations: violations.filter(v => v.isCriminal).length
    };
  }
}

module.exports = new RuleEngine();
