const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBooking,
  cancelBooking
} = require("../controllers/bookingController");

// Create Booking
router.post("/", protect, createBooking);

// Get All Bookings
router.get("/", protect, getMyBookings);

// Get Booking by ID
router.get("/:id", protect, getBookingById);

// Update Booking
router.put("/:id", protect, updateBooking);

// Cancel Booking
router.patch("/:id/cancel", protect, cancelBooking);

module.exports = router;