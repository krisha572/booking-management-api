const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    bookingNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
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

    status: {
      type: String,
      enum: ["confirmed", "cancelled", "completed"],
      default: "confirmed"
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

    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Compound indexes
bookingSchema.index({
  customer: 1,
  createdAt: -1
});

bookingSchema.index({
  bookingDate: 1,
  timeSlot: 1,
  status: 1
});

bookingSchema.index({
  status: 1,
  createdAt: -1,
  _id: -1
});

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;