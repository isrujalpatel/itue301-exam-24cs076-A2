# MediSlot Clinic Appointment Booking System

A full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Structure

```
itue301-exam-24cs076-A2/
├── backend/
│   ├── config/db.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## MongoDB Setup

1. Start a local MongoDB instance (`mongod`) or create a free cluster on **MongoDB Atlas**.
2. Copy `backend/.env.example` to `backend/.env` and set your connection string and JWT secret:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key
   ```
3. Seed the database with initial doctors (including one unavailable doctor) and a sample doctor login (`doctor@medislot.com` / `doctor123`):
   ```bash
   cd backend
   npm run seed
   ```

---

## Running the Backend

```bash
cd backend
npm install
npm start
# or: node server.js
```

The API server runs at `http://localhost:5000` (base path `/api/v1`).

---

## Running the Frontend

1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Task 2: Lazy Loading Bundle-Size Measurement

Measured using `npm run build` (`vite build`) in `frontend/`:

| Build Mode | Main JS Bundle (`index-*.js`) | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Before lazy loading (eager import) | 335.78 kB (gzip: 109.49 kB) | None (bundled in main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | 336.58 kB (gzip: 109.86 kB) | `DoctorPanel-D6OLH9ht.js` — 0.50 kB (gzip: 0.35 kB) |

`DoctorPanel` is split into its own chunk and is only downloaded over the network when a `doctor` navigates to `/doctor`.

---

## Task 3: Richardson Maturity Model Level

This API reaches **Level 2** of the Richardson Maturity Model.
It models distinct resources with noun-based URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) and pairs them with standard HTTP verbs (`GET`, `POST`, `PATCH`) and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Task 5(b): `GET /api/v1/doctors` Cache Timing Table

Record 3 `X-Cache: MISS` and 3 `X-Cache: HIT` response times in Postman against your running MongoDB instance:

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | _fill from Postman_ | _fill from Postman_ |
| 2 | _fill from Postman_ | _fill from Postman_ |
| 3 | _fill from Postman_ | _fill from Postman_ |
| **Average** | **_avg ms_** | **_avg ms_** |

**Interpretation:** Cache hits are significantly faster than cache misses because `node-cache` serves the serialized doctor list directly from in-process RAM, avoiding a MongoDB network round-trip and query execution.

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 backend instances breaks **stateless service design** because each instance holds isolated in-memory state: `node-cache` leads to stale reads across instances when one instance invalidates its own cache on `PATCH /api/v1/doctors/:id`, and the in-process `EventEmitter` only notifies listeners on the instance that handled the request (losing work if an instance restarts). Additionally, the check-then-insert slot-clash query (`findOne` followed by `create`) has a race condition when two patients book the same doctor/date/slot simultaneously on different instances. To make the service stateless and horizontally scalable, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a durable message broker (**BullMQ/Redis**, **RabbitMQ**, or **Kafka**), and enforce slot uniqueness at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
