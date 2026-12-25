require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");
const Booking = require("../models/Booking");

let token;
let userId;
let bookingId;
let testEmail;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  testEmail = `booking${Date.now()}@example.com`;

  const registerResponse = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Booking Test User",
      email: testEmail,
      password: "password123"
    });

  token = registerResponse.body.token;
  userId = registerResponse.body.user.id;
}, 20000);

afterAll(async () => {
  if (userId) {
    await Booking.deleteMany({ customer: userId });
    await User.deleteOne({ _id: userId });
  }

  await mongoose.connection.close();
}, 20000);

describe("Booking API Tests", () => {
  test("Should create a new booking", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bookingDate: "2027-01-05",
        timeSlot: "10:00 AM - 11:00 AM",
        items: [
          {
            productName: "Rice",
            quantity: 2
          }
        ],
        totalAmount: 500
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);

    bookingId = response.body.booking._id;
  });

  test("Should get all my bookings", async () => {
    const response = await request(app)
      .get("/api/bookings")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.bookings.length).toBeGreaterThan(0);
  });

  test("Should get booking by ID", async () => {
    const response = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.booking._id).toBe(bookingId);
  });

  test("Should update a booking", async () => {
    const response = await request(app)
      .put(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        totalAmount: 700
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.booking.totalAmount).toBe(700);
  });
});