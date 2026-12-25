require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");
const Waitlist = require("../models/Waitlist");

let token;
let userId;
let testEmail;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  testEmail = `waitlist${Date.now()}@example.com`;

  const registerResponse = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Waitlist Test User",
      email: testEmail,
      password: "password123"
    });

  token = registerResponse.body.token;
  userId = registerResponse.body.user.id;
}, 20000);

afterAll(async () => {
  if (userId) {
    await Waitlist.deleteMany({ customer: userId });
    await User.deleteOne({ _id: userId });
  }

  await mongoose.connection.close();
}, 20000);

describe("Waitlist API Tests", () => {
  test("Should add customer to waitlist", async () => {
    const response = await request(app)
      .post("/api/waitlist")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bookingDate: "2027-01-10",
        timeSlot: "11:00 AM - 12:00 PM",
        items: [
          {
            productName: "Wheat",
            quantity: 2
          }
        ],
        totalAmount: 400
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.waitlistEntry.position).toBe(1);
  });

  test("Should get my waitlist entries", async () => {
    const response = await request(app)
      .get("/api/waitlist")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.waitlist.length).toBeGreaterThan(0);
  });
});