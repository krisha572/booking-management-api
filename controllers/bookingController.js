const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Waitlist = require("../models/Waitlist");
const crypto = require("crypto");

// Create Booking
const createBooking = async (req, res, next) => {
  try {
    const { bookingDate, timeSlot, items, totalAmount } = req.body;

    if (!bookingDate || !timeSlot || !items || !items.length || totalAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: "Please provide all booking details"
      });
    }

    const booking = await Booking.create({
      customer: req.user._id,
      bookingNumber: `BK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      bookingDate,
      timeSlot,
      items,
      totalAmount
    });

    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      booking
    });
  } catch (error) {
    next(error);
  }
};

// Get My Bookings with Cursor Pagination
const getMyBookings = async (req, res, next) => {
  try {
    const limit = Math.min(
      Math.max(parseInt(req.query.limit) || 10, 1),
      50
    );

    const cursor = req.query.cursor;

    const filter = {
      customer: req.user._id
    };

    if (cursor) {
      if (!mongoose.Types.ObjectId.isValid(cursor)) {
        return res.status(400).json({
          success: false,
          message: "Invalid pagination cursor"
        });
      }

      filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const bookings = await Booking.find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1);

    const hasMore = bookings.length > limit;

    if (hasMore) {
      bookings.pop();
    }

    const nextCursor = hasMore
      ? bookings[bookings.length - 1]._id
      : null;

    res.status(200).json({
      success: true,
      count: bookings.length,
      hasMore,
      nextCursor,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

// Get Booking by ID
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }

    res.status(200).json({
      success: true,
      booking
    });
  } catch (error) {
    next(error);
  }
};

// Update Booking
const updateBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({
        success: false,
        message: "Only confirmed bookings can be updated"
      });
    }

    const { bookingDate, timeSlot, items, totalAmount } = req.body;

    if (bookingDate !== undefined) booking.bookingDate = bookingDate;
    if (timeSlot !== undefined) booking.timeSlot = timeSlot;
    if (items !== undefined) booking.items = items;
    if (totalAmount !== undefined) booking.totalAmount = totalAmount;

    await booking.save();

    res.status(200).json({
      success: true,
      message: "Booking updated successfully",
      booking
    });
  } catch (error) {
    next(error);
  }
};

// Cancel Booking with Transaction and Waitlist Promotion
const cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    let responseData;

    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: req.params.id,
        customer: req.user._id,
        status: "confirmed"
      }).session(session);

      if (!booking) {
        const error = new Error(
          "Booking not found or cannot be cancelled"
        );
        error.statusCode = 404;
        throw error;
      }

      booking.status = "cancelled";
      booking.cancelledAt = new Date();

      await booking.save({ session });

      const nextCustomer = await Waitlist.findOneAndUpdate(
        {
          bookingDate: booking.bookingDate,
          timeSlot: booking.timeSlot,
          status: "waiting"
        },
        {
          $set: {
            status: "promoted",
            promotedAt: new Date()
          }
        },
        {
          sort: { position: 1, createdAt: 1 },
          new: true,
          session
        }
      );

      let promotedBooking = null;

      if (nextCustomer) {
        const createdBookings = await Booking.create(
          [
            {
              customer: nextCustomer.customer,
              bookingNumber: `BK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
              bookingDate: nextCustomer.bookingDate,
              timeSlot: nextCustomer.timeSlot,
              items: nextCustomer.items,
              totalAmount: nextCustomer.totalAmount,
              status: "confirmed"
            }
          ],
          { session }
        );

        promotedBooking = createdBookings[0];

        nextCustomer.promotedBooking = promotedBooking._id;

        await nextCustomer.save({ session });
      }

      responseData = {
        success: true,
        message: "Booking cancelled successfully",
        booking,
        promotedBooking
      };
    });

    res.status(200).json(responseData);
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBooking,
  cancelBooking
};