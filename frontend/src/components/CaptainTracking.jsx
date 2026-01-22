import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";

export default function CaptainTracking({ booking, onClose, onComplete }) {
  const [route, setRoute] = useState(null);
  const [captainLocation, setCaptainLocation] = useState(null);
  const [eta, setEta] = useState(null);
  const [watchId, setWatchId] = useState(null);

  const pickupIcon = L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: #4CAF50; width: 24px; height: 24px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const dropIcon = L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: #F44336; width: 24px; height: 24px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const captainIcon = L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: #FFA500; width: 24px; height: 24px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  // Fetch route on mount
  useEffect(() => {
    if (booking?.pickupCoord && booking?.dropCoord) {
      fetchRoute();
    }
  }, [booking]);

  // Start tracking captain location
  useEffect(() => {
    if (!captainLocation && navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCaptainLocation(loc);
        },
        (error) => {
          console.error("Geolocation error:", error);
        },
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
      setWatchId(id);
    }

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  const fetchRoute = async () => {
    try {
      const coords = `${booking.pickupCoord.lng},${booking.pickupCoord.lat};${booking.dropCoord.lng},${booking.dropCoord.lat}`;
      const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const routeCoordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
        setRoute(routeCoordinates);
        
        // Calculate ETA in minutes
        const distanceKm = route.distance / 1000;
        const durationMinutes = Math.round(route.duration / 60);
        setEta({ distance: distanceKm, duration: durationMinutes });
      }
    } catch (error) {
      console.error("Error fetching route:", error);
    }
  };

  function MapController({ pickup, drop, captainLoc }) {
    const map = useMap();
    useEffect(() => {
      if (captainLoc && pickup && drop) {
        const bounds = L.latLngBounds(
          [captainLoc.lat, captainLoc.lng],
          [pickup.lat, pickup.lng],
          [drop.lat, drop.lng]
        );
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      } else if (pickup && drop) {
        const bounds = L.latLngBounds([pickup.lat, pickup.lng], [drop.lat, drop.lng]);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }
    }, [captainLoc, pickup, drop, map]);
    return null;
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5", padding: "20px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          backgroundColor: "white",
          padding: "20px",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}>
          <div>
            <h1 style={{ margin: 0, color: "#333" }}>
              {booking.type === "travel" ? "🚗 Ride Tracking" : "📦 Delivery Tracking"}
            </h1>
            <p style={{ margin: "5px 0 0 0", color: "#666", fontSize: "14px" }}>
              Customer: {booking.user_name} | {booking.phone}
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={onClose}
              style={{
                padding: "10px 20px",
                backgroundColor: "#999",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              ← Back
            </button>
            {booking.status === "In Progress" && (
              <button
                onClick={onComplete}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#4CAF50",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold"
                }}
              >
                ✅ Complete Ride
              </button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "20px" }}>
          {/* Map */}
          <div style={{
            backgroundColor: "white",
            borderRadius: "8px",
            overflow: "hidden",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            height: "500px"
          }}>
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={10}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapController 
                pickup={booking.pickupCoord} 
                drop={booking.dropCoord}
                captainLoc={captainLocation}
              />
              {route && <Polyline positions={route} color="#FF6B35" weight={4} opacity={0.8} />}
              {booking.pickupCoord && (
                <Marker 
                  position={[booking.pickupCoord.lat, booking.pickupCoord.lng]} 
                  icon={pickupIcon}
                  title="Pickup Location"
                />
              )}
              {booking.dropCoord && (
                <Marker 
                  position={[booking.dropCoord.lat, booking.dropCoord.lng]} 
                  icon={dropIcon}
                  title="Drop Location"
                />
              )}
              {captainLocation && (
                <Marker 
                  position={[captainLocation.lat, captainLocation.lng]} 
                  icon={captainIcon}
                  title="Your Location"
                />
              )}
            </MapContainer>
          </div>

          {/* Info Panel */}
          <div style={{
            backgroundColor: "white",
            padding: "20px",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            height: "fit-content"
          }}>
            {/* Status */}
            <div style={{
              backgroundColor: booking.status === "In Progress" ? "#FFF3E0" : "#E8F5E9",
              padding: "15px",
              borderRadius: "6px",
              marginBottom: "15px",
              textAlign: "center",
              borderLeft: `4px solid ${booking.status === "In Progress" ? "#FF9800" : "#4CAF50"}`
            }}>
              <p style={{ margin: 0, fontSize: "12px", color: "#666", marginBottom: "5px" }}>
                Status
              </p>
              <p style={{ 
                margin: 0, 
                fontSize: "18px", 
                fontWeight: "bold", 
                color: booking.status === "In Progress" ? "#FF6B35" : "#4CAF50"
              }}>
                {booking.status}
              </p>
            </div>

            {/* Distance & ETA */}
            {eta && (
              <>
                <div style={{
                  backgroundColor: "#F0F7FF",
                  padding: "15px",
                  borderRadius: "6px",
                  marginBottom: "15px",
                  borderLeft: "4px solid #2196F3"
                }}>
                  <p style={{ margin: "0 0 8px 0", fontSize: "12px", color: "#666" }}>
                    📏 Distance
                  </p>
                  <p style={{ margin: 0, fontSize: "20px", fontWeight: "bold", color: "#2196F3" }}>
                    {eta.distance.toFixed(1)} km
                  </p>
                </div>

                <div style={{
                  backgroundColor: "#F0F7FF",
                  padding: "15px",
                  borderRadius: "6px",
                  marginBottom: "15px",
                  borderLeft: "4px solid #2196F3"
                }}>
                  <p style={{ margin: "0 0 8px 0", fontSize: "12px", color: "#666" }}>
                    ⏱️ Estimated Time
                  </p>
                  <p style={{ margin: 0, fontSize: "20px", fontWeight: "bold", color: "#2196F3" }}>
                    {eta.duration} mins
                  </p>
                </div>
              </>
            )}

            {/* Pickup Details */}
            <div style={{
              backgroundColor: "#F5F5F5",
              padding: "12px",
              borderRadius: "6px",
              marginBottom: "12px"
            }}>
              <p style={{ margin: "0 0 8px 0", fontSize: "12px", fontWeight: "bold", color: "#333" }}>
                📍 Pickup
              </p>
              <p style={{ margin: 0, fontSize: "12px", color: "#666", lineHeight: "1.4" }}>
                {booking.pickup_location}
              </p>
              {booking.pickup_pincode && (
                <p style={{ margin: "5px 0 0 0", fontSize: "11px", color: "#999" }}>
                  Pincode: {booking.pickup_pincode}
                </p>
              )}
            </div>

            {/* Drop Details */}
            <div style={{
              backgroundColor: "#F5F5F5",
              padding: "12px",
              borderRadius: "6px",
              marginBottom: "12px"
            }}>
              <p style={{ margin: "0 0 8px 0", fontSize: "12px", fontWeight: "bold", color: "#333" }}>
                📍 Drop
              </p>
              <p style={{ margin: 0, fontSize: "12px", color: "#666", lineHeight: "1.4" }}>
                {booking.drop_location}
              </p>
              {booking.drop_pincode && (
                <p style={{ margin: "5px 0 0 0", fontSize: "11px", color: "#999" }}>
                  Pincode: {booking.drop_pincode}
                </p>
              )}
            </div>

            {/* Customer Contact */}
            <div style={{
              backgroundColor: "#E3F2FD",
              padding: "12px",
              borderRadius: "6px",
              borderLeft: "4px solid #2196F3"
            }}>
              <p style={{ margin: "0 0 8px 0", fontSize: "12px", fontWeight: "bold", color: "#333" }}>
                👤 Customer Contact
              </p>
              <p style={{ margin: "0 0 5px 0", fontSize: "12px", color: "#666" }}>
                <strong>Name:</strong> {booking.user_name}
              </p>
              <p style={{ margin: "0 0 5px 0", fontSize: "12px", color: "#666" }}>
                <strong>Phone:</strong> {booking.phone}
              </p>
              <p style={{ margin: 0, fontSize: "12px", color: "#666" }}>
                <strong>Email:</strong> {booking.email}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
