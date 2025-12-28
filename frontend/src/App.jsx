import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* Fix Leaflet's default icon paths (so markers load from the CDN) */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function PremiumBooking() {
  const [activeTab, setActiveTab] = useState("travel");
  const [calculatingDistance, setCalculatingDistance] = useState(false);
  const [selectMode, setSelectMode] = useState(null);

  const [travelForm, setTravelForm] = useState({
    user_name: "",
    pickup_location: "",
    pickup_pincode: "",
    drop_location: "",
    drop_pincode: "",
    vehicle_type: "Bike",
    distance_km: "",
    phone: "",
    email: ""
  });

  const [goodsForm, setGoodsForm] = useState({
    user_name: "",
    pickup_location: "",
    pickup_pincode: "",
    drop_location: "",
    drop_pincode: "",
    vehicle_type: "Bike",
    distance_km: "",
    phone: "",
    email: "",
    parcel_weight: ""
  });

  const [travelPickupCoord, setTravelPickupCoord] = useState(null);
  const [travelDropCoord, setTravelDropCoord] = useState(null);
  const [goodsPickupCoord, setGoodsPickupCoord] = useState(null);
  const [goodsDropCoord, setGoodsDropCoord] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const priceConfig = {
    Bike: { basePrice: 50, perKm: 10, perKg: 5 },
    Auto: { basePrice: 80, perKm: 15, perKg: 8 },
    "Tata Ace": { basePrice: 150, perKm: 20, perKg: 10 },
    "Mini Truck": { basePrice: 250, perKm: 25, perKg: 12 },
    Lorry: { basePrice: 400, perKm: 35, perKg: 15 },
    Trailer: { basePrice: 600, perKm: 50, perKg: 20 }
  };

  const calculatePrice = (vehicle, distance, weight) => {
    if (!distance || distance <= 0) return 0;
    const config = priceConfig[vehicle] || priceConfig.Bike;
    const distanceCost = distance * config.perKm;
    const weightCost = weight && weight > 0 ? weight * config.perKg : 0;
    return config.basePrice + distanceCost + weightCost;
  };

  const goodsPrice = calculatePrice(
    goodsForm.vehicle_type,
    parseFloat(goodsForm.distance_km) || 0,
    parseFloat(goodsForm.parcel_weight) || 0
  );

  const reverseGeocode = async (lat, lon) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`
      );
      if (!res.ok) return { display_name: "", postcode: "", country_code: "" };
      const data = await res.json();
      const postcode = data?.address?.postcode || "";
      const country_code = data?.address?.country_code || "";
      return { display_name: data.display_name || "", postcode, country_code };
    } catch {
      return { display_name: "", postcode: "", country_code: "" };
    }
  };

  const geocodeToCoord = async (query) => {
    try {
      const params = new URLSearchParams({
        format: "json",
        addressdetails: "1",
        q: query,
        countrycodes: "in",
        limit: "1"
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || !json.length) return null;
      const item = json[0];
      const postcode = item?.address?.postcode || "";
      const country_code = item?.address?.country_code || "";
      return {
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        display_name: item.display_name,
        postcode,
        country_code
      };
    } catch {
      return null;
    }
  };

  const calcShortestRouteFromCoords = async (from, to, formType) => {
    if (!from || !to) return;
    setCalculatingDistance(true);
    try {
      const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
      const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false&alternatives=true`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Routing failed");
      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error("No routes");
      const minMeters = Math.min(...data.routes.map((r) => r.distance || Infinity));
      const distanceKm = Math.round((minMeters / 1000) * 10) / 10;
      if (formType === "travel") {
        setTravelForm((p) => ({ ...p, distance_km: distanceKm.toString() }));
      } else {
        setGoodsForm((p) => ({ ...p, distance_km: distanceKm.toString() }));
      }
    } catch (err) {
      console.warn(err);
      alert("Unable to auto-calculate shortest distance. Please enter manually.");
    } finally {
      setCalculatingDistance(false);
    }
  };

  function RecenterMap({ center }) {
    const map = useMap();
    useEffect(() => {
      if (center && center.lat && center.lng) {
        const zoom = Math.max(map.getZoom() || 10, 12);
        map.setView([center.lat, center.lng], zoom, { animate: true });
      }
    }, [center, map]);
    return null;
  }

  function MapClickHandler() {
    useMapEvents({
      click: async (e) => {
        if (!selectMode) return;
        const latlng = { lat: e.latlng.lat, lng: e.latlng.lng };
        if (activeTab === "travel") {
          if (selectMode === "pickup") {
            const { display_name, postcode, country_code } = await reverseGeocode(latlng.lat, latlng.lng);
            if (country_code && country_code.toLowerCase() !== "in") {
              alert("Please select locations within India.");
              setSelectMode(null);
              return;
            }
            if (travelForm.drop_pincode && postcode && travelForm.drop_pincode === postcode) {
              alert("Pickup and drop are in the same pincode. Inter-city bookings require different pincodes.");
              setSelectMode(null);
              return;
            }
            setTravelPickupCoord(latlng);
            setTravelForm((p) => ({ ...p, pickup_location: display_name || p.pickup_location, pickup_pincode: postcode || p.pickup_pincode }));
            if (travelDropCoord) calcShortestRouteFromCoords({ ...latlng }, travelDropCoord, "travel");
          } else {
            const { display_name, postcode, country_code } = await reverseGeocode(latlng.lat, latlng.lng);
            if (country_code && country_code.toLowerCase() !== "in") {
              alert("Please select locations within India.");
              setSelectMode(null);
              return;
            }
            if (travelForm.pickup_pincode && postcode && travelForm.pickup_pincode === postcode) {
              alert("Pickup and drop are in the same pincode. Inter-city bookings require different pincodes.");
              setSelectMode(null);
              return;
            }
            setTravelDropCoord(latlng);
            setTravelForm((p) => ({ ...p, drop_location: display_name || p.drop_location, drop_pincode: postcode || p.drop_pincode }));
            if (travelPickupCoord) calcShortestRouteFromCoords(travelPickupCoord, { ...latlng }, "travel");
          }
        } else {
          if (selectMode === "pickup") {
            const { display_name, postcode, country_code } = await reverseGeocode(latlng.lat, latlng.lng);
            if (country_code && country_code.toLowerCase() !== "in") {
              alert("Please select locations within India.");
              setSelectMode(null);
              return;
            }
            if (goodsForm.drop_pincode && postcode && goodsForm.drop_pincode === postcode) {
              alert("Pickup and drop are in the same pincode. Inter-city shipments require different pincodes.");
              setSelectMode(null);
              return;
            }
            setGoodsPickupCoord(latlng);
            setGoodsForm((p) => ({ ...p, pickup_location: display_name || p.pickup_location, pickup_pincode: postcode || p.pickup_pincode }));
            if (goodsDropCoord) calcShortestRouteFromCoords({ ...latlng }, goodsDropCoord, "goods");
          } else {
            const { display_name, postcode, country_code } = await reverseGeocode(latlng.lat, latlng.lng);
            if (country_code && country_code.toLowerCase() !== "in") {
              alert("Please select locations within India.");
              setSelectMode(null);
              return;
            }
            if (goodsForm.pickup_pincode && postcode && goodsForm.pickup_pincode === postcode) {
              alert("Pickup and drop are in the same pincode. Inter-city shipments require different pincodes.");
              setSelectMode(null);
              return;
            }
            setGoodsDropCoord(latlng);
            setGoodsForm((p) => ({ ...p, drop_location: display_name || p.drop_location, drop_pincode: postcode || p.drop_pincode }));
            if (goodsPickupCoord) calcShortestRouteFromCoords(goodsPickupCoord, { ...latlng }, "goods");
          }
        }
        setSelectMode(null);
      }
    });
    return null;
  }

  useEffect(() => {
    let cancelled = false;
    const doCalc = async () => {
      if (!travelForm.pickup_location && !travelForm.drop_location) return;
      if (travelForm.pickup_location) {
        const g = await geocodeToCoord(travelForm.pickup_location.trim());
        if (!cancelled && g && !(g.country_code && g.country_code.toLowerCase() !== "in")) {
          setTravelPickupCoord({ lat: g.lat, lng: g.lng });
          setTravelForm((prev) => ({ ...prev, pickup_pincode: g.postcode || prev.pickup_pincode }));
        }
      }
      if (travelForm.drop_location) {
        const d = await geocodeToCoord(travelForm.drop_location.trim());
        if (!cancelled && d && !(d.country_code && d.country_code.toLowerCase() !== "in")) {
          setTravelDropCoord({ lat: d.lat, lng: d.lng });
          setTravelForm((prev) => ({ ...prev, drop_pincode: d.postcode || prev.drop_pincode }));
        }
      }
      if (!cancelled && travelForm.pickup_location && travelForm.drop_location) {
        const pPin = (await geocodeToCoord(travelForm.pickup_location))?.postcode;
        const dPin = (await geocodeToCoord(travelForm.drop_location))?.postcode;
        if (pPin && dPin && pPin === dPin) {
          alert("Pickup and drop resolved to same pincode. Inter-city bookings require different pincodes.");
          setTravelForm((prev) => ({ ...prev, drop_location: "", drop_pincode: "" }));
          setTravelDropCoord(null);
          return;
        }
        if (pPin && dPin && pPin !== dPin) {
          const p = await geocodeToCoord(travelForm.pickup_location);
          const d = await geocodeToCoord(travelForm.drop_location);
          if (p && d) calcShortestRouteFromCoords({ lat: p.lat, lng: p.lng }, { lat: d.lat, lng: d.lng }, "travel");
        }
      }
    };
    const timer = setTimeout(doCalc, 700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [travelForm.pickup_location, travelForm.drop_location]);

  useEffect(() => {
    let cancelled = false;
    const doCalc = async () => {
      if (!goodsForm.pickup_location && !goodsForm.drop_location) return;
      if (goodsForm.pickup_location) {
        const g = await geocodeToCoord(goodsForm.pickup_location.trim());
        if (!cancelled && g && !(g.country_code && g.country_code.toLowerCase() !== "in")) {
          setGoodsPickupCoord({ lat: g.lat, lng: g.lng });
          setGoodsForm((prev) => ({ ...prev, pickup_pincode: g.postcode || prev.pickup_pincode }));
        }
      }
      if (goodsForm.drop_location) {
        const d = await geocodeToCoord(goodsForm.drop_location.trim());
        if (!cancelled && d && !(d.country_code && d.country_code.toLowerCase() !== "in")) {
          setGoodsDropCoord({ lat: d.lat, lng: d.lng });
          setGoodsForm((prev) => ({ ...prev, drop_pincode: d.postcode || prev.drop_pincode }));
        }
      }
      if (!cancelled && goodsForm.pickup_location && goodsForm.drop_location) {
        const pPin = (await geocodeToCoord(goodsForm.pickup_location))?.postcode;
        const dPin = (await geocodeToCoord(goodsForm.drop_location))?.postcode;
        if (pPin && dPin && pPin === dPin) {
          alert("Pickup and drop resolved to same pincode. Inter-city shipments require different pincodes.");
          setGoodsForm((prev) => ({ ...prev, drop_location: "", drop_pincode: "" }));
          setGoodsDropCoord(null);
          return;
        }
        if (pPin && dPin && pPin !== dPin) {
          const p = await geocodeToCoord(goodsForm.pickup_location);
          const d = await geocodeToCoord(goodsForm.drop_location);
          if (p && d) calcShortestRouteFromCoords({ lat: p.lat, lng: p.lng }, { lat: d.lat, lng: d.lng }, "goods");
        }
      }
    };
    const timer = setTimeout(doCalc, 700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [goodsForm.pickup_location, goodsForm.drop_location]);

  const handleTravelChange = (e) =>
    setTravelForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleGoodsChange = (e) =>
    setGoodsForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const bookTravel = async () => {
    if (!travelForm.user_name || !travelForm.pickup_location || !travelForm.drop_location || !travelForm.distance_km) {
      alert("Please fill all required fields");
      return;
    }
    if (!travelForm.pickup_pincode || !travelForm.drop_pincode) {
      alert("Please ensure both pickup and drop resolve to Indian pincodes (inter-city only).");
      return;
    }
    if (travelForm.pickup_pincode === travelForm.drop_pincode) {
      alert("Pickup and drop cannot have the same pincode for inter-city bookings.");
      return;
    }
    setLoading(true);
    try {
      const payload = { ...travelForm, type: "travel", pickupCoord: travelPickupCoord, dropCoord: travelDropCoord };
      const response = await fetch("http://localhost:3000/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setTravelForm({
            user_name: "",
            pickup_location: "",
            pickup_pincode: "",
            drop_location: "",
            drop_pincode: "",
            vehicle_type: "Bike",
            distance_km: "",
            phone: "",
            email: ""
          });
          setSuccess(false);
          setTravelPickupCoord(null);
          setTravelDropCoord(null);
        }, 3000);
      }
    } catch (err) {
      alert("Booking failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const bookGoods = async () => {
    if (!goodsForm.user_name || !goodsForm.pickup_location || !goodsForm.drop_location || !goodsForm.distance_km) {
      alert("Please fill all required fields");
      return;
    }
    if (!goodsForm.pickup_pincode || !goodsForm.drop_pincode) {
      alert("Please ensure both pickup and drop resolve to Indian pincodes (inter-city only).");
      return;
    }
    if (goodsForm.pickup_pincode === goodsForm.drop_pincode) {
      alert("Pickup and drop cannot have the same pincode for inter-city shipments.");
      return;
    }
    setLoading(true);
    try {
      const payload = { ...goodsForm, type: "goods", estimatedPrice: goodsPrice, pickupCoord: goodsPickupCoord, dropCoord: goodsDropCoord };
      const response = await fetch("http://localhost:3000/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setGoodsForm({
            user_name: "",
            pickup_location: "",
            pickup_pincode: "",
            drop_location: "",
            drop_pincode: "",
            vehicle_type: "Bike",
            distance_km: "",
            phone: "",
            email: "",
            parcel_weight: ""
          });
          setSuccess(false);
          setGoodsPickupCoord(null);
          setGoodsDropCoord(null);
        }, 3000);
      }
    } catch (err) {
      alert("Booking failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const defaultCenter = { lat: 20.5937, lng: 78.9629 };

  return (
    <div className="app-container">
      <div className="hero-section">
        <div className="hero-content">
          <div className="hero-icon"><i className="fas fa-taxi" /></div>
          <h1>Premium Transport & Delivery Services</h1>
          <p>Your Trusted Partner for Travel and Goods Transportation</p>
        </div>
      </div>

      <div className="main-wrapper">
        <div className="tab-container">
          <button className={`tab-btn ${activeTab === "travel" ? "active" : ""}`} onClick={() => setActiveTab("travel")}>
            <i className="fas fa-taxi" /> Travel & Rides
          </button>
          <button className={`tab-btn ${activeTab === "goods" ? "active" : ""}`} onClick={() => setActiveTab("goods")}>
            <i className="fas fa-box" /> Goods & Parcels
          </button>
        </div>

        {activeTab === "travel" && (
          <div className="booking-container">
            <div className="features-panel">
              <h2>Travel Benefits</h2>
              <div className="feature-list">
                <div className="feature-item"><div className="feature-icon"><i className="fas fa-bolt" /></div>
                  <div className="feature-text"><h3>Quick Pickup</h3><p>Average 3-5 minutes arrival time</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-shield-alt" /></div>
                  <div className="feature-text"><h3>Safe & Secure</h3><p>Verified drivers & safety features</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-map-marker-alt" /></div>
                  <div className="feature-text"><h3>Live Tracking</h3><p>Real-time location updates</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-dollar-sign" /></div>
                  <div className="feature-text"><h3>Best Prices</h3><p>Transparent & competitive rates</p></div></div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header"><h2>Book Your Ride</h2><p>Choose your vehicle and get moving</p></div>

              {success && <div className="success-alert"><i className="fas fa-check-circle" /> <span>Confirmed! We'll contact you.</span></div>}

              <div style={{ marginBottom: 10 }}>
                <button type="button" onClick={() => setSelectMode("pickup")} className="small-btn">Set Pickup on Map</button>
                <button type="button" onClick={() => setSelectMode("drop")} className="small-btn" style={{ marginLeft: 8 }}>Set Drop on Map</button>
                <span style={{ marginLeft: 12, color: "#666" }}>{selectMode ? `Click map to set ${selectMode}` : "Use map to pick exact location"}</span>
              </div>

              <MapContainer center={travelPickupCoord || travelDropCoord || defaultCenter} zoom={6} style={{ height: 300, width: "100%", marginBottom: 12 }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapClickHandler />
                <RecenterMap center={travelPickupCoord || travelDropCoord || defaultCenter} />
                {travelPickupCoord && <Marker position={[travelPickupCoord.lat, travelPickupCoord.lng]} />}
                {travelDropCoord && <Marker position={[travelDropCoord.lat, travelDropCoord.lng]} />}
              </MapContainer>

              <form className="booking-form" onSubmit={(e) => { e.preventDefault(); bookTravel(); }}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input name="user_name" value={travelForm.user_name} onChange={handleTravelChange} className="form-input" />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone</label>
                    <input name="phone" value={travelForm.phone} onChange={handleTravelChange} className="form-input" />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input name="email" value={travelForm.email} onChange={handleTravelChange} className="form-input" />
                  </div>
                </div>

                <div className="form-group">
                  <label>Pickup Location or PIN</label>
                  <input name="pickup_location" value={travelForm.pickup_location} onChange={handleTravelChange} className="form-input" placeholder="Type address or 6-digit PIN" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {travelForm.pickup_pincode || "—"}</div>
                </div>

                <div className="form-group">
                  <label>Drop Location or PIN</label>
                  <input name="drop_location" value={travelForm.drop_location} onChange={handleTravelChange} className="form-input" placeholder="Type address or 6-digit PIN" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {travelForm.drop_pincode || "—"}</div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Vehicle Type</label>
                    <select name="vehicle_type" value={travelForm.vehicle_type} onChange={handleTravelChange} className="form-select">
                      <option>Bike</option>
                      <option>Auto</option>
                      <option>Economy Car</option>
                      <option>Premium Car</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Distance (km) {calculatingDistance && <em>calculating...</em>}</label>
                    <input name="distance_km" value={travelForm.distance_km} readOnly className="form-input" />
                  </div>
                </div>

                <button type="submit" className="submit-btn" disabled={loading}>{loading ? "Processing..." : "Book Ride"}</button>
              </form>
            </div>
          </div>
        )}

        {activeTab === "goods" && (
          <div className="booking-container">
            <div className="features-panel">
              <h2>Goods Transport Benefits</h2>
              <div className="feature-list">
                <div className="feature-item"><div className="feature-icon"><i className="fas fa-box" /></div>
                  <div className="feature-text"><h3>Safe Handling</h3><p>Secure packaging & careful transport</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-shield-alt" /></div>
                  <div className="feature-text"><h3>Fully Insured</h3><p>Complete coverage for your goods</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-map-marker-alt" /></div>
                  <div className="feature-text"><h3>Live Tracking</h3><p>Real-time GPS tracking available</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-headset" /></div>
                  <div className="feature-text"><h3>24/7 Support</h3><p>Dedicated customer support team</p></div></div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header"><h2>Book Your Shipment</h2><p>Fast & reliable goods delivery</p></div>

              <div style={{ marginBottom: 10 }}>
                <button type="button" onClick={() => setSelectMode("pickup")} className="small-btn">Set Pickup on Map</button>
                <button type="button" onClick={() => setSelectMode("drop")} className="small-btn" style={{ marginLeft: 8 }}>Set Drop on Map</button>
                <span style={{ marginLeft: 12, color: "#666" }}>{selectMode ? `Click map to set ${selectMode}` : "Use map to pick exact location"}</span>
              </div>

              <MapContainer center={goodsPickupCoord || goodsDropCoord || defaultCenter} zoom={6} style={{ height: 300, width: "100%", marginBottom: 12 }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapClickHandler />
                <RecenterMap center={goodsPickupCoord || goodsDropCoord || defaultCenter} />
                {goodsPickupCoord && <Marker position={[goodsPickupCoord.lat, goodsPickupCoord.lng]} />}
                {goodsDropCoord && <Marker position={[goodsDropCoord.lat, goodsDropCoord.lng]} />}
              </MapContainer>

              <form className="booking-form" onSubmit={(e) => { e.preventDefault(); bookGoods(); }}>
                <div className="form-group">
                  <label>Full Name / Business</label>
                  <input name="user_name" value={goodsForm.user_name} onChange={handleGoodsChange} className="form-input" />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone</label>
                    <input name="phone" value={goodsForm.phone} onChange={handleGoodsChange} className="form-input" />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input name="email" value={goodsForm.email} onChange={handleGoodsChange} className="form-input" />
                  </div>
                </div>

                <div className="form-group">
                  <label>Pickup Location or PIN</label>
                  <input name="pickup_location" value={goodsForm.pickup_location} onChange={handleGoodsChange} className="form-input" placeholder="Type address or 6-digit PIN" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {goodsForm.pickup_pincode || "—"}</div>
                </div>

                <div className="form-group">
                  <label>Drop Location or PIN</label>
                  <input name="drop_location" value={goodsForm.drop_location} onChange={handleGoodsChange} className="form-input" placeholder="Type address or 6-digit PIN" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {goodsForm.drop_pincode || "—"}</div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Vehicle Type</label>
                    <select name="vehicle_type" value={goodsForm.vehicle_type} onChange={handleGoodsChange} className="form-select">
                      <option>Bike</option>
                      <option>Auto</option>
                      <option>Tata Ace</option>
                      <option>Mini Truck</option>
                      <option>Lorry</option>
                      <option>Trailer</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Weight (kg)</label>
                    <input name="parcel_weight" type="number" value={goodsForm.parcel_weight} onChange={handleGoodsChange} className="form-input" />
                  </div>
                </div>

                <div className="form-group">
                  <label>Distance (km) {calculatingDistance && <em>calculating...</em>}</label>
                  <input name="distance_km" value={goodsForm.distance_km} readOnly className="form-input" />
                </div>

                <div className="price-calculator">
                  <div className="price-item">Base: ₹{priceConfig[goodsForm.vehicle_type]?.basePrice || 0}</div>
                  <div className="price-item">Distance charge: ₹{(parseFloat(goodsForm.distance_km)||0) * (priceConfig[goodsForm.vehicle_type]?.perKm||0)}</div>
                  <div className="price-item">Weight charge: ₹{(parseFloat(goodsForm.parcel_weight)||0) * (priceConfig[goodsForm.vehicle_type]?.perKg||0)}</div>
                  <div className="price-total">Total: ₹{goodsPrice}</div>
                </div>

                <button type="submit" className="submit-btn" disabled={loading}>{loading ? "Processing..." : `Confirm Shipment (₹${goodsPrice})`}</button>
              </form>
            </div>
          </div>
        )}

        <div className="stats-section">
          <div className="stat-card"><h3>50M+</h3><p>Completed Rides & Shipments</p></div>
          <div className="stat-card"><h3>10M+</h3><p>Happy Customers</p></div>
          <div className="stat-card"><h3>100+</h3><p>Service Cities</p></div>
          <div className="stat-card"><h3>24/7</h3><p>Customer Support</p></div>
        </div>
      </div>

      <footer className="footer"><p>&copy; 2025 Premium Transport Services. All rights reserved.</p></footer>
    </div>
  );
}

export default PremiumBooking;