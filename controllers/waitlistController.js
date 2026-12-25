const mongoose = require("mongoose");
const Waitlist = require("../models/Waitlist");

// Add Customer to Waitlist
const addToWaitlist = async (req, res, next) => {
  try {
    const { bookingDate, timeSlot, items, totalAmount } = req.body;

    if (
      !bookingDate ||
      !timeSlot ||
      !items ||
      !items.length ||
      totalAmount === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all waitlist details"
      });
    }

    const lastEntry = await Waitlist.findOne({
      bookingDate: new Date(bookingDate),
      timeSlot,
      status: "waiting"
    }).sort({ position: -1 });

    const position = lastEntry ? lastEntry.position + 1 : 1;

    const waitlistEntry = await Waitlist.create({
      customer: req.user._id,
      bookingDate,
      timeSlot,
      items,
      totalAmount,
      position
    });

    res.status(201).json({
      success: true,
      message: "Added to waitlist successfully",
      waitlistEntry
    });
  } catch (error) {
    next(error);
  }
};

// Get My Waitlist with Cursor Pagination
const getMyWaitlist = async (req, res, next) => {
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

      filter._id = {
        $lt: new mongoose.Types.ObjectId(cursor)
      };
    }

    const waitlist = await Waitlist.find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1);

    const hasMore = waitlist.length > limit;

    if (hasMore) {
      waitlist.pop();
    }

    const nextCursor = hasMore
      ? waitlist[waitlist.length - 1]._id
      : null;

    res.status(200).json({
      success: true,
      count: waitlist.length,
      hasMore,
      nextCursor,
      waitlist
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addToWaitlist,
  getMyWaitlist
};