Booking Management API

A RESTful Booking Management API built using Node.js, Express.js, MongoDB, and Mongoose.

Features

- User Registration and Login
- JWT Authentication
- Create, Read, Update, and Cancel Bookings
- Waitlist Management
- Automatic Waitlist Promotion after Booking Cancellation
- Transaction-Safe Cancellation
- Cursor-Based Pagination
- Centralized Error Handling
- Jest and Supertest Testing

Technologies Used

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Jest
- Supertest

Installation

1. Clone the repository:
   
   "git clone https://github.com/krisha572/booking-management-api.git"

2. Open the project folder:
   
   "cd booking-management-api"

3. Install dependencies:
   
   "npm install"

4. Create a ".env" file in the root folder:
   
   PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

5. Start the server:
   
   "npm run dev"

API Endpoints

Authentication

- POST "/api/auth/register"
- POST "/api/auth/login"

Bookings

- POST "/api/bookings"
- GET "/api/bookings"
- GET "/api/bookings/:id"
- PUT "/api/bookings/:id"
- PATCH "/api/bookings/:id/cancel"

Waitlist

- POST "/api/waitlist"
- GET "/api/waitlist"

Protected endpoints require a JWT Bearer Token.

Pagination

Booking and Waitlist listing APIs support cursor-based pagination using "limit" and "cursor" query parameters.

Example:

"GET /api/bookings?limit=10"

Database Design

- User information is stored in the User collection.
- Bookings reference users using MongoDB ObjectId.
- Waitlist entries reference users and promoted bookings.
- Booking items are embedded because they belong to an individual booking.
- Indexes support efficient querying and sorting.

Testing

Run the test suite:

"npm test"

The project test suite passed 11 tests across 5 test suites during development.

Postman Collection

The Postman collection is included in this repository:

"Booking-Management-API.postman_collection.json"

Author

Krisha
