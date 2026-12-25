require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");

let testEmail;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  testEmail = `test${Date.now()}@example.com`;
}, 15000);

afterAll(async () => {
  await User.deleteOne({ email: testEmail });
  await mongoose.connection.close();
}, 15000);

describe("Authentication API Tests", () => {
  test("Should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: testEmail,
        password: "password123"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe(testEmail);
  });

  test("Should login an existing user", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: "password123"
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });
});