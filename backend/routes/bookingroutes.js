const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");

router.post("/create", async (req, res) => {
  const data = req.body;
  data.price = data.distance_km * 30;

  const booking = new Booking(data);
  await booking.save();

  res.json({ message: "Booking Successful" });
});

router.get("/", async (req, res) => {
  const bookings = await Booking.find();
  res.json(bookings);
});

module.exports = router;
