const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
  addToWaitlist,
  getMyWaitlist
} = require("../controllers/waitlistController");

// Add to Waitlist
router.post("/", protect, addToWaitlist);

// Get My Waitlist
router.get("/", protect, getMyWaitlist);

module.exports = router;