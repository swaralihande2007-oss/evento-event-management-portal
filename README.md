## Internship Details

**InternID:** CIS1114

# Evénto – Discover. Plan. Celebrate.

A complete, full-stack Event Management Portal built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB Atlas** on the backend. Designed with a cohesive **Midnight Navy, Electric Violet, Lavender & Crisp White** aesthetic, glassmorphic surfaces, smooth scroll/page animations, JWT + bcrypt authentication, role-based dashboards, interactive venue maps, and cryptographically signed QR ticket generation and verification.

---

## Key Features

### Public & Attendee Experience
- **Home**: Animated hero section with spotlight showcase, live quick search, platform statistics, featured celebrations, category cards, upcoming calendar, testimonials, and host CTA.
- **Explore Events**: Full-text search, category pills, city selector, date presets (`Today`, `Next 7 Days`, `Next 30 Days`, `All Upcoming`), min/max price range, sorting (`Date`, `Price`, `Popular`, `Top Rated`), and pagination.
- **Event Details**: High-resolution event imagery, venue/time metadata, highlights, interactive vector venue map with zoom/pan & Google Maps directions, ticket tier availability, wishlist toggle, and live attendee **Reviews & Ratings**.
- **Demo Booking & QR Ticketing**: Multi-tier ticket selection, atomic capacity reservation (prevents overselling), clear **Demo Booking Flow** notice, unique Booking ID (`EVT-YYYY-XXXXXX`), instant HMAC-signed QR code, and downloadable PNG / printable pass.
- **User Dashboard**: Manage upcoming & past/cancelled bookings, cancel reservations (automatically restoring event ticket capacity), browse saved wishlist events, and update profile & password.

### Organizer & Admin Portals
- **Organizer Studio**: Create, edit, publish/unpublish, and delete events; upload cover images (`Multer`); build custom multi-tier tickets; track live sales & demo revenue analytics; manage attendee reservations; and verify/check in tickets via the **Door QR & Booking Code Verifier**.
- **Admin Control Center**: View platform-wide KPIs and category breakdown, promote/demote or suspend/reactivate users and organizers, feature or moderate events, inspect all bookings, and triage Contact Form submissions.
- **About, Contact & FAQ**: Interactive concierge contact form persisted to MongoDB (with optional Nodemailer SMTP email delivery) and expandable FAQ accordion.

---

## Tech Stack

- **Frontend**: React 18, React Router 6, Vite, Tailwind CSS, Lucide Icons, `qrcode`
- **Backend**: Node.js, Express 4, Mongoose 8 (MongoDB Atlas), JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, Nodemailer
- **Testing**: Node.js built-in test runner (`node --test`)

---

## Project Structure

```
evento-event-management-portal/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── public/images/       # High-resolution event photography
│   └── src/
│       ├── components/      # Navbar, Footer, EventCard, InteractiveMap, TicketModal, Modal
│       ├── context/         # AuthContext, ToastContext
│       ├── pages/           # Home, Explore, EventDetails, Booking, Auth, Dashboards, About/Contact
│       └── services/        # Centralized fetch API client
└── server/                  # Node.js + Express + Mongoose REST API
    ├── src/
    │   ├── config/          # MongoDB Atlas connector & Nodemailer mailer
    │   ├── middleware/      # JWT auth, role authorization, Multer upload, error handler
    │   ├── models/          # User, Event, Booking, Review, ContactMessage
    │   ├── routes/          # auth, events, bookings, reviews, wishlist, admin, contact
    │   ├── seed/            # Idempotent database seeder
    │   └── utils/           # Validators & HMAC QR helper
    ├── tests/               # Unit tests
    └── uploads/             # Uploaded event cover images
```

---

## MongoDB Atlas Setup

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a **Database User** with read/write permissions (`Atlas Admin` or `readWriteAnyDatabase`).
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for development testing).
4. Click **Connect -> Drivers** and copy your connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster-url>/evento?retryWrites=true&w=majority&appName=EventoPortal
   ```

---

## Local Installation & Running

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in the project root (or inside `server/.env`) and fill in your credentials:

```bash
cp .env.example .env
```

Update `MONGODB_URI`, `JWT_SECRET`, and `QR_SECRET` inside `.env`.

> **Email Notifications (Optional):** If `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are left blank, the server runs cleanly in console preview mode and logs confirmation emails without blocking bookings.

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Seed Sample Data (Recommended)
Populate realistic events across Weddings, Concerts, Birthdays, Corporate, Festivals, Galas, and Workshops, along with demo accounts:
```bash
npm run seed
```

**Seeded Demo Credentials (Password for all: `Evento@123`):**
- **Attendee**: `user@evento.app`
- **Organizer**: `organizer@evento.app`
- **Admin**: `admin@evento.app`

### 4. Start Development Servers
Runs both the Express API (`http://localhost:5000`) and Vite React app (`http://localhost:5173`):
```bash
npm run dev
```

### 5. Build for Production & Run Tests
```bash
npm run build
npm test
```
