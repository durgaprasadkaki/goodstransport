import { useState, useEffect } from "react";
import CaptainTracking from "./CaptainTracking";

export default function CaptainDashboard({ onClose }) {
  const [captain, setCaptain] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [availableBookings, setAvailableBookings] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("available");
  const [captainForm, setCaptainForm] = useState({ name: "", phone: "", vehicle: "Bike" });
  const [trackingBooking, setTrackingBooking] = useState(null);

  const handleCaptainLogin = (e) => {
    e.preventDefault();
    if (captainForm.name && captainForm.phone && captainForm.vehicle) {
      setCaptain(captainForm);
      setIsLoggedIn(true);
      fetchAvailableBookings();
      const interval = setInterval(fetchAvailableBookings, 10000);
      return () => clearInterval(interval);
    } else {
      alert("Please fill all fields");
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCaptain(null);
    setAvailableBookings([]);
    setMyJobs([]);
  };

  const fetchAvailableBookings = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/bookings/");
      const allBookings = await response.json();
      const pending = allBookings.filter(b => b.status === "Pending" && !b.captainId);
      setAvailableBookings(pending);
    } catch (error) {
      console.error("Error fetching bookings:", error);
    }
  };

  const fetchMyJobs = async () => {
    if (!captain) return;
    try {
      const response = await fetch("http://localhost:3000/api/bookings/");
      const allBookings = await response.json();
      const assigned = allBookings.filter(
        b => b.captainId === captain.phone && b.status !== "Completed"
      );
      setMyJobs(assigned);
    } catch (error) {
      console.error("Error fetching my jobs:", error);
    }
  };

  useEffect(() => {
    if (isLoggedIn && activeTab === "my-jobs") {
      fetchMyJobs();
    }
  }, [activeTab, isLoggedIn]);

  const acceptBooking = async (bookingId) => {
    try {
      const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Confirmed",
          captainId: captain.phone,
          captainName: captain.name,
          captainVehicle: captain.vehicle
        })
      });
      if (response.ok) {
        const updatedBooking = await response.json();
        alert("✅ Job accepted! You have a new booking.");
        setTrackingBooking(updatedBooking.booking);
        fetchAvailableBookings();
        fetchMyJobs();
      }
    } catch (error) {
      console.error("Error accepting booking:", error);
      alert("Failed to accept booking");
    }
  };

  const handleCompleteRide = async () => {
    if (!trackingBooking) return;
    try {
      const response = await fetch(`http://localhost:3000/api/bookings/${trackingBooking._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" })
      });
      if (response.ok) {
        alert("✅ Ride completed! Great work!");
        setTrackingBooking(null);
        fetchMyJobs();
        fetchAvailableBookings();
      }
    } catch (error) {
      console.error("Error completing ride:", error);
    }
  };

  if (trackingBooking) {
    return (
      <CaptainTracking 
        booking={trackingBooking}
        onClose={() => setTrackingBooking(null)}
        onComplete={handleCompleteRide}
      />
    );
  }

  const updateJobStatus = async (bookingId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        alert(`✅ Status updated to ${newStatus}`);
        fetchMyJobs();
        fetchAvailableBookings();
      }
    } catch (error) {
      console.error("Error updating job:", error);
    }
  };

  if (!isLoggedIn) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px"
      }}>
        <div style={{
          backgroundColor: "white",
          padding: "40px",
          borderRadius: "12px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
          maxWidth: "400px",
          width: "100%"
        }}>
          <h1 style={{ textAlign: "center", marginBottom: "30px", color: "#333" }}>
            🚗 Captain Portal
          </h1>
          <p style={{ textAlign: "center", color: "#666", marginBottom: "25px" }}>
            Login to view and accept ride requests
          </p>

          <form onSubmit={handleCaptainLogin}>
            <div style={{ marginBottom: "15px" }}>
              <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold", color: "#333" }}>
                Your Name
              </label>
              <input
                type="text"
                placeholder="Enter your name"
                value={captainForm.name}
                onChange={(e) => setCaptainForm({ ...captainForm, name: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "2px solid #ddd",
                  borderRadius: "6px",
                  fontSize: "14px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div style={{ marginBottom: "15px" }}>
              <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold", color: "#333" }}>
                Phone Number
              </label>
              <input
                type="tel"
                placeholder="Enter your phone"
                value={captainForm.phone}
                onChange={(e) => setCaptainForm({ ...captainForm, phone: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "2px solid #ddd",
                  borderRadius: "6px",
                  fontSize: "14px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div style={{ marginBottom: "25px" }}>
              <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold", color: "#333" }}>
                Vehicle Type
              </label>
              <select
                value={captainForm.vehicle}
                onChange={(e) => setCaptainForm({ ...captainForm, vehicle: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "2px solid #ddd",
                  borderRadius: "6px",
                  fontSize: "14px",
                  boxSizing: "border-box"
                }}
              >
                <option value="Bike">Bike</option>
                <option value="Auto">Auto</option>
                <option value="Economy Car">Economy Car</option>
                <option value="Premium Car">Premium Car</option>
                <option value="Tata Ace">Tata Ace</option>
                <option value="Mini Truck">Mini Truck</option>
              </select>
            </div>

            <button
              type="submit"
              style={{
                width: "100%",
                padding: "12px",
                backgroundColor: "#667eea",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: "pointer",
                transition: "background-color 0.3s"
              }}
            >
              Login to Captain Portal
            </button>
          </form>

          {onClose && (
            <button
              onClick={onClose}
              style={{
                width: "100%",
                marginTop: "15px",
                padding: "10px",
                backgroundColor: "#ddd",
                color: "#333",
                border: "none",
                borderRadius: "6px",
                fontSize: "14px",
                cursor: "pointer"
              }}
            >
              ← Back
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5", padding: "20px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "30px",
          backgroundColor: "white",
          padding: "20px",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}>
          <div>
            <h1 style={{ margin: 0, color: "#333" }}>🚗 Captain Dashboard</h1>
            <p style={{ margin: "5px 0 0 0", color: "#666" }}>
              Welcome, {captain.name} | {captain.vehicle}
            </p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              padding: "10px 20px",
              backgroundColor: "#FF6B35",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            Logout
          </button>
        </div>

        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          <button
            onClick={() => setActiveTab("available")}
            style={{
              padding: "10px 20px",
              backgroundColor: activeTab === "available" ? "#667eea" : "#ddd",
              color: activeTab === "available" ? "white" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "14px"
            }}
          >
            🔔 Available Jobs ({availableBookings.length})
          </button>
          <button
            onClick={() => setActiveTab("my-jobs")}
            style={{
              padding: "10px 20px",
              backgroundColor: activeTab === "my-jobs" ? "#4CAF50" : "#ddd",
              color: activeTab === "my-jobs" ? "white" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "14px"
            }}
          >
            ✅ My Jobs ({myJobs.length})
          </button>
        </div>

        {activeTab === "available" && (
          <div>
            {availableBookings.length === 0 ? (
              <div style={{
                backgroundColor: "white",
                padding: "40px",
                borderRadius: "8px",
                textAlign: "center",
                color: "#999"
              }}>
                <p style={{ fontSize: "16px" }}>No available jobs at the moment</p>
                <p style={{ fontSize: "12px" }}>Refreshing every 10 seconds...</p>
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "15px"
              }}>
                {availableBookings.map((booking) => (
                  <div
                    key={booking._id}
                    style={{
                      backgroundColor: "white",
                      padding: "20px",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                      border: "2px solid #667eea"
                    }}
                  >
                    <div style={{ marginBottom: "15px" }}>
                      <h3 style={{ margin: "0 0 10px 0", color: "#333" }}>
                        {booking.type === "travel" ? "🚗 Ride Request" : "📦 Delivery Request"}
                      </h3>
                      <p style={{ margin: "5px 0", color: "#666", fontSize: "12px" }}>
                        <strong>Name:</strong> {booking.user_name}
                      </p>
                      <p style={{ margin: "5px 0", color: "#666", fontSize: "12px" }}>
                        <strong>Phone:</strong> {booking.phone}
                      </p>
                      <p style={{ margin: "5px 0", color: "#666", fontSize: "12px" }}>
                        <strong>Vehicle Needed:</strong> {booking.vehicle_type}
                      </p>
                    </div>

                    <div style={{
                      backgroundColor: "#f0f0f0",
                      padding: "12px",
                      borderRadius: "6px",
                      marginBottom: "15px",
                      fontSize: "12px"
                    }}>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📍 Pickup:</strong> {booking.pickup_location.substring(0, 30)}...
                      </p>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📍 Drop:</strong> {booking.drop_location.substring(0, 30)}...
                      </p>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📏 Distance:</strong> {booking.distance_km} km
                      </p>
                      <p style={{ margin: "5px 0", fontWeight: "bold", color: "#FF6B35" }}>
                        <strong>💰 Earning:</strong> ₹{Math.round(booking.distance_km * 15)} (approx)
                      </p>
                    </div>

                    <button
                      onClick={() => acceptBooking(booking._id)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        backgroundColor: "#667eea",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: "bold",
                        fontSize: "14px",
                        transition: "background-color 0.3s"
                      }}
                      onMouseOver={(e) => e.target.style.backgroundColor = "#5568d3"}
                      onMouseOut={(e) => e.target.style.backgroundColor = "#667eea"}
                    >
                      ✅ Accept Job
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "my-jobs" && (
          <div>
            {myJobs.length === 0 ? (
              <div style={{
                backgroundColor: "white",
                padding: "40px",
                borderRadius: "8px",
                textAlign: "center",
                color: "#999"
              }}>
                <p style={{ fontSize: "16px" }}>No active jobs</p>
                <p style={{ fontSize: "12px" }}>Check "Available Jobs" tab to accept new requests</p>
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "15px"
              }}>
                {myJobs.map((booking) => (
                  <div
                    key={booking._id}
                    style={{
                      backgroundColor: "white",
                      padding: "20px",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                      border: "2px solid #4CAF50"
                    }}
                  >
                    <div style={{ marginBottom: "15px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                        <h3 style={{ margin: 0, color: "#333" }}>
                          {booking.type === "travel" ? "🚗 Ride" : "📦 Delivery"}
                        </h3>
                        <span style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          backgroundColor: booking.status === "In Progress" ? "#FFE082" : "#C8E6C9",
                          color: booking.status === "In Progress" ? "#E65100" : "#1B5E20",
                          fontSize: "11px",
                          fontWeight: "bold"
                        }}>
                          {booking.status}
                        </span>
                      </div>
                      <p style={{ margin: "5px 0", color: "#666", fontSize: "12px" }}>
                        <strong>Customer:</strong> {booking.user_name}
                      </p>
                      <p style={{ margin: "5px 0", color: "#666", fontSize: "12px" }}>
                        <strong>Phone:</strong> {booking.phone}
                      </p>
                    </div>

                    <div style={{
                      backgroundColor: "#f0f0f0",
                      padding: "12px",
                      borderRadius: "6px",
                      marginBottom: "15px",
                      fontSize: "12px"
                    }}>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📍 Pickup:</strong> {booking.pickup_location.substring(0, 25)}...
                      </p>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📍 Drop:</strong> {booking.drop_location.substring(0, 25)}...
                      </p>
                      <p style={{ margin: "5px 0" }}>
                        <strong>📏 Distance:</strong> {booking.distance_km} km
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
                      <button
                        onClick={() => setTrackingBooking(booking)}
                        style={{
                          padding: "8px",
                          backgroundColor: "#667eea",
                          color: "white",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: "bold"
                        }}
                      >
                        🗺️ View Route
                      </button>
                      <div style={{ display: "flex", gap: "8px" }}>
                        {booking.status === "Confirmed" && (
                          <button
                            onClick={() => updateJobStatus(booking._id, "In Progress")}
                            style={{
                              flex: 1,
                              padding: "8px",
                              backgroundColor: "#2196F3",
                              color: "white",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: "bold"
                            }}
                          >
                            🚀 Start
                          </button>
                        )}
                        {booking.status === "In Progress" && (
                          <button
                            onClick={() => updateJobStatus(booking._id, "Completed")}
                            style={{
                              flex: 1,
                              padding: "8px",
                              backgroundColor: "#4CAF50",
                              color: "white",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: "bold"
                            }}
                          >
                            ✅ Complete
                          </button>
                        )}
                        <button
                          onClick={() => updateJobStatus(booking._id, "Cancelled")}
                          style={{
                            flex: 1,
                            padding: "8px",
                            backgroundColor: "#F44336",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "bold"
                          }}
                        >
                          ❌ Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
