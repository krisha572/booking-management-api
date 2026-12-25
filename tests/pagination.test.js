require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Waitlist = require("../models/Waitlist");

let token;
let userId;
let testEmail;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  testEmail = `pagination${Date.now()}@example.com`;

  const registerResponse = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Pagination Test User",
      email: testEmail,
      password: "password123"
    });

  token = registerResponse.body.token;
  userId = registerResponse.body.user.id;

  for (let i = 1; i <= 3; i++) {
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bookingDate: "2027-03-10",
        timeSlot: "10:00 AM - 11:00 AM",
        items: [{ productName: `Product ${i}`, quantity: 1 }],
        totalAmount: 100 * i
      });

    await request(app)
      .post("/api/waitlist")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bookingDate: "2027-03-11",
        timeSlot: "11:00 AM - 12:00 PM",
        items: [{ productName: `Waitlist Product ${i}`, quantity: 1 }],
        totalAmount: 200 * i
      });
  }
}, 30000);

afterAll(async () => {
  if (userId) {
    await Booking.deleteMany({ customer: userId });
    await Waitlist.deleteMany({ customer: userId });
    await User.deleteOne({ _id: userId });
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}, 20000);

describe("Cursor Pagination Tests", () => {
  test("Should paginate bookings using cursor", async () => {
    const firstPage = await request(app)
      .get("/api/bookings?limit=2")
      .set("Authorization", `Bearer ${token}`);

    expect(firstPage.statusCode).toBe(200);
    expect(firstPage.body.bookings).toHaveLength(2);
    expect(firstPage.body.hasMore).toBe(true);
    expect(firstPage.body.nextCursor).toBeDefined();

    const secondPage = await request(app)
      .get(`/api/bookings?limit=2&cursor=${firstPage.body.nextCursor}`)
      .set("Authorization", `Bearer ${token}`);

    expect(secondPage.statusCode).toBe(200);
    expect(secondPage.body.bookings).toHaveLength(1);
    expect(secondPage.body.hasMore).toBe(false);

    const firstIds = firstPage.body.bookings.map(item => item._id);
    const secondIds = secondPage.body.bookings.map(item => item._id);

    expect(firstIds).not.toContain(secondIds[0]);
  });

  test("Should paginate waitlist using cursor", async () => {
    const firstPage = await request(app)
      .get("/api/waitlist?limit=2")
      .set("Authorization", `Bearer ${token}`);

    expect(firstPage.statusCode).toBe(200);
    expect(firstPage.body.waitlist).toHaveLength(2);
    expect(firstPage.body.hasMore).toBe(true);
    expect(firstPage.body.nextCursor).toBeDefined();

    const secondPage = await request(app)
      .get(`/api/waitlist?limit=2&cursor=${firstPage.body.nextCursor}`)
      .set("Authorization", `Bearer ${token}`);

    expect(secondPage.statusCode).toBe(200);
    expect(secondPage.body.waitlist).toHaveLength(1);
    expect(secondPage.body.hasMore).toBe(false);

    const firstIds = firstPage.body.waitlist.map(item => item._id);
    const secondIds = secondPage.body.waitlist.map(item => item._id);

    expect(firstIds).not.toContain(secondIds[0]);
  });
});