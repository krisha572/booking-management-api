const mongoose = require("mongoose");

const waitlistSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    bookingDate: {
      type: Date,
      required: true
    },

    timeSlot: {
      type: String,
      required: true,
      trim: true
    },

    items: [
      {
        productName: {
          type: String,
          required: true
        },
        quantity: {
          type: Number,
          required: true,
          min: 1
        }
      }
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    position: {
      type: Number,
      required: true,
      min: 1
    },

    status: {
      type: String,
      enum: ["waiting", "promoted", "cancelled"],
      default: "waiting"
    },

    promotedAt: {
      type: Date,
      default: null
    },

    promotedBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Waitlist ordering index
waitlistSchema.index({
  bookingDate: 1,
  timeSlot: 1,
  status: 1,
  position: 1,
  createdAt: 1
});

const Waitlist = mongoose.model("Waitlist", waitlistSchema);

module.exports = Waitlist;