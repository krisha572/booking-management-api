require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Waitlist = require("../models/Waitlist");

let customerId;
let waitlistCustomerId;
let bookingId;

let customerEmail;
let waitlistEmail;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  customerEmail = `cancel${Date.now()}@example.com`;
  waitlistEmail = `wait${Date.now()}@example.com`;
}, 20000);

afterAll(async () => {
  if (customerId) {
    await Booking.deleteMany({ customer: customerId });
    await Waitlist.deleteMany({ customer: customerId });
    await User.deleteOne({ _id: customerId });
  }

  if (waitlistCustomerId) {
    await Booking.deleteMany({ customer: waitlistCustomerId });
    await Waitlist.deleteMany({ customer: waitlistCustomerId });
    await User.deleteOne({ _id: waitlistCustomerId });
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}, 20000);

describe("Transaction-safe Cancellation Tests", () => {
  test("Should promote waitlisted customer after booking cancellation", async () => {

    // Register first customer
    const firstUser = await request(app)
      .post("/api/auth/register")
      .send({
        name: "First Customer",
        email: customerEmail,
        password: "password123"
      });

    expect(firstUser.statusCode).toBe(201);
    customerId = firstUser.body.user.id;

    // Register waitlist customer
    const secondUser = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Waitlist Customer",
        email: waitlistEmail,
        password: "password123"
      });

    expect(secondUser.statusCode).toBe(201);
    waitlistCustomerId = secondUser.body.user.id;

    // Create confirmed booking
    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${firstUser.body.token}`)
      .send({
        bookingDate: "2027-02-10",
        timeSlot: "10:00 AM - 11:00 AM",
        items: [
          {
            productName: "Rice",
            quantity: 2
          }
        ],
        totalAmount: 500
      });

    expect(bookingResponse.statusCode).toBe(201);
    bookingId = bookingResponse.body.booking._id;

    // Add second customer to waitlist
    const waitlistResponse = await request(app)
      .post("/api/waitlist")
      .set("Authorization", `Bearer ${secondUser.body.token}`)
      .send({
        bookingDate: "2027-02-10",
        timeSlot: "10:00 AM - 11:00 AM",
        items: [
          {
            productName: "Wheat",
            quantity: 1
          }
        ],
        totalAmount: 300
      });

    expect(waitlistResponse.statusCode).toBe(201);

    // Cancel first customer's booking
    const cancelResponse = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${firstUser.body.token}`);

    expect(cancelResponse.statusCode).toBe(200);
    expect(cancelResponse.body.success).toBe(true);

    // Verify promoted booking
    expect(cancelResponse.body.promotedBooking).toBeDefined();
    expect(
      cancelResponse.body.promotedBooking.customer.toString()
    ).toBe(waitlistCustomerId);

    // Verify waitlist status
    const updatedWaitlist = await Waitlist.findOne({
      customer: waitlistCustomerId
    });

    expect(updatedWaitlist.status).toBe("promoted");
    expect(updatedWaitlist.promotedBooking).toBeDefined();

    // Verify original booking is cancelled
    const cancelledBooking = await Booking.findById(bookingId);

    expect(cancelledBooking.status).toBe("cancelled");
  });
});