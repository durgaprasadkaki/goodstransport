const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");

// Create a new booking
router.post("/create", async (req, res) => {
  try {
    const data = req.body;

    // Validate required fields
    if (!data.user_name || !data.phone || !data.email || !data.pickup_location || !data.drop_location) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Calculate price based on booking type
    if (data.type === "travel") {
      data.price = data.distance_km * 30;
    } else if (data.type === "goods") {
      data.price = data.estimatedPrice || 0;
    }

    const booking = new Booking(data);
    await booking.save();

    res.status(201).json({ 
      message: "Booking Successful",
      bookingId: booking._id,
      booking: booking
    });
  } catch (error) {
    console.error("Booking creation error:", error);
    res.status(500).json({ error: "Failed to create booking: " + error.message });
  }
});

// Get all bookings
router.get("/", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// Get booking by ID
router.get("/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch booking" });
  }
});

// Update booking status
router.put("/:id", async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }
    res.json({ message: "Booking updated", booking: booking });
  } catch (error) {
    res.status(500).json({ error: "Failed to update booking" });
  }
});

// Get bookings by user (phone number)
router.get("/user/:phone", async (req, res) => {
  try {
    const bookings = await Booking.find({ phone: req.params.phone }).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch user bookings" });
  }
});

module.exports = router;
