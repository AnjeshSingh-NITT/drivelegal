# DriveLegal — Architecture Document

## System Overview
```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)              │
│   ┌──────────┐  ┌──────────────┐  ┌─────────────────────┐  │
│   │ Location │  │   Chatbot    │  │  Challan Calculator  │  │
│   │  Module  │  │   Module     │  │      Module          │  │
│   └────┬─────┘  └──────┬───────┘  └──────────┬──────────┘  │
│        │               │                      │             │
│        └───────────────┴──────────────────────┘             │
│                        │ React Query / Context               │
└────────────────────────┼────────────────────────────────────┘
                         │ REST API (JSON)
┌────────────────────────┼────────────────────────────────────┐
│                BACKEND (Node.js + Express)                  │
│   ┌──────────────────────────────────────────────────────┐  │
│   │                    API Layer                          │  │
│   │  /location  /rules  /calculate-fine  /chat           │  │
│   └───────┬─────────┬──────────────────┬─────────────────┘  │
│           │         │                  │                     │
│   ┌───────▼──┐  ┌───▼──────┐  ┌───────▼─────┐             │
│   │  Rule    │  │  Fine    │  │   Chatbot   │             │
│   │  Engine  │  │  Engine  │  │    Layer    │             │
│   └───────┬──┘  └───┬──────┘  └───────┬─────┘             │
└───────────┼─────────┼─────────────────┼────────────────────┘
            │         │                 │
┌───────────▼─────────▼─────────────────▼────────────────────┐
│                   MongoDB Database                          │
│  Countries | States | Violations | VehicleTypes | FineRules │
└─────────────────────────────────────────────────────────────┘
```

## Data Schema
- **Country**: code, name, currency, locale
- **State**: countryCode, stateCode, name, localBody
- **VehicleType**: code, name, description
- **Violation**: code, name, category, description, isCriminal
- **FineRule**: violationCode, vehicleTypeCode, stateCode, countryCode, baseFine, maxFine, points, notes

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/location/detect | Auto-detect location by IP |
| POST | /api/location/reverse | Lat/lng → location |
| GET | /api/rules | Get rules for location |
| GET | /api/rules/violations | List all violations |
| POST | /api/calculate-fine | Calculate fine |
| POST | /api/chat | AI chatbot query |
| GET | /api/health | Health check |

## Rule Engine Logic
1. Query FineRule by (violationCode + vehicleTypeCode + stateCode)
2. If no state rule → fall back to (violationCode + vehicleTypeCode + countryCode)
3. If still no rule → return "rule not found" with suggestion
4. Apply multipliers if applicable (repeat offender, etc.)
