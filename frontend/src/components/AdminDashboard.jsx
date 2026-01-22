import { useState, useEffect } from "react";

export default function AdminDashboard({ onClose }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all, travel, goods

  useEffect(() => {
    fetchBookings();
    const interval = setInterval(fetchBookings, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/bookings/");
      const data = await response.json();
      setBookings(data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        fetchBookings();
      }
    } catch (error) {
      console.error("Error updating booking:", error);
    }
  };

  const filteredBookings = filter === "all" 
    ? bookings 
    : bookings.filter(b => b.type === filter);

  return (
    <div style={{ padding: "20px", backgroundColor: "#f5f5f5", minHeight: "100vh" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
          <h1 style={{ margin: 0, color: "#333" }}>SwiftRide Admin Dashboard</h1>
          {onClose && (
            <button
              onClick={onClose}
              style={{
                padding: "8px 16px",
                backgroundColor: "#FF6B35",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "bold"
              }}
            >
              ← Back to App
            </button>
          )}
        </div>

        {/* Stats Section */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "30px" }}>
          <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <div style={{ fontSize: "28px", fontWeight: "bold", color: "#FF6B35" }}>{bookings.length}</div>
            <div style={{ fontSize: "14px", color: "#666" }}>Total Bookings</div>
          </div>
          <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <div style={{ fontSize: "28px", fontWeight: "bold", color: "#4CAF50" }}>{bookings.filter(b => b.type === "travel").length}</div>
            <div style={{ fontSize: "14px", color: "#666" }}>Travel Bookings</div>
          </div>
          <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <div style={{ fontSize: "28px", fontWeight: "bold", color: "#2196F3" }}>{bookings.filter(b => b.type === "goods").length}</div>
            <div style={{ fontSize: "14px", color: "#666" }}>Goods Bookings</div>
          </div>
          <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <div style={{ fontSize: "28px", fontWeight: "bold", color: "#9C27B0" }}>₹{bookings.reduce((sum, b) => sum + (b.price || 0), 0)}</div>
            <div style={{ fontSize: "14px", color: "#666" }}>Total Revenue</div>
          </div>
        </div>

        {/* Filter Buttons */}
        <div style={{ marginBottom: "20px", display: "flex", gap: "10px" }}>
          <button
            onClick={() => setFilter("all")}
            style={{
              padding: "8px 16px",
              backgroundColor: filter === "all" ? "#FF6B35" : "#ddd",
              color: filter === "all" ? "white" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            All Bookings
          </button>
          <button
            onClick={() => setFilter("travel")}
            style={{
              padding: "8px 16px",
              backgroundColor: filter === "travel" ? "#4CAF50" : "#ddd",
              color: filter === "travel" ? "white" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            Travel Only
          </button>
          <button
            onClick={() => setFilter("goods")}
            style={{
              padding: "8px 16px",
              backgroundColor: filter === "goods" ? "#2196F3" : "#ddd",
              color: filter === "goods" ? "white" : "#333",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            Goods Only
          </button>
        </div>

        {/* Bookings Table */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>Loading...</div>
        ) : filteredBookings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", backgroundColor: "white", borderRadius: "8px" }}>
            No bookings found
          </div>
        ) : (
          <div style={{ overflowX: "auto", backgroundColor: "white", borderRadius: "8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#f5f5f5", borderBottom: "2px solid #ddd" }}>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Name</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Phone</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Email</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Type</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Pickup</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Drop</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Vehicle</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Distance</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Price</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Status</th>
                  <th style={{ padding: "12px", textAlign: "left", fontWeight: "bold" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking._id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "12px" }}>{booking.user_name}</td>
                    <td style={{ padding: "12px" }}>{booking.phone}</td>
                    <td style={{ padding: "12px" }}>{booking.email}</td>
                    <td style={{ padding: "12px" }}>
                      <span style={{
                        padding: "4px 8px",
                        borderRadius: "4px",
                        backgroundColor: booking.type === "travel" ? "#E8F5E9" : "#E3F2FD",
                        color: booking.type === "travel" ? "#2E7D32" : "#1565C0",
                        fontSize: "12px",
                        fontWeight: "bold"
                      }}>
                        {booking.type}
                      </span>
                    </td>
                    <td style={{ padding: "12px", fontSize: "12px" }}>{booking.pickup_location.substring(0, 20)}...</td>
                    <td style={{ padding: "12px", fontSize: "12px" }}>{booking.drop_location.substring(0, 20)}...</td>
                    <td style={{ padding: "12px" }}>{booking.vehicle_type}</td>
                    <td style={{ padding: "12px" }}>{booking.distance_km} km</td>
                    <td style={{ padding: "12px", fontWeight: "bold", color: "#FF6B35" }}>₹{booking.price}</td>
                    <td style={{ padding: "12px" }}>
                      <span style={{
                        padding: "4px 8px",
                        borderRadius: "4px",
                        backgroundColor: booking.status === "Completed" ? "#C8E6C9" : booking.status === "Pending" ? "#FFE0B2" : "#BBDEFB",
                        color: booking.status === "Completed" ? "#1B5E20" : booking.status === "Pending" ? "#E65100" : "#0D47A1",
                        fontSize: "12px",
                        fontWeight: "bold"
                      }}>
                        {booking.status}
                      </span>
                    </td>
                    <td style={{ padding: "12px" }}>
                      <select
                        value={booking.status}
                        onChange={(e) => updateBookingStatus(booking._id, e.target.value)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          border: "1px solid #ddd",
                          cursor: "pointer",
                          fontSize: "12px"
                        }}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: "30px", textAlign: "center", color: "#999", fontSize: "12px" }}>
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
}
