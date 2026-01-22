# SwiftRide Codebase Guide for AI Agents

## Project Overview

**SwiftRide** is a full-stack ride-sharing and goods delivery platform mimicking Rapido. It provides:
- **Travel**: Bike taxi, auto, and car booking for passengers (up to 50km)
- **Goods Transport**: Package delivery with multi-vehicle options and weight-based pricing

**Tech Stack**: 
- Backend: Node.js + Express + MongoDB
- Frontend: React 18 + Vite + React-Leaflet + Bootstrap

---

## Architecture & Data Flow

### Core Components

1. **Backend Service** (`backend/`)
   - Express server on `port 3000`
   - MongoDB connection: `mongodb://127.0.0.1:27017/goods_transport`
   - Single collection: `Booking` model stores all travel/goods requests
   - Price calculation: `distance_km * 30` for travel (backend), goods uses client-side calculator

2. **Frontend Application** (`frontend/src/App.jsx`)
   - Monolithic React component (759 lines) — refactoring into smaller components recommended
   - Two service tabs: "Travel" and "Goods Transport"
   - Stateful form management for both booking types
   - Real-time map visualization with interactive location selection

3. **External APIs**
   - **Nominatim (OpenStreetMap)**: Geocoding/reverse-geocoding for address ↔ coordinates
   - **Project-OSRM**: Route calculation (distance & geometry for visualization)
   - India-only service restriction enforced via country_code validation

### Data Flow

```
User Input → Geocoding (Nominatim) → Route Calculation (OSRM) 
→ Map Visualization (Leaflet) → Form Submission → Backend POST 
→ MongoDB → Success Response + Live Tracking Simulation
```

**Key: Nominatim queries include `countrycodes=in` parameter to restrict to India.**

---

## Critical Developer Workflows

### Local Development Setup

**Backend:**
```bash
cd backend
npm install
npm start  # Starts on http://localhost:3000
```
*Prerequisite: MongoDB running locally (default: localhost:27017)*

**Frontend:**
```bash
cd frontend
npm install
npm run dev  # Vite dev server (default: http://localhost:5173)
```

### Debugging Common Issues

1. **Markers not rendering**: Leaflet requires icon URL fixes in App.jsx (lines 8-13) due to ESM bundling
2. **Geocoding returns empty**: Check Nominatim API response format; add debugging with API URLs
3. **Route calculation fails**: Ensure distance < 50km; OSRM occasionally has timeouts
4. **MongoDB connection fails**: Verify `mongod` daemon is running and database exists

---

## Project-Specific Conventions & Patterns

### Form State Management

Both travel & goods forms use identical pattern:
```jsx
const [travelForm, setTravelForm] = useState({
  user_name: "", pickup_location: "", distance_km: "", ...
});
const handleTravelChange = (e) => 
  setTravelForm(p => ({ ...p, [e.target.name]: e.target.value }));
```
**Convention**: Form input name attributes must match state keys exactly.

### Geocoding with Validation

1. Input location → `geocodeToCoord()` → Nominatim API
2. Verify response: `country_code.toLowerCase() !== "in"` → reject non-India
3. Extract: `lat`, `lng`, `display_name`, `postcode`
4. **Pattern**: Debounce user input with 700ms `setTimeout()` before geocoding (lines 395-415)

### Booking Workflow

- **Travel price**: Backend calculates `distance_km * 30`
- **Goods price**: Frontend calculator with vehicle-specific rates:
  ```javascript
  priceConfig = {
    "Bike": {basePrice: 50, perKm: 20, perKg: 5},
    "Auto": {basePrice: 100, perKm: 25, perKg: 8},
    ...
  }
  ```
  Formula: `basePrice + (distance * perKm) + (weight * perKg)`

### Live Tracking Simulation

Post-booking: Driver location simulates movement from pickup → drop over 10-second loop (lines 258-285)
**Real implementation needed**: Replace with WebSocket/polling from backend

---

## Integration Points & External Dependencies

### External APIs Used

| API | Purpose | Rate Limits | Auth |
|-----|---------|-------------|------|
| **Nominatim** | Geocoding (location → coords) | 1 req/sec | None |
| **OSRM** | Route optimization & distance | Public (rate-limited) | None |
| **OpenStreetMap** | Map tiles | Unlimited for Leaflet | None |

### Cross-Component Communication

- **No Redux/Context**: State flows through component props (App.jsx manages all state)
- **API calls**: Direct `fetch()` to `http://localhost:3000/api/bookings/create`
- **Booking data format**: Includes `type` field ("travel" or "goods") + coordinate objects

### Distance Constraints

- **Maximum distance**: 50km (enforced on frontend + backend)
- **Validations**: Both trip types perform identical distance checks pre-submission

---

## Key Files & When to Edit

| File | Purpose | When to Modify |
|------|---------|---|
| [frontend/src/App.jsx](frontend/src/App.jsx#L1) | All UI, forms, map logic | Adding features, fixing UI bugs |
| [backend/server.js](backend/server.js#L1) | Express setup, routes, DB connection | Adding endpoints, changing MongoDB URI |
| [backend/routes/bookingroutes.js](backend/routes/bookingroutes.js#L1) | Booking creation & retrieval | Changing price logic, validation |
| [backend/models/Booking.js](backend/models/Booking.js#L1) | MongoDB schema | Adding new booking fields |

---

## Recommended Improvements for AI Agents

1. **Refactor App.jsx**: Extract `<TravelTab>`, `<GoodsTab>`, `<MapComponent>`, `<PriceCalculator>` into separate files
2. **Replace hardcoded prices**: Move `priceConfig` and pricing constants to `backend/config/pricing.js`
3. **Real-time tracking**: Replace 10-second loop with WebSocket connection to backend
4. **Error handling**: Add try-catch boundaries; missing validation on phone/email formats
5. **API response typing**: Add TypeScript or JSDoc to clarify Nominatim/OSRM response shapes
6. **Booking status persistence**: Current mock tracking doesn't persist; wire up backend status API

---

## Deployment Notes

- **Backend**: Requires MongoDB instance accessible at configured URI
- **Frontend**: Build with `npm run build` → outputs to `dist/`
- **CORS**: Enabled on backend (allows requests from any origin)
- **Hardcoded localhost**: Change `http://localhost:3000` in App.jsx for production
