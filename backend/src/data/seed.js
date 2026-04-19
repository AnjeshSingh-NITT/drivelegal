require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { Country, State, VehicleType, Violation, FineRule } = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/drivelegal';

// ────────────────────────────────────────────────────────────────
// SEED DATA
// ────────────────────────────────────────────────────────────────

const countries = [
  { code: 'IN', name: 'India', currency: 'INR', currencySymbol: '₹', locale: 'en-IN' }
];

const states = [
  { stateCode: 'AN', countryCode: 'IN', name: 'Andaman and Nicobar Islands', capital: 'Port Blair' },
  { stateCode: 'AP', countryCode: 'IN', name: 'Andhra Pradesh', capital: 'Amaravati' },
  { stateCode: 'AR', countryCode: 'IN', name: 'Arunachal Pradesh', capital: 'Itanagar' },
  { stateCode: 'AS', countryCode: 'IN', name: 'Assam', capital: 'Dispur' },
  { stateCode: 'BR', countryCode: 'IN', name: 'Bihar', capital: 'Patna' },
  { stateCode: 'CH', countryCode: 'IN', name: 'Chandigarh', capital: 'Chandigarh' },
  { stateCode: 'CG', countryCode: 'IN', name: 'Chhattisgarh', capital: 'Raipur' },
  { stateCode: 'DN', countryCode: 'IN', name: 'Dadra and Nagar Haveli and Daman and Diu', capital: 'Daman' },
  { stateCode: 'DL', countryCode: 'IN', name: 'Delhi', capital: 'New Delhi' },
  { stateCode: 'GA', countryCode: 'IN', name: 'Goa', capital: 'Panaji' },
  { stateCode: 'GJ', countryCode: 'IN', name: 'Gujarat', capital: 'Gandhinagar' },
  { stateCode: 'HR', countryCode: 'IN', name: 'Haryana', capital: 'Chandigarh' },
  { stateCode: 'HP', countryCode: 'IN', name: 'Himachal Pradesh', capital: 'Shimla' },
  { stateCode: 'JK', countryCode: 'IN', name: 'Jammu and Kashmir', capital: 'Srinagar' },
  { stateCode: 'JH', countryCode: 'IN', name: 'Jharkhand', capital: 'Ranchi' },
  { stateCode: 'KA', countryCode: 'IN', name: 'Karnataka', capital: 'Bengaluru' },
  { stateCode: 'KL', countryCode: 'IN', name: 'Kerala', capital: 'Thiruvananthapuram' },
  { stateCode: 'LA', countryCode: 'IN', name: 'Ladakh', capital: 'Leh' },
  { stateCode: 'LD', countryCode: 'IN', name: 'Lakshadweep', capital: 'Kavaratti' },
  { stateCode: 'MP', countryCode: 'IN', name: 'Madhya Pradesh', capital: 'Bhopal' },
  { stateCode: 'MH', countryCode: 'IN', name: 'Maharashtra', capital: 'Mumbai' },
  { stateCode: 'MN', countryCode: 'IN', name: 'Manipur', capital: 'Imphal' },
  { stateCode: 'ML', countryCode: 'IN', name: 'Meghalaya', capital: 'Shillong' },
  { stateCode: 'MZ', countryCode: 'IN', name: 'Mizoram', capital: 'Aizawl' },
  { stateCode: 'NL', countryCode: 'IN', name: 'Nagaland', capital: 'Kohima' },
  { stateCode: 'OR', countryCode: 'IN', name: 'Odisha', capital: 'Bhubaneswar' },
  { stateCode: 'PY', countryCode: 'IN', name: 'Puducherry', capital: 'Pondicherry' },
  { stateCode: 'PB', countryCode: 'IN', name: 'Punjab', capital: 'Chandigarh' },
  { stateCode: 'RJ', countryCode: 'IN', name: 'Rajasthan', capital: 'Jaipur' },
  { stateCode: 'SK', countryCode: 'IN', name: 'Sikkim', capital: 'Gangtok' },
  { stateCode: 'TN', countryCode: 'IN', name: 'Tamil Nadu', capital: 'Chennai' },
  { stateCode: 'TS', countryCode: 'IN', name: 'Telangana', capital: 'Hyderabad' },
  { stateCode: 'TR', countryCode: 'IN', name: 'Tripura', capital: 'Agartala' },
  { stateCode: 'UP', countryCode: 'IN', name: 'Uttar Pradesh', capital: 'Lucknow' },
  { stateCode: 'UK', countryCode: 'IN', name: 'Uttarakhand', capital: 'Dehradun' },
  { stateCode: 'WB', countryCode: 'IN', name: 'West Bengal', capital: 'Kolkata' }
];

const vehicleTypes = [
  { code: 'ALL', name: 'All Vehicles', description: 'Applies to all vehicle types', examples: [] },
  { code: '2W', name: 'Two Wheeler', description: 'Motorcycles, scooters, mopeds', examples: ['Motorcycle', 'Scooter', 'Moped', 'Electric Scooter'] },
  { code: '3W', name: 'Three Wheeler', description: 'Auto-rickshaws, e-rickshaws', examples: ['Auto-rickshaw', 'E-rickshaw', 'Tempo'] },
  { code: 'LMV', name: 'Light Motor Vehicle', description: 'Cars, jeeps, vans (up to 7500kg)', examples: ['Car', 'Jeep', 'Van', 'SUV', 'Taxi'] },
  { code: 'HMV', name: 'Heavy Motor Vehicle', description: 'Trucks, buses, lorries', examples: ['Truck', 'Bus', 'Lorry', 'Tanker'] },
  { code: 'MCWOG', name: 'Motorcycle without Gear', description: 'Scooters and gearless two-wheelers', examples: ['Activa', 'Scooty', 'Electric Scooter'] },
  { code: 'MCG', name: 'Motorcycle with Gear', description: 'Motorcycles with manual transmission', examples: ['Bullet', 'Pulsar', 'Apache'] }
];

const violations = [
  // Speed
  { code: 'OVERSPEED', name: 'Over Speeding', category: 'speed', description: 'Driving beyond the prescribed speed limit', section: 'Section 183 MV Act', isCriminal: false },
  { code: 'RACING', name: 'Racing on Public Road', category: 'speed', description: 'Participating in or conducting racing on a public road', section: 'Section 189 MV Act', isCriminal: true },

  // Alcohol
  { code: 'DRUNK_DRIVING', name: 'Drunk Driving / DUI', category: 'alcohol', description: 'Driving under the influence of alcohol or drugs (BAC > 30mg/100ml)', section: 'Section 185 MV Act', isCriminal: true },
  { code: 'DRUG_DRIVING', name: 'Driving Under Influence of Drugs', category: 'alcohol', description: 'Driving under the influence of narcotic or psychotropic substances', section: 'Section 185 MV Act', isCriminal: true },

  // Documents
  { code: 'NO_DL', name: 'Driving Without License', category: 'documents', description: 'Operating a vehicle without a valid driving license', section: 'Section 181 MV Act', isCriminal: false },
  { code: 'NO_RC', name: 'No Registration Certificate', category: 'documents', description: 'Vehicle not registered or RC not carried', section: 'Section 192 MV Act', isCriminal: false },
  { code: 'NO_INSURANCE', name: 'Driving Without Insurance', category: 'documents', description: 'Vehicle not covered by third-party insurance', section: 'Section 196 MV Act', isCriminal: false },
  { code: 'NO_PUC', name: 'No Pollution Certificate (PUC)', category: 'documents', description: 'Vehicle without valid Pollution Under Control certificate', section: 'Section 190(2) MV Act', isCriminal: false },
  { code: 'NO_PERMIT', name: 'Driving Without Permit', category: 'documents', description: 'Commercial vehicle without valid permit', section: 'Section 192A MV Act', isCriminal: false },
  { code: 'FAKE_DL', name: 'Using Fake/Invalid License', category: 'documents', description: 'Driving with forged or invalid driving license', section: 'Section 182 MV Act', isCriminal: true },

  // Safety
  { code: 'NO_HELMET', name: 'Riding Without Helmet', category: 'safety', description: 'Two-wheeler rider or pillion not wearing ISI-marked helmet', section: 'Section 129 MV Act', isCriminal: false },
  { code: 'NO_SEATBELT', name: 'Not Wearing Seatbelt', category: 'safety', description: 'Driver or passenger not wearing a seatbelt', section: 'Section 194B MV Act', isCriminal: false },
  { code: 'TRIPLE_RIDING', name: 'Triple Riding on Two-Wheeler', category: 'safety', description: 'More than two persons on a two-wheeler', section: 'Section 128 MV Act', isCriminal: false },
  { code: 'PHONE_DRIVING', name: 'Using Mobile Phone While Driving', category: 'safety', description: 'Using handheld mobile phone while operating a vehicle', section: 'Section 184 MV Act', isCriminal: false },
  { code: 'DANGEROUS_DRIVING', name: 'Dangerous Driving', category: 'safety', description: 'Driving in a manner dangerous to the public', section: 'Section 184 MV Act', isCriminal: true },
  { code: 'JUVENILE_DRIVING', name: 'Juvenile Driving', category: 'safety', description: 'Person below 18 years driving a motor vehicle', section: 'Section 199A MV Act', isCriminal: true },

  // Signal / Traffic rules
  { code: 'RED_LIGHT', name: 'Jumping Red Signal', category: 'signal', description: 'Crossing intersection against red traffic signal', section: 'Section 177/119 MV Act', isCriminal: false },
  { code: 'WRONG_WAY', name: 'Wrong Way Driving', category: 'signal', description: 'Driving against designated traffic flow', section: 'Section 177 MV Act', isCriminal: false },
  { code: 'NO_INDICATOR', name: 'Not Using Indicator', category: 'signal', description: 'Failing to use turn signal / indicator while turning or changing lanes', section: 'Section 177 MV Act', isCriminal: false },
  { code: 'LANE_CUTTING', name: 'Improper Lane Change', category: 'signal', description: 'Changing lanes without indication or unsafely', section: 'Section 177 MV Act', isCriminal: false },

  // Parking
  { code: 'NO_PARKING', name: 'Parking in No-Parking Zone', category: 'parking', description: 'Parking vehicle in prohibited or no-parking area', section: 'Section 177 MV Act', isCriminal: false },
  { code: 'WRONG_PARKING', name: 'Improper Parking', category: 'parking', description: 'Parking without proper precautions or in a dangerous position', section: 'Section 122 MV Act', isCriminal: false },

  // Overloading
  { code: 'OVERLOADING_PASS', name: 'Passenger Overloading', category: 'overloading', description: 'Carrying more passengers than vehicle is registered for', section: 'Section 194 MV Act', isCriminal: false },
  { code: 'OVERLOADING_GOODS', name: 'Goods Overloading', category: 'overloading', description: 'Exceeding permitted goods load on a vehicle', section: 'Section 194 MV Act', isCriminal: false },

  // Pollution
  { code: 'POLLUTION', name: 'Causing Pollution', category: 'pollution', description: 'Vehicle emitting excessive smoke or failing emission standards', section: 'Section 190(2) MV Act', isCriminal: false },

  // Other
  { code: 'HORN_MISUSE', name: 'Horn Misuse / Noise Pollution', category: 'other', description: 'Using pressure horn or horn in silence zones', section: 'Section 190(2) MV Act', isCriminal: false },
  { code: 'HIT_AND_RUN', name: 'Hit and Run', category: 'other', description: 'Fleeing the scene after causing an accident', section: 'Section 161 MV Act', isCriminal: true },
  { code: 'TINTED_GLASS', name: 'Illegal Tinted Glass', category: 'other', description: 'Window glass tinting beyond permissible VLT limits', section: 'Section 100 MV Act', isCriminal: false }
];

// National fine rules (stateCode: null = applies nationally)
// State-specific rules override these
const fineRules = [
  // ─── OVERSPEED ─────────────────────────────────────────────────
  { violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'Fine varies based on how much speed limit exceeded', legalRef: 'Section 183 MV Act 2019' },
  { violationCode: 'OVERSPEED', vehicleTypeCode: '2W', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 183 MV Act' },
  { violationCode: 'OVERSPEED', vehicleTypeCode: 'HMV', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 4000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'Higher fines for heavy vehicles', legalRef: 'Section 183 MV Act' },
  { violationCode: 'OVERSPEED', vehicleTypeCode: '3W', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 183 MV Act' },

  // ─── RACING ────────────────────────────────────────────────────
  { violationCode: 'RACING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 5000, maxFine: 10000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 365, notes: 'Criminal offence. License cancellation likely', legalRef: 'Section 189 MV Act' },

  // ─── DRUNK DRIVING ─────────────────────────────────────────────
  { violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 15000, repeatMultiplier: 1.5, licensePoints: 0, imprisonmentDays: 180, notes: 'First offence: ₹10,000 or 6 months jail. Second offence (within 3 years): ₹15,000 or 2 years jail', legalRef: 'Section 185 MV Act' },

  // ─── DRUG DRIVING ──────────────────────────────────────────────
  { violationCode: 'DRUG_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 15000, repeatMultiplier: 1.5, licensePoints: 0, imprisonmentDays: 180, notes: 'Same as drunk driving provisions', legalRef: 'Section 185 MV Act' },

  // ─── NO DRIVING LICENSE ────────────────────────────────────────
  { violationCode: 'NO_DL', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 5000, maxFine: 5000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'Minor (under 18): Parent/Guardian faces ₹25,000 and 3 years jail', legalRef: 'Section 181 MV Act' },

  // ─── NO RC ──────────────────────────────────────────────────────
  { violationCode: 'NO_RC', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 5000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'Vehicle may be seized', legalRef: 'Section 192 MV Act' },

  // ─── NO INSURANCE ──────────────────────────────────────────────
  { violationCode: 'NO_INSURANCE', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 4000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 90, notes: 'First offence: ₹2,000 or 3 months imprisonment. Second offence: ₹4,000 or 3 months', legalRef: 'Section 196 MV Act' },

  // ─── NO PUC ──────────────────────────────────────────────────────
  { violationCode: 'NO_PUC', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 10000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 180, notes: 'Fines increased significantly under 2019 amendment', legalRef: 'Section 190(2) MV Act' },

  // ─── NO PERMIT ───────────────────────────────────────────────────
  { violationCode: 'NO_PERMIT', vehicleTypeCode: 'HMV', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 10000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'Applies only to commercial vehicles requiring permits', legalRef: 'Section 192A MV Act' },
  { violationCode: 'NO_PERMIT', vehicleTypeCode: '3W', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 10000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 192A MV Act' },

  // ─── FAKE DL ────────────────────────────────────────────────────
  { violationCode: 'FAKE_DL', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 10000, maxFine: 10000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 365, notes: 'Criminal offence. Prosecution under relevant IPC sections', legalRef: 'Section 182 MV Act' },

  // ─── NO HELMET ──────────────────────────────────────────────────
  { violationCode: 'NO_HELMET', vehicleTypeCode: '2W', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'License may be suspended for 3 months. Applies to rider and pillion', legalRef: 'Section 129 MV Act' },
  { violationCode: 'NO_HELMET', vehicleTypeCode: 'MCWOG', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 129 MV Act' },
  { violationCode: 'NO_HELMET', vehicleTypeCode: 'MCG', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 129 MV Act' },

  // ─── NO SEATBELT ────────────────────────────────────────────────
  { violationCode: 'NO_SEATBELT', vehicleTypeCode: 'LMV', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'Applies to driver and all passengers', legalRef: 'Section 194B MV Act' },
  { violationCode: 'NO_SEATBELT', vehicleTypeCode: 'HMV', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 194B MV Act' },

  // ─── TRIPLE RIDING ──────────────────────────────────────────────
  { violationCode: 'TRIPLE_RIDING', vehicleTypeCode: '2W', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: 'Maximum 2 persons on a two-wheeler', legalRef: 'Section 128 MV Act' },

  // ─── PHONE DRIVING ──────────────────────────────────────────────
  { violationCode: 'PHONE_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 10000, repeatMultiplier: 10, licensePoints: 0, imprisonmentDays: 0, notes: 'First offence: ₹1,000. Repeat offence: ₹10,000', legalRef: 'Section 184 MV Act' },

  // ─── DANGEROUS DRIVING ──────────────────────────────────────────
  { violationCode: 'DANGEROUS_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 5000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 365, notes: 'Repeat: up to 2 years jail', legalRef: 'Section 184 MV Act' },

  // ─── JUVENILE DRIVING ───────────────────────────────────────────
  { violationCode: 'JUVENILE_DRIVING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 25000, maxFine: 25000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 1095, notes: 'Guardian/owner: ₹25,000 fine, 3 years jail, vehicle registration cancelled, guardian\'s DL cancelled', legalRef: 'Section 199A MV Act' },

  // ─── RED LIGHT ──────────────────────────────────────────────────
  { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 5000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'State fines vary. ANPR cameras in major cities', legalRef: 'Section 177/119 MV Act' },

  // ─── WRONG WAY ──────────────────────────────────────────────────
  { violationCode: 'WRONG_WAY', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 177 MV Act' },

  // ─── NO INDICATOR ───────────────────────────────────────────────
  { violationCode: 'NO_INDICATOR', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 177 MV Act' },

  // ─── LANE CUTTING ───────────────────────────────────────────────
  { violationCode: 'LANE_CUTTING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 177 MV Act' },

  // ─── NO PARKING ─────────────────────────────────────────────────
  { violationCode: 'NO_PARKING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 1000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'Towing charges extra (₹500–₹1,500)', legalRef: 'Section 177 MV Act' },

  // ─── WRONG PARKING ──────────────────────────────────────────────
  { violationCode: 'WRONG_PARKING', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 500, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 122 MV Act' },

  // ─── PASSENGER OVERLOADING ──────────────────────────────────────
  { violationCode: 'OVERLOADING_PASS', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '₹1,000 per extra passenger', legalRef: 'Section 194 MV Act' },

  // ─── GOODS OVERLOADING ──────────────────────────────────────────
  { violationCode: 'OVERLOADING_GOODS', vehicleTypeCode: 'HMV', stateCode: null, countryCode: 'IN', baseFine: 20000, maxFine: 20000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '₹2,000 per extra tonne or part thereof beyond first tonne', legalRef: 'Section 194 MV Act' },
  { violationCode: 'OVERLOADING_GOODS', vehicleTypeCode: 'LMV', stateCode: null, countryCode: 'IN', baseFine: 2000, maxFine: 2000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 0, notes: '', legalRef: 'Section 194 MV Act' },

  // ─── POLLUTION ──────────────────────────────────────────────────
  { violationCode: 'POLLUTION', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 10000, repeatMultiplier: 6, licensePoints: 0, imprisonmentDays: 180, notes: 'First: ₹1,000. Subsequent: ₹2,000–₹10,000', legalRef: 'Section 190(2) MV Act' },

  // ─── HORN MISUSE ────────────────────────────────────────────────
  { violationCode: 'HORN_MISUSE', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'Pressure horns banned. Silence zones: near hospitals, schools', legalRef: 'Section 190(2) MV Act' },

  // ─── HIT AND RUN ────────────────────────────────────────────────
  { violationCode: 'HIT_AND_RUN', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 200000, maxFine: 200000, repeatMultiplier: 1, licensePoints: 0, imprisonmentDays: 3650, notes: 'Mandatory compensation: ₹2,00,000 for death, ₹50,000 for grievous hurt. Criminal charges apply', legalRef: 'Section 161 MV Act' },

  // ─── TINTED GLASS ───────────────────────────────────────────────
  { violationCode: 'TINTED_GLASS', vehicleTypeCode: 'ALL', stateCode: null, countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, licensePoints: 0, imprisonmentDays: 0, notes: 'VLT (Visible Light Transmission): Front 70%, Side/Rear 50%', legalRef: 'Section 100 MV Act' },

  // ─── STATE-SPECIFIC RULES ────────────────────────────────────────
  // Delhi
  { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'DL', countryCode: 'IN', baseFine: 1000, maxFine: 5000, repeatMultiplier: 2, notes: 'Delhi Traffic Police enforces strictly via ANPR cameras', legalRef: 'Delhi Traffic Rules + Section 177 MV Act' },
  { violationCode: 'NO_PARKING', vehicleTypeCode: 'LMV', stateCode: 'DL', countryCode: 'IN', baseFine: 500, maxFine: 2000, repeatMultiplier: 2, notes: 'Zone-based fines. Towing: ₹600–₹1,500 extra' },
  { violationCode: 'POLLUTION', vehicleTypeCode: 'ALL', stateCode: 'DL', countryCode: 'IN', baseFine: 2000, maxFine: 10000, repeatMultiplier: 3, notes: 'Delhi has strict odd-even and emission rules during winter smog' },

  // Maharashtra
  { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'MH', countryCode: 'IN', baseFine: 500, maxFine: 1500, repeatMultiplier: 2, notes: 'Mumbai: ₹500 for LMV, ₹1,000 for HMV' },
  { violationCode: 'NO_PARKING', vehicleTypeCode: 'LMV', stateCode: 'MH', countryCode: 'IN', baseFine: 1000, maxFine: 5000, repeatMultiplier: 2, notes: 'Mumbai parking: ₹1,000–₹5,000. Towing extra' },

  // Karnataka
  { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'KA', countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, notes: 'Bengaluru: Strict ANPR enforcement' },
  { violationCode: 'NO_HELMET', vehicleTypeCode: '2W', stateCode: 'KA', countryCode: 'IN', baseFine: 500, maxFine: 1000, repeatMultiplier: 2, notes: 'Karnataka slightly lower than national' },

  // Tamil Nadu
  { violationCode: 'NO_HELMET', vehicleTypeCode: '2W', stateCode: 'TN', countryCode: 'IN', baseFine: 1000, maxFine: 1000, repeatMultiplier: 1, notes: 'Tamil Nadu enforces helmet strictly. DL suspension for repeat' },
  { violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', stateCode: 'TN', countryCode: 'IN', baseFine: 10000, maxFine: 15000, repeatMultiplier: 1.5, imprisonmentDays: 180, notes: 'TN has strict anti-drunk driving campaigns' },

  // Telangana
  { violationCode: 'RED_LIGHT', vehicleTypeCode: 'ALL', stateCode: 'TS', countryCode: 'IN', baseFine: 1000, maxFine: 2000, repeatMultiplier: 2, notes: 'Hyderabad: Camera-based enforcement' },

  // Kerala
  { violationCode: 'OVERSPEED', vehicleTypeCode: 'LMV', stateCode: 'KL', countryCode: 'IN', baseFine: 1000, maxFine: 4000, repeatMultiplier: 2, notes: 'Kerala mountain roads: strict speed enforcement' },
  { violationCode: 'DRUNK_DRIVING', vehicleTypeCode: 'ALL', stateCode: 'KL', countryCode: 'IN', baseFine: 10000, maxFine: 10000, repeatMultiplier: 1, imprisonmentDays: 180, notes: 'Kerala strict enforcement, especially on NH66' }
];

// ────────────────────────────────────────────────────────────────
// SEED FUNCTION
// ────────────────────────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      Country.deleteMany({}),
      State.deleteMany({}),
      VehicleType.deleteMany({}),
      Violation.deleteMany({}),
      FineRule.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Insert fresh data
    await Country.insertMany(countries);
    console.log(`✅ Inserted ${countries.length} countries`);

    await State.insertMany(states);
    console.log(`✅ Inserted ${states.length} states`);

    await VehicleType.insertMany(vehicleTypes);
    console.log(`✅ Inserted ${vehicleTypes.length} vehicle types`);

    await Violation.insertMany(violations);
    console.log(`✅ Inserted ${violations.length} violations`);

    await FineRule.insertMany(fineRules);
    console.log(`✅ Inserted ${fineRules.length} fine rules`);

    console.log('\n🎉 Database seeded successfully!');
    console.log(`   Countries: ${countries.length}`);
    console.log(`   States: ${states.length}`);
    console.log(`   Vehicle Types: ${vehicleTypes.length}`);
    console.log(`   Violations: ${violations.length}`);
    console.log(`   Fine Rules: ${fineRules.length}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
