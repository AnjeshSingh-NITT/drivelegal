# 🚗 DriveLegal — AI-Powered Indian Traffic Law Assistant

> Built for the **IIT Madras Road Safety Hackathon 2026** — DriveLegal track  
> Submission Deadline: 31 May 2026

---

## What is DriveLegal?

DriveLegal is a full-stack web application that helps Indian citizens instantly look up traffic laws, calculate challan (fine) amounts, and understand their rights on the road — powered by an AI chatbot and a comprehensive rule engine covering all 36 Indian states and UTs.

### Why it matters
- India has **1.5 lakh+ road accident deaths** per year
- Most violations happen due to **ignorance of laws**, not intentional defiance
- Traffic fines vary by **state, vehicle type, and repeat offence** — making them confusing
- Citizens often **overpay or underpay challans** due to lack of information

---

## Features

| Feature | Description |
|---|---|
| 🤖 AI Chatbot | Natural language queries about traffic laws, answered by GPT with rule-based fallback |
| 💰 Challan Calculator | Exact fine calculation by violation × vehicle type × state |
| 📍 Geo-fenced Rules | State-specific rules where available, national fallback |
| 📖 Laws Browser | Browse all 28 violation types, filter by category, search |
| 📱 Offline Support | IndexedDB caching — works without internet after first load |
| 🌐 All India Coverage | 36 states/UTs, 28 violations, 50+ fine rules from MV Act 2019 |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Query, idb (IndexedDB) |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB |
| AI | OpenAI GPT-3.5 with full rule-based fallback (works without API key) |
| Caching | NodeCache (server), IndexedDB (client) |

---

## Project Structure

```
drivelegal/
├── backend/
│   └── src/
│       ├── server.js              # Express app entry
│       ├── models/index.js        # Mongoose schemas
│       ├── routes/
│       │   ├── location.js        # GET /api/location/*
│       │   ├── rules.js           # GET /api/rules/*
│       │   ├── fine.js            # POST /api/calculate-fine
│       │   └── chat.js            # POST /api/chat
│       ├── services/
│       │   ├── ruleEngine.js      # Fine calculation with cascading fallback
│       │   └── chatbot.js         # AI + rule-based chat
│       ├── middleware/
│       │   └── errorHandler.js
│       ├── utils/db.js
│       ├── data/seed.js           # All India data
│       └── tests/
│           └── drivelegal.test.js # 30 test cases
└── frontend/
    └── src/
        ├── App.jsx                # Root layout, tabs
        ├── context/AppContext.jsx # Global state
        ├── services/api.js        # API calls + IndexedDB cache
        ├── utils/helpers.js       # Formatters, helpers
        └── components/
            ├── chat/Chatbot.jsx
            ├── calculator/Calculator.jsx
            ├── location/LocationBar.jsx
            └── ui/RulesBrowser.jsx
```

---

## Data Coverage

### Violations (28 types across 9 categories)
- ⚡ **Speed**: Over-speeding, Racing
- 🍺 **Alcohol**: Drunk Driving, Drug Driving
- 📄 **Documents**: No DL, No RC, No Insurance, No PUC, No Permit, Fake DL
- 🦺 **Safety**: No Helmet, No Seatbelt, Triple Riding, Mobile While Driving, Dangerous Driving, Juvenile Driving
- 🚦 **Signals**: Red Light, Wrong Way, No Indicator, Lane Cutting
- 🅿️ **Parking**: No Parking, Wrong Parking
- ⚖️ **Overloading**: Passenger, Goods
- 💨 **Pollution**: Emission violations
- ⚠️ **Other**: Horn misuse, Hit & Run, Tinted Glass

### State-Specific Rules
Delhi, Maharashtra, Karnataka, Tamil Nadu, Telangana, Kerala (more easily extensible)

---

## Rule Engine: Cascading Fallback

```
State + Vehicle-specific rule  ← most specific
    ↓ (not found)
State + ALL-vehicles rule
    ↓ (not found)
National + Vehicle-specific rule
    ↓ (not found)
National + ALL-vehicles rule   ← least specific
    ↓ (not found)
"No rule found" message        ← graceful failure
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Service health |
| GET | `/api/location/detect` | IP-based location |
| GET | `/api/location/states?countryCode=IN` | List all states |
| GET | `/api/location/countries` | List countries |
| POST | `/api/location/reverse` | Lat/lng → location |
| GET | `/api/rules?stateCode=TN` | Rules for location |
| GET | `/api/rules/violations` | All violation types |
| GET | `/api/rules/vehicles` | All vehicle types |
| GET | `/api/rules/categories` | Grouped violations |
| POST | `/api/calculate-fine` | Calculate challan |
| POST | `/api/chat` | AI chatbot |

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install
```bash
git clone <repo>
cd drivelegal

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env: set MONGODB_URI and optionally OPENAI_API_KEY

# Frontend
cd ../frontend
npm install
```

### 2. Seed Database
```bash
cd backend
npm run seed
# Loads all 36 states, 28 violations, 50+ fine rules
```

### 3. Run
```bash
# Terminal 1 — Backend
cd backend && npm run dev      # http://localhost:5000

# Terminal 2 — Frontend
cd frontend && npm run dev     # http://localhost:5173
```

### 4. Test
```bash
cd backend && npm test
# Runs 30 test cases: rule engine + API endpoints
```

---

## Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/drivelegal
OPENAI_API_KEY=sk-...          # Optional — fallback works without it
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

---

## Extending to New States / Countries

Add to `backend/src/data/seed.js`:

```js
// New state
{ stateCode: 'GJ', countryCode: 'IN', name: 'Gujarat', capital: 'Gandhinagar' }

// State-specific fine rule
{
  violationCode: 'RED_LIGHT',
  vehicleTypeCode: 'ALL',
  stateCode: 'GJ',
  countryCode: 'IN',
  baseFine: 750,
  maxFine: 2000,
  repeatMultiplier: 2,
  legalRef: 'Gujarat Motor Vehicles Rules'
}
```

Re-run `npm run seed` — done.

---

## Legal Disclaimer

This application is for **informational purposes only**. Fine amounts and rules are based on publicly available Motor Vehicles Act 2019 data and may vary. Always verify with your local RTO or traffic authority. This is not legal advice.

---

## Team

**Anjesh Singh** · B.Tech EEE, NIT Trichy  
Microsoft Intern · Spider R&D Algorithm Developer  
Built for IIT Madras Road Safety Hackathon 2026


---

## Troubleshooting

### ❌ `connect ECONNREFUSED 127.0.0.1:27017`

MongoDB is not running. Choose one fix:

**Fix A — Start local MongoDB (if already installed):**
```bash
# Ubuntu/Debian
sudo systemctl start mongod
sudo systemctl status mongod   # should say "active (running)"

# macOS
brew services start mongodb-community

# Windows (run as Administrator)
net start MongoDB
```

**Fix B — Install MongoDB locally:**
```bash
# Ubuntu 22.04
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update && sudo apt-get install -y mongodb-org
sudo systemctl start mongod && sudo systemctl enable mongod

# macOS
brew tap mongodb/brew && brew install mongodb-community
brew services start mongodb-community
```

**Fix C — Use MongoDB Atlas (free cloud, no install needed) ✅ Recommended:**
1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) → Sign up free
2. Create a **free M0 cluster** (takes ~2 min)
3. Click **Connect** → **Drivers** → copy the URI
4. Open `backend/.env` and set:
   ```
   MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/drivelegal?retryWrites=true&w=majority
   ```
5. In Atlas dashboard → **Network Access** → Add IP → **Allow from anywhere** (0.0.0.0/0)
6. Re-run seed and start:
   ```bash
   npm run seed
   npm run dev
   ```

### ⚠️ Vite CJS warning
Add `"type": "module"` to `frontend/package.json` — harmless warning, doesn't affect functionality.

### ❌ Frontend shows empty state / no data
Backend must be running first on port 5000 before starting the frontend.
