# Medicare

Full-stack healthcare appointment and diagnostic service booking platform built with **React**, **Vite**, **Tailwind CSS**, **Clerk**, **Node.js / Express 5**, **MongoDB / Mongoose**, **Cloudinary**, and **Stripe**.

## Features

- **Patient Portal**
  - Browse doctors ([/doctors](http://localhost:5173/doctors)) and diagnostic services ([/services](http://localhost:5173/services)) with live search and availability badges.
  - Book doctor consultations (`/doctors/:id`) and medical services (`/services/:id`) with **Cash** or **Stripe Checkout (Online)** payment.
  - View and cancel personal appointments ([/appointments](http://localhost:5173/appointments)) authenticated via Clerk.
  - Contact clinic support via WhatsApp & embedded map ([/contact](http://localhost:5173/contact)).
- **Doctor Portal**
  - JWT-authenticated doctor login ([/doctor-admin/login](http://localhost:5173/doctor-admin/login)) with rate limiting.
  - Live dashboard stats and latest appointments (`/doctor-admin/:id`).
  - Full appointment management: filter, search, confirm, complete, cancel, and reschedule (`/doctor-admin/:id/appointments`).
  - Profile & date/time-slot schedule editor with Cloudinary image uploads (`/doctor-admin/:id/profile/edit`).
- **Security & Data Integrity**
  - Role-based auth: patients via Clerk (`@clerk/express`), doctors via JWT (`bcryptjs` password hashing), and admin-only doctor/service creation & deletion.
  - Strict record ownership checks on every patient and doctor endpoint.
  - Authoritative pricing loaded from MongoDB (never trusted from client payloads).
  - Partial unique index on `appointments` preventing double-booking of active slots while ignoring `Canceled` bookings.
  - Raw-body signature-verified Stripe webhook (`/api/stripe/webhook`) mounted before `express.json()`.
  - Regex escaping on search queries, restricted CORS origins, central error handling, and Multer image/size validation with temp file cleanup.

---

## Project Structure

```text
Medicare/
├── backend/
│   ├── config/          # MongoDB connection (db.js)
│   ├── controllers/     # Doctor, Service, Appointment, ServiceAppointment, Stripe webhook
│   ├── middlewares/     # adminAuth, clerkAuth, doctorAuth, doctorOrPatientAuth, multer, rateLimiters, errorHandler
│   ├── models/          # Doctor, Service, Appointment, ServiceAppointment
│   ├── routes/          # Express routers mounted in server.js
│   ├── utils/           # cloudinary, stripeHelper, escapeRegex
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── assets/      # Images, SVGs, dummyStyles.js
    │   ├── components/  # Navbar, Banner, Certification, HomeDoctors, ServicePage, Testimonial, Footer, etc.
    │   ├── doctor/      # Doctor portal (Navbar, DashboardPage, ListPage, EditProfilePage)
    │   ├── pages/       # Home, DoctorDetail, ServiceDetailPage, NotFound
    │   └── utils/       # Centralized API helper (api.js)
    ├── .env.example
    ├── package.json
    └── vite.config.js
```

---

## Prerequisites

- **Node.js** 20+ and **npm**
- **MongoDB** (Atlas or local instance)
- **Clerk** application (Publishable & Secret keys)
- **Cloudinary** account (for doctor/service image uploads)
- **Stripe** account (test-mode Secret Key & Webhook Secret for online payments)

---

## Environment Variables

### 1. Backend (`backend/.env`)

Copy [backend/.env.example](backend/.env.example) to `backend/.env` and fill in your values:

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `4000` |
| `DNS_SERVERS` | Optional comma-separated DNS servers for SRV lookup | `8.8.8.8,1.1.1.1` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `CLERK_PUBLISHABLE_KEY` | Clerk publishable key | `pk_test_...` |
| `CLERK_SECRET_KEY` | Clerk secret key | `sk_test_...` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `1234567890` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |
| `JWT_SECRET` | Secret for signing doctor JWT tokens | Long random string |
| `ADMIN_USER_IDS` | Comma-separated Clerk user IDs granted admin access | `user_...` |
| `ADMIN_SECRET` | Optional secret header (`x-admin-secret`) for admin scripts | Strong random string |
| `ALLOWED_ORIGINS` | Comma-separated allowed CORS origins | `http://localhost:5173` |
| `FRONTEND_URL` | Frontend base URL for Stripe Checkout redirects | `http://localhost:5173` |
| `STRIPE_SECRET_KEY` | Stripe test secret key | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_...` |
| `LOGIN_RATE_LIMIT_MAX` | Max login requests per 15-minute window per IP | `10` |

### 2. Frontend (`frontend/.env`)

Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env` and fill in your values:

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key (required) | `pk_test_...` |
| `VITE_API_URL` | Backend base URL | `http://localhost:4000` |

---

## Setup & Run Commands

### Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### Run Backend

```bash
cd backend
npm start
```

For development auto-reload with `nodemon`:

```bash
cd backend
npx nodemon server.js
```

### Run Frontend

```bash
cd frontend
npm run dev
```

### Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
npm run preview
```

### Local Stripe Webhook Forwarding (Optional)

Using the Stripe CLI:

```bash
stripe listen --forward-to localhost:4000/api/stripe/webhook
```

Copy the generated `whsec_...` signing secret into `backend/.env` as `STRIPE_WEBHOOK_SECRET`.

---

## Main API Endpoints

- **Doctors (`/api/doctors`):** `GET /`, `GET /:id`, `POST /` (admin), `POST /login` (rate-limited), `PUT /:id` (doctor), `PUT /:id/schedule` (doctor), `GET /:id/stats` (doctor), `DELETE /:id` (admin)
- **Services (`/api/services`):** `GET /`, `GET /:id`, `POST /` (admin), `PUT /:id` (admin), `DELETE /:id` (admin)
- **Doctor Appointments (`/api/appointments`):** `POST /` (Clerk), `GET /me` (Clerk), `GET /confirm` (Clerk), `GET /doctor/:doctorId` (doctor), `PUT /:id` (doctor), `PATCH /:id/cancel` (patient or doctor), `PATCH /:id/complete` (doctor), `PATCH /:id/reschedule` (doctor)
- **Service Appointments (`/api/service-appointments`):** `POST /` (Clerk), `GET /me` (Clerk), `GET /confirm` (Clerk), `PATCH /:id/cancel` (Clerk)
- **Stripe Webhook:** `POST /api/stripe/webhook` (raw body + Stripe signature verification)
