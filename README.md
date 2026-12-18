# GlamBook – Beauty Services, Bridal Booking & Saree Rental Mobile Application

GlamBook is a full-stack mobile platform connecting customers with certified beauty artists (Bridal Makeup, Simple Makeup, Saree Draping, Saree Pleating, Saree Ironing, Mehndi) and offering a curated luxury saree rental marketplace with date-based reservation conflict prevention, refundable security deposits, bridal packages, push notifications, and Sri Lankan PayHere / Bank Transfer / Cash payment workflows.

---

## Project Structure

```text
GlamBook/
  mobile/                  # React Native + Expo + TypeScript + Expo Router
    app/
      (auth)/              # Login & Registration
      (customer)/          # Customer Tabs, Services, Artists, Bookings, Sarees, Rentals, Packages
      (artist)/            # Artist Dashboard, Requests, Availability, Services, Portfolio, Earnings
      (admin)/             # Admin Dashboard, Customers, Artists, Services, Sarees, Rentals, Bookings, Payments, Reports
      payment/             # Checkout & PayHere/Bank/Cash Payment
      reviews/             # Submit Ratings & Reviews
      notifications.tsx    # Push & In-App Notification History
      settings.tsx         # Profile & Preferences
    components/            # Reusable UI primitives (Theme, Cards, Inputs, Badges)
    constants/             # GlamBook Colour Palette & Design Tokens
    contexts/              # AuthContext (JWT + AsyncStorage)
    hooks/                 # Expo Push Notification registration hook
    services/              # Axios API client
    types/                 # Shared TypeScript interfaces
  backend/                 # Node.js + Express + TypeScript + MongoDB Atlas
    src/
      config/              # Environment, MongoDB connection, Cloudinary upload
      controllers/         # Auth, Services, Artists, Bookings, Sarees, Rentals, Packages, Payments, Notifications, Reviews, Admin
      middleware/          # JWT auth, role authorization, Zod validation, Multer, Error handler
      models/              # 10 Mongoose collections (Users, Artists, Services, ServiceBookings, Sarees, SareeRentals, BridalPackages, Payments, Notifications, Reviews)
      routes/              # Modular REST API routes
      services/            # Availability engine, PayHere MD5 signing/IPN, Expo Push Notifications, Cron Reminders
      utils/               # JWT helpers, date/time overlap helpers, seed script
      validators/          # Zod schemas
    tests/                 # Integration tests (node:test + supertest + mongodb-memory-server)
    server.ts              # Backend entry point
    .env.example
  README.md
```

---

## Prerequisites

- **Node.js** 18+ (tested with Node 26.8.1)
- **MongoDB Atlas** cluster (or local MongoDB instance)
- **Expo Go** app on Android/iOS (or Android Studio / Xcode simulator)
- Optional for production media & payments:
  - **Cloudinary** account (falls back to local data URI in dev if unconfigured)
  - **PayHere** Sandbox or Merchant credentials

---

## 1. Backend Setup

1. Navigate to the backend directory and install dependencies:
   ```bash
   cd GlamBook/backend
   npm install
   ```

2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Update `MONGODB_URI`, `JWT_SECRET`, and (optionally) `CLOUDINARY_*` and `PAYHERE_*` in `.env`.

3. Seed initial services, bridal packages, saree inventory, and starter accounts:
   ```bash
   npm run seed
   ```
   Default seeded accounts (change passwords in production):
   - **Admin:** `admin@glambook.lk` / `Admin@123456` (or values from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
   - **Sample Artist:** `ananya.artist@glambook.lk` / `Artist@123`
   - **Sample Customer:** `kavya.customer@glambook.lk` / `Customer@123`

4. Start the backend API server in development mode:
   ```bash
   npm run dev
   ```
   Health check: `GET http://localhost:5000/api/health`

5. Run backend typecheck, production build, and integration tests:
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```

---

## 2. Mobile Frontend Setup (Expo)

1. Navigate to the mobile directory and install dependencies:
   ```bash
   cd GlamBook/mobile
   npm install
   ```

2. Configure the backend API URL by creating `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   - **Android Emulator:** `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`
   - **iOS Simulator / Web:** `EXPO_PUBLIC_API_URL=http://localhost:5000/api`
   - **Physical Phone (Expo Go on same Wi-Fi):** `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:5000/api`

3. Start Expo:
   ```bash
   npx expo start
   ```
   Press `a` for Android emulator, `i` for iOS simulator, `w` for web, or scan the QR code with Expo Go.

---

## 3. Android & iOS Production Deployment

1. Install EAS CLI and log in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Configure EAS build inside `GlamBook/mobile`:
   ```bash
   eas build:configure
   ```
3. Build Android (`.aab`/`.apk`) and iOS (`.ipa`):
   ```bash
   eas build --platform android
   eas build --platform ios
   ```
4. Deploy `GlamBook/backend` (`npm run build && npm start`) to Render, Railway, Fly.io, or AWS with your production `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, and `PAYHERE_NOTIFY_URL` (HTTPS).
