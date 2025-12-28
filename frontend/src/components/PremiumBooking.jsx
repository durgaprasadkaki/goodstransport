import { useState } from "react";

function PremiumBooking() {
  const [activeTab, setActiveTab] = useState("travel");
  
  const [travelForm, setTravelForm] = useState({
    user_name: "",
    pickup_location: "",
    drop_location: "",
    vehicle_type: "Bike",
    distance_km: "",
    phone: "",
    email: ""
  });

  const [goodsForm, setGoodsForm] = useState({
    user_name: "",
    pickup_location: "",
    drop_location: "",
    vehicle_type: "Bike",
    distance_km: "",
    phone: "",
    email: "",
    parcel_weight: ""
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleTravelChange = (e) => {
    setTravelForm({ ...travelForm, [e.target.name]: e.target.value });
  };

  const handleGoodsChange = (e) => {
    setGoodsForm({ ...goodsForm, [e.target.name]: e.target.value });
  };

  const bookTravel = async () => {
    if (!travelForm.user_name || !travelForm.pickup_location || !travelForm.drop_location || !travelForm.distance_km) {
      alert("Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("http://localhost:3000/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...travelForm, type: "travel" })
      });
      
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setTravelForm({
            user_name: "",
            pickup_location: "",
            drop_location: "",
            vehicle_type: "Bike",
            distance_km: "",
            phone: "",
            email: ""
          });
          setSuccess(false);
        }, 3000);
      }
    } catch (error) {
      alert("Booking failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const bookGoods = async () => {
    if (!goodsForm.user_name || !goodsForm.pickup_location || !goodsForm.drop_location || !goodsForm.distance_km) {
      alert("Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("http://localhost:3000/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...goodsForm, type: "goods" })
      });
      
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setGoodsForm({
            user_name: "",
            pickup_location: "",
            drop_location: "",
            vehicle_type: "Bike",
            distance_km: "",
            phone: "",
            email: "",
            parcel_weight: ""
          });
          setSuccess(false);
        }, 3000);
      }
    } catch (error) {
      alert("Booking failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="hero-section">
        <div className="hero-content">
          <div className="hero-icon">
            <i className="fas fa-taxi"></i>
          </div>
          <h1>Premium Transport & Delivery Services</h1>
          <p>Your Trusted Partner for Travel and Goods Transportation</p>
        </div>
      </div>

      <div className="main-wrapper">
        {/* Tab Buttons */}
        <div className="tab-container">
          <button 
            className={`tab-btn ${activeTab === "travel" ? "active" : ""}`}
            onClick={() => setActiveTab("travel")}
          >
            <i className="fas fa-taxi"></i> Travel & Rides
          </button>
          <button 
            className={`tab-btn ${activeTab === "goods" ? "active" : ""}`}
            onClick={() => setActiveTab("goods")}
          >
            <i className="fas fa-box"></i> Goods & Parcels
          </button>
        </div>

        {/* Travel Section */}
        {activeTab === "travel" && (
          <div className="booking-container">
            <div className="features-panel">
              <h2>Travel Benefits</h2>
              <div className="feature-list">
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-bolt"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Quick Pickup</h3>
                    <p>Average 3-5 minutes arrival time</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-shield-alt"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Safe & Secure</h3>
                    <p>Verified drivers & safety features</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-map-marker-alt"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Live Tracking</h3>
                    <p>Real-time location updates</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-dollar-sign"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Best Prices</h3>
                    <p>Transparent & competitive rates</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header">
                <h2>Book Your Ride</h2>
                <p>Choose your vehicle and get moving</p>
              </div>

              {success && (
                <div className="success-alert">
                  <i className="fas fa-check-circle"></i>
                  <span>Ride Confirmed! Driver is on the way.</span>
                </div>
              )}

              <form className="booking-form" onSubmit={(e) => { e.preventDefault(); bookTravel(); }}>
                <div className="form-group">
                  <label htmlFor="travel_user_name">
                    <i className="fas fa-user"></i> Full Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="travel_user_name"
                    name="user_name"
                    placeholder="John Doe"
                    value={travelForm.user_name}
                    onChange={handleTravelChange}
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="travel_phone">
                      <i className="fas fa-phone"></i> Phone <span className="required">*</span>
                    </label>
                    <input
                      type="tel"
                      id="travel_phone"
                      name="phone"
                      placeholder="+91 98765 43210"
                      value={travelForm.phone}
                      onChange={handleTravelChange}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="travel_email">
                      <i className="fas fa-envelope"></i> Email
                    </label>
                    <input
                      type="email"
                      id="travel_email"
                      name="email"
                      placeholder="john@example.com"
                      value={travelForm.email}
                      onChange={handleTravelChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="travel_pickup">
                    <i className="fas fa-map-pin"></i> Pickup Location <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="travel_pickup"
                    name="pickup_location"
                    placeholder="Enter pickup address"
                    value={travelForm.pickup_location}
                    onChange={handleTravelChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="travel_drop">
                    <i className="fas fa-location-arrow"></i> Drop Location <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="travel_drop"
                    name="drop_location"
                    placeholder="Enter destination address"
                    value={travelForm.drop_location}
                    onChange={handleTravelChange}
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="travel_vehicle">
                      <i className="fas fa-motorcycle"></i> Vehicle Type <span className="required">*</span>
                    </label>
                    <select 
                      id="travel_vehicle"
                      name="vehicle_type" 
                      value={travelForm.vehicle_type} 
                      onChange={handleTravelChange}
                      className="form-select"
                    >
                      <option value="Bike">Bike - Solo</option>
                      <option value="Auto">Auto - 3 Seater</option>
                      <option value="Economy Car">Economy Car - 4 Seater</option>
                      <option value="Premium Car">Premium Car - Comfort</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="travel_distance">
                      <i className="fas fa-road"></i> Distance (km) <span className="required">*</span>
                    </label>
                    <input
                      type="number"
                      id="travel_distance"
                      name="distance_km"
                      placeholder="0"
                      value={travelForm.distance_km}
                      onChange={handleTravelChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="submit-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Processing...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check"></i> Book Ride
                    </>
                  )}
                </button>
              </form>

              <div className="form-footer">
                <p><i className="fas fa-info-circle"></i> Your driver will arrive in 3-5 minutes</p>
              </div>
            </div>
          </div>
        )}

        {/* Goods Section */}
        {activeTab === "goods" && (
          <div className="booking-container">
            <div className="features-panel">
              <h2>Goods Transport Benefits</h2>
              <div className="feature-list">
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-box"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Safe Handling</h3>
                    <p>Secure packaging & careful transport</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-shield-alt"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Fully Insured</h3>
                    <p>Complete coverage for your goods</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-map-marker-alt"></i>
                  </div>
                  <div className="feature-text">
                    <h3>Live Tracking</h3>
                    <p>Real-time GPS tracking available</p>
                  </div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">
                    <i className="fas fa-headset"></i>
                  </div>
                  <div className="feature-text">
                    <h3>24/7 Support</h3>
                    <p>Dedicated customer support team</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-panel">
              <div className="form-header">
                <h2>Book Your Shipment</h2>
                <p>Fast & reliable goods delivery</p>
              </div>

              {success && (
                <div className="success-alert">
                  <i className="fas fa-check-circle"></i>
                  <span>Shipment Confirmed! We'll contact you soon.</span>
                </div>
              )}

              <form className="booking-form" onSubmit={(e) => { e.preventDefault(); bookGoods(); }}>
                <div className="form-group">
                  <label htmlFor="goods_user_name">
                    <i className="fas fa-user"></i> Full Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="goods_user_name"
                    name="user_name"
                    placeholder="Business Name"
                    value={goodsForm.user_name}
                    onChange={handleGoodsChange}
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="goods_phone">
                      <i className="fas fa-phone"></i> Phone <span className="required">*</span>
                    </label>
                    <input
                      type="tel"
                      id="goods_phone"
                      name="phone"
                      placeholder="+91 98765 43210"
                      value={goodsForm.phone}
                      onChange={handleGoodsChange}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="goods_email">
                      <i className="fas fa-envelope"></i> Email
                    </label>
                    <input
                      type="email"
                      id="goods_email"
                      name="email"
                      placeholder="business@example.com"
                      value={goodsForm.email}
                      onChange={handleGoodsChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="goods_pickup">
                    <i className="fas fa-map-pin"></i> Pickup Location <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="goods_pickup"
                    name="pickup_location"
                    placeholder="Enter pickup address"
                    value={goodsForm.pickup_location}
                    onChange={handleGoodsChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="goods_drop">
                    <i className="fas fa-location-arrow"></i> Drop Location <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="goods_drop"
                    name="drop_location"
                    placeholder="Enter destination address"
                    value={goodsForm.drop_location}
                    onChange={handleGoodsChange}
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="goods_vehicle">
                      <i className="fas fa-truck"></i> Vehicle Type <span className="required">*</span>
                    </label>
                    <select 
                      id="goods_vehicle"
                      name="vehicle_type" 
                      value={goodsForm.vehicle_type} 
                      onChange={handleGoodsChange}
                      className="form-select"
                    >
                      <option value="Bike">Bike (1-15 kg)</option>
                      <option value="Auto">Auto (20-300 kg)</option>
                      <option value="Tata Ace">Tata Ace (500kg - 750kg)</option>
                      <option value="Mini Truck">Mini Truck (1.5T - 3T)</option>
                      <option value="Lorry">Lorry (5T - 10T)</option>
                      <option value="Trailer">Trailer (15T+)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="goods_weight">
                      <i className="fas fa-weight"></i> Weight (kg) <span className="required">*</span>
                    </label>
                    <input
                      type="number"
                      id="goods_weight"
                      name="parcel_weight"
                      placeholder="0"
                      value={goodsForm.parcel_weight}
                      onChange={handleGoodsChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="goods_distance">
                    <i className="fas fa-road"></i> Distance (km) <span className="required">*</span>
                  </label>
                  <input
                    type="number"
                    id="goods_distance"
                    name="distance_km"
                    placeholder="0"
                    value={goodsForm.distance_km}
                    onChange={handleGoodsChange}
                    className="form-input"
                  />
                </div>

                <button 
                  type="submit" 
                  className="submit-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Processing...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check"></i> Confirm Shipment
                    </>
                  )}
                </button>
              </form>

              <div className="form-footer">
                <p><i className="fas fa-info-circle"></i> Our team will contact you within 30 minutes</p>
              </div>
            </div>
          </div>
        )}

        {/* Stats Section */}
        <div className="stats-section">
          <div className="stat-card">
            <h3>50M+</h3>
            <p>Completed Rides & Shipments</p>
          </div>
          <div className="stat-card">
            <h3>10M+</h3>
            <p>Happy Customers</p>
          </div>
          <div className="stat-card">
            <h3>100+</h3>
            <p>Service Cities</p>
          </div>
          <div className="stat-card">
            <h3>24/7</h3>
            <p>Customer Support</p>
          </div>
        </div>
      </div>

      <footer className="footer">
        <p>&copy; 2025 Premium Transport Services. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default PremiumBooking;