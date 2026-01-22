import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import AdminDashboard from "./components/AdminDashboard";
import CaptainDashboard from "./components/CaptainDashboard";

/* Fix Leaflet's default icon paths (so markers load from the CDN) */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Create custom markers for pickup (green) and drop (red) like Rapido
const createCustomIcon = (color) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const pickupIcon = createCustomIcon('#4CAF50'); // Green
const dropIcon = createCustomIcon('#F44336'); // Red
const driverIcon = createCustomIcon('#FFA500'); // Orange for driver/rider location

function PremiumBooking() {
  const [activeTab, setActiveTab] = useState("travel");
  const [showAdmin, setShowAdmin] = useState(false);
  const [showCaptain, setShowCaptain] = useState(false);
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
  const [travelRoute, setTravelRoute] = useState(null);
  const [goodsRoute, setGoodsRoute] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [isRideActive, setIsRideActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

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
      const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&alternatives=false&geometries=geojson`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Routing failed");
      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error("No routes");
      const route = data.routes[0];
      const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
      
      // Convert GeoJSON coordinates to Leaflet format [lat, lng]
      const routeCoordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      
      // Check if distance exceeds 50km
      if (distanceKm > 50) {
        alert(`Distance (${distanceKm}km) exceeds 50km limit. We only serve within city limits (up to 50km).`);
        if (formType === "travel") {
          setTravelForm((p) => ({ ...p, distance_km: "" }));
          setTravelRoute(null);
        } else {
          setGoodsForm((p) => ({ ...p, distance_km: "" }));
          setGoodsRoute(null);
        }
      } else {
        if (formType === "travel") {
          setTravelForm((p) => ({ ...p, distance_km: distanceKm.toString() }));
          setTravelRoute(routeCoordinates);
        } else {
          setGoodsForm((p) => ({ ...p, distance_km: distanceKm.toString() }));
          setGoodsRoute(routeCoordinates);
        }
      }
    } catch (err) {
      console.warn(err);
      alert("Unable to auto-calculate shortest distance. Please enter manually.");
      if (formType === "travel") {
        setTravelRoute(null);
      } else {
        setGoodsRoute(null);
      }
    } finally {
      setCalculatingDistance(false);
    }
  };

  function RecenterMap({ pickup, drop, driverLoc, isRideActive }) {
    const map = useMap();
    useEffect(() => {
      if (isRideActive && driverLoc) {
        // If ride is active, center on driver location
        map.setView([driverLoc.lat, driverLoc.lng], 15, { animate: true });
      } else if (pickup && drop) {
        // Fit bounds to show both pickup and drop markers
        const bounds = L.latLngBounds([pickup.lat, pickup.lng], [drop.lat, drop.lng]);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      } else if (pickup) {
        map.setView([pickup.lat, pickup.lng], 14, { animate: true });
      } else if (drop) {
        map.setView([drop.lat, drop.lng], 14, { animate: true });
      }
    }, [pickup, drop, driverLoc, isRideActive, map]);
    return null;
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          if (activeTab === "travel") {
            if (!travelPickupCoord) {
              reverseGeocode(loc.lat, loc.lng).then(({ display_name, postcode }) => {
                setTravelPickupCoord(loc);
                setTravelForm((p) => ({ ...p, pickup_location: display_name || p.pickup_location, pickup_pincode: postcode || p.pickup_pincode }));
              });
            }
          } else {
            if (!goodsPickupCoord) {
              reverseGeocode(loc.lat, loc.lng).then(({ display_name, postcode }) => {
                setGoodsPickupCoord(loc);
                setGoodsForm((p) => ({ ...p, pickup_location: display_name || p.pickup_location, pickup_pincode: postcode || p.pickup_pincode }));
              });
            }
          }
        },
        (error) => {
          alert("Unable to get your location. Please enable location services.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const startGPSTracking = () => {
    setIsTracking(true);
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setGoodsPickupCoord(loc);
          reverseGeocode(loc.lat, loc.lng).then(({ display_name, postcode }) => {
            setGoodsForm((p) => ({ ...p, pickup_location: display_name || p.pickup_location, pickup_pincode: postcode || p.pickup_pincode }));
          });
        },
        (error) => {
          alert("Unable to track location: " + error.message);
          setIsTracking(false);
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
      setIsTracking(false);
    }
  };

  const stopGPSTracking = () => {
    setIsTracking(false);
  };

  // Simulate driver location updates for live tracking (in real app, this would come from backend/WebSocket)
  useEffect(() => {
    let intervalId = null;
    if (isRideActive) {
      // Simulate driver moving towards pickup/drop location
      intervalId = setInterval(() => {
        // In a real app, this would fetch from backend API
        // For demo, we'll simulate movement
        if (activeTab === "travel" && travelPickupCoord && travelDropCoord) {
          const progress = Math.min(0.9, (Date.now() % 10000) / 10000);
          const lat = travelPickupCoord.lat + (travelDropCoord.lat - travelPickupCoord.lat) * progress;
          const lng = travelPickupCoord.lng + (travelDropCoord.lng - travelPickupCoord.lng) * progress;
          setDriverLocation({ lat, lng });
        } else if (activeTab === "goods" && goodsPickupCoord && goodsDropCoord) {
          const progress = Math.min(0.9, (Date.now() % 10000) / 10000);
          const lat = goodsPickupCoord.lat + (goodsDropCoord.lat - goodsPickupCoord.lat) * progress;
          const lng = goodsPickupCoord.lng + (goodsDropCoord.lng - goodsPickupCoord.lng) * progress;
          setDriverLocation({ lat, lng });
        }
      }, 2000); // Update every 2 seconds
    } else {
      setDriverLocation(null);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRideActive, activeTab, travelPickupCoord, travelDropCoord, goodsPickupCoord, goodsDropCoord]);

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
        const p = await geocodeToCoord(travelForm.pickup_location);
        const d = await geocodeToCoord(travelForm.drop_location);
        if (p && d) calcShortestRouteFromCoords({ lat: p.lat, lng: p.lng }, { lat: d.lat, lng: d.lng }, "travel");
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
        const p = await geocodeToCoord(goodsForm.pickup_location);
        const d = await geocodeToCoord(goodsForm.drop_location);
        if (p && d) calcShortestRouteFromCoords({ lat: p.lat, lng: p.lng }, { lat: d.lat, lng: d.lng }, "goods");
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
    const distance = parseFloat(travelForm.distance_km);
    if (isNaN(distance) || distance <= 0) {
      alert("Please enter a valid distance");
      return;
    }
    if (distance > 50) {
      alert("Distance exceeds 50km limit. We only serve within city limits (up to 50km).");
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
        setIsRideActive(true); // Start live tracking after successful booking
        setTimeout(() => {
          setSuccess(false);
        }, 3000);
        // Don't clear form immediately - keep it for tracking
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
    const distance = parseFloat(goodsForm.distance_km);
    if (isNaN(distance) || distance <= 0) {
      alert("Please enter a valid distance");
      return;
    }
    if (distance > 50) {
      alert("Distance exceeds 50km limit. We only serve within city limits (up to 50km).");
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
        setIsRideActive(true); // Start live tracking after successful booking
        setTimeout(() => {
          setSuccess(false);
        }, 3000);
        // Don't clear form immediately - keep it for tracking
      }
    } catch (err) {
      alert("Booking failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const defaultCenter = { lat: 20.5937, lng: 78.9629 };

  return (
    showCaptain ? (
      <CaptainDashboard onClose={() => setShowCaptain(false)} />
    ) : showAdmin ? (
      <AdminDashboard onClose={() => setShowAdmin(false)} />
    ) : (
    <div className="app-container">
      <div className="hero-section" style={{ position: "relative" }}>
        <div className="hero-content">
          <div className="hero-icon"><i className="fas fa-motorcycle" /></div>
          <h1>SwiftRide</h1>
          <p>India's Fastest Bike Taxi & Delivery Service</p>
        </div>
        <button 
          onClick={() => setShowCaptain(true)}
          style={{
            position: "absolute",
            top: "15px",
            right: "100px",
            padding: "10px 20px",
            backgroundColor: "#FF6B35",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "bold",
            zIndex: 10,
            transition: "background-color 0.3s"
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = "#FF8555"}
          onMouseOut={(e) => e.target.style.backgroundColor = "#FF6B35"}
        >
          🚗 Captain
        </button>
        <button 
          onClick={() => setShowAdmin(true)}
          style={{
            position: "absolute",
            top: "15px",
            right: "15px",
            padding: "10px 20px",
            backgroundColor: "#333",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "bold",
            zIndex: 10,
            transition: "background-color 0.3s"
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = "#555"}
          onMouseOut={(e) => e.target.style.backgroundColor = "#333"}
        >
          📊 Admin
        </button>
      </div>

      <div className="main-wrapper">
        <div className="tab-container">
          <button className={`tab-btn ${activeTab === "travel" ? "active" : ""}`} onClick={() => setActiveTab("travel")}>
            <i className="fas fa-motorcycle" /> Book a Ride
          </button>
          <button className={`tab-btn ${activeTab === "goods" ? "active" : ""}`} onClick={() => setActiveTab("goods")}>
            <i className="fas fa-shipping-fast" /> Send Package
          </button>
        </div>

        {activeTab === "travel" && (
          <div className="booking-container">
            <div className="features-panel">
              <h2>Travel Benefits</h2>
              <div className="feature-list">
                <div className="feature-item"><div className="feature-icon"><i className="fas fa-bolt" /></div>
                  <div className="feature-text"><h3>Super Fast</h3><p>Ride arrives in 3-5 minutes</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-shield-alt" /></div>
                  <div className="feature-text"><h3>100% Safe</h3><p>Verified captains & safety gear</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-map-marker-alt" /></div>
                  <div className="feature-text"><h3>Live Tracking</h3><p>Track your ride in real-time</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-rupee-sign" /></div>
                  <div className="feature-text"><h3>Affordable</h3><p>Best prices in the city</p></div></div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header"><h2>Book Your Ride</h2><p>City rides up to 50km - Get a bike taxi in minutes</p></div>

              {success && <div className="success-alert"><i className="fas fa-check-circle" /> <span>Confirmed! We'll contact you.</span></div>}

              {isRideActive ? (
                <div style={{ marginBottom: 10, padding: "15px", background: "linear-gradient(135deg, #FFA500 0%, #FF6B35 100%)", borderRadius: "12px", color: "white" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <i className="fas fa-motorcycle" style={{ fontSize: "1.5rem" }} />
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Live Tracking Active</h3>
                      <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.9 }}>Your ride is on the way</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setIsRideActive(false)} className="small-btn" style={{ background: "white", color: "#FF6B35", borderColor: "white", marginTop: "8px" }}>
                    <i className="fas fa-times" /> End Tracking
                  </button>
                </div>
              ) : (
                <div style={{ marginBottom: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <button type="button" onClick={getCurrentLocation} className="small-btn" style={{ background: "#4CAF50", color: "white", borderColor: "#4CAF50" }}>
                    <i className="fas fa-crosshairs" /> Use My Location
                  </button>
                  <button type="button" onClick={() => setSelectMode("pickup")} className="small-btn">Set Pickup</button>
                  <button type="button" onClick={() => setSelectMode("drop")} className="small-btn">Set Drop</button>
                  <span style={{ color: "#666", fontSize: "0.9rem" }}>
                    {selectMode ? `Click map to set ${selectMode}` : "Click buttons to select locations"}
                  </span>
                </div>
              )}

              <div style={{ position: "relative", marginBottom: 12 }}>
                <MapContainer 
                  center={travelPickupCoord || travelDropCoord || defaultCenter} 
                  zoom={travelPickupCoord && travelDropCoord ? 12 : 10} 
                  style={{ height: 400, width: "100%", borderRadius: "12px", zIndex: 1 }}
                  zoomControl={true}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <MapClickHandler />
                  <RecenterMap pickup={travelPickupCoord} drop={travelDropCoord} driverLoc={driverLocation} isRideActive={isRideActive} />
                  {travelRoute && (
                    <Polyline 
                      positions={travelRoute} 
                      color="#FF6B35" 
                      weight={4}
                      opacity={0.8}
                    />
                  )}
                  {travelPickupCoord && <Marker position={[travelPickupCoord.lat, travelPickupCoord.lng]} icon={pickupIcon} />}
                  {travelDropCoord && <Marker position={[travelDropCoord.lat, travelDropCoord.lng]} icon={dropIcon} />}
                  {driverLocation && isRideActive && (
                    <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon} />
                  )}
                </MapContainer>
              </div>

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
                  <label>Pickup Location</label>
                  <input name="pickup_location" value={travelForm.pickup_location} onChange={handleTravelChange} className="form-input" placeholder="Enter pickup address" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {travelForm.pickup_pincode || "—"}</div>
                </div>

                <div className="form-group">
                  <label>Drop Location</label>
                  <input name="drop_location" value={travelForm.drop_location} onChange={handleTravelChange} className="form-input" placeholder="Enter drop address" />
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
                    <label>Distance (km) {calculatingDistance && <em>calculating...</em>} <span style={{ fontSize: 12, color: "#999", fontWeight: "normal" }}>(Max: 50km)</span></label>
                    <input name="distance_km" value={travelForm.distance_km} readOnly className="form-input" />
                  </div>
                </div>

                <button type="submit" className="submit-btn" disabled={loading}>{loading ? "Finding your ride..." : "Book Now"}</button>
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
                  <div className="feature-text"><h3>Safe Delivery</h3><p>Secure handling & careful transport</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-shield-alt" /></div>
                  <div className="feature-text"><h3>Insured</h3><p>Full coverage for your packages</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-map-marker-alt" /></div>
                  <div className="feature-text"><h3>Track Live</h3><p>Real-time GPS tracking</p></div></div>

                <div className="feature-item"><div className="feature-icon"><i className="fas fa-headset" /></div>
                  <div className="feature-text"><h3>24/7 Help</h3><p>Always here to assist you</p></div></div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header"><h2>Send Package</h2><p>City deliveries up to 50km - Fast & reliable service</p></div>

              <div style={{ marginBottom: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <button type="button" onClick={getCurrentLocation} className="small-btn" style={{ background: "#4CAF50", color: "white", borderColor: "#4CAF50" }}>
                  <i className="fas fa-crosshairs" /> Use My Location
                </button>
                {!isTracking ? (
                  <button type="button" onClick={startGPSTracking} className="small-btn" style={{ background: "#2196F3", color: "white", borderColor: "#2196F3" }}>
                    <i className="fas fa-satellite" /> Start GPS Tracking
                  </button>
                ) : (
                  <button type="button" onClick={stopGPSTracking} className="small-btn" style={{ background: "#F44336", color: "white", borderColor: "#F44336" }}>
                    <i className="fas fa-stop-circle" /> Stop Tracking
                  </button>
                )}
                <button type="button" onClick={() => setSelectMode("pickup")} className="small-btn">Set Pickup</button>
                <button type="button" onClick={() => setSelectMode("drop")} className="small-btn">Set Drop</button>
                <span style={{ color: "#666", fontSize: "0.9rem" }}>
                  {isTracking && <span style={{ color: "#2196F3", fontWeight: "bold" }}><i className="fas fa-circle" style={{ fontSize: "8px", marginRight: "4px" }} /> GPS Active</span>}
                  {!isTracking && selectMode && `Click map to set ${selectMode}`}
                  {!isTracking && !selectMode && "Click buttons to select locations"}
                </span>
              </div>

              <div style={{ position: "relative", marginBottom: 12 }}>
                <MapContainer 
                  center={goodsPickupCoord || goodsDropCoord || defaultCenter} 
                  zoom={goodsPickupCoord && goodsDropCoord ? 12 : 10} 
                  style={{ height: 400, width: "100%", borderRadius: "12px", zIndex: 1 }}
                  zoomControl={true}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <MapClickHandler />
                  <RecenterMap pickup={goodsPickupCoord} drop={goodsDropCoord} driverLoc={driverLocation} isRideActive={isRideActive} />
                  {goodsRoute && (
                    <Polyline 
                      positions={goodsRoute} 
                      color="#FF6B35" 
                      weight={4}
                      opacity={0.8}
                    />
                  )}
                  {goodsPickupCoord && <Marker position={[goodsPickupCoord.lat, goodsPickupCoord.lng]} icon={pickupIcon} />}
                  {goodsDropCoord && <Marker position={[goodsDropCoord.lat, goodsDropCoord.lng]} icon={dropIcon} />}
                  {driverLocation && isRideActive && (
                    <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon} />
                  )}
                </MapContainer>
              </div>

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
                  <label>Pickup Location</label>
                  <input name="pickup_location" value={goodsForm.pickup_location} onChange={handleGoodsChange} className="form-input" placeholder="Enter pickup address" />
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Pincode: {goodsForm.pickup_pincode || "—"}</div>
                </div>

                <div className="form-group">
                  <label>Drop Location</label>
                  <input name="drop_location" value={goodsForm.drop_location} onChange={handleGoodsChange} className="form-input" placeholder="Enter drop address" />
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
                  <label>Distance (km) {calculatingDistance && <em>calculating...</em>} <span style={{ fontSize: 12, color: "#999", fontWeight: "normal" }}>(Max: 50km)</span></label>
                  <input name="distance_km" value={goodsForm.distance_km} readOnly className="form-input" />
                </div>

                <div className="price-calculator">
                  <div className="price-item">Base: ₹{priceConfig[goodsForm.vehicle_type]?.basePrice || 0}</div>
                  <div className="price-item">Distance charge: ₹{(parseFloat(goodsForm.distance_km)||0) * (priceConfig[goodsForm.vehicle_type]?.perKm||0)}</div>
                  <div className="price-item">Weight charge: ₹{(parseFloat(goodsForm.parcel_weight)||0) * (priceConfig[goodsForm.vehicle_type]?.perKg||0)}</div>
                  <div className="price-total">Total: ₹{goodsPrice}</div>
                </div>

                <button type="submit" className="submit-btn" disabled={loading}>{loading ? "Processing..." : `Send Package (₹${goodsPrice})`}</button>
              </form>
            </div>
          </div>
        )}

        <div className="stats-section">
          <div className="stat-card"><h3>10M+</h3><p>Happy Riders</p></div>
          <div className="stat-card"><h3>50M+</h3><p>Rides Completed</p></div>
          <div className="stat-card"><h3>100+</h3><p>Cities</p></div>
          <div className="stat-card"><h3>4.8★</h3><p>User Rating</p></div>
        </div>
      </div>

      <footer className="footer"><p>&copy; 2025 SwiftRide. All rights reserved.</p></footer>
    </div>
    )
  );
}

export default PremiumBooking;