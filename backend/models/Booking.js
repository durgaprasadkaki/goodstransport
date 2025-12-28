const mongoose = require("mongoose");

const BookingSchema = new mongoose.Schema({
  user_name: String,
  pickup_location: String,
  drop_location: String,
  vehicle_type: String,
  distance_km: Number,
  price: Number,
  status: { type: String, default: "Pending" }
});

module.exports = mongoose.model("Booking", BookingSchema);
