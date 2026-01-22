const mongoose = require("mongoose");

const BookingSchema = new mongoose.Schema({
  // User Information
  user_name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, required: true },

  // Booking Type (travel or goods)
  type: { type: String, enum: ["travel", "goods"], required: true },

  // Location Information
  pickup_location: { type: String, required: true },
  pickup_pincode: String,
  drop_location: { type: String, required: true },
  drop_pincode: String,
  pickupCoord: {
    lat: Number,
    lng: Number
  },
  dropCoord: {
    lat: Number,
    lng: Number
  },

  // Vehicle & Distance
  vehicle_type: { type: String, required: true },
  distance_km: { type: Number, required: true },

  // Pricing
  price: Number,
  estimatedPrice: Number,

  // Goods-specific fields
  parcel_weight: Number,
  parcel_description: String,

  // Booking Status
  status: { type: String, default: "Pending", enum: ["Pending", "Confirmed", "In Progress", "Completed", "Cancelled"] },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Automatically update updatedAt on save
BookingSchema.pre("save", function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model("Booking", BookingSchema);
