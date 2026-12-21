# BookStore - PERN Stack E-Commerce Platform

A production-grade e-commerce platform for books built with the PERN stack (PostgreSQL, Express, React, Node.js) featuring an internal Wallet System, custom JWT authentication, and shadcn/ui components.

## 🏗️ Architecture

### Tech Stack
- **Backend**: Node.js, Express.js, Prisma ORM, PostgreSQL
- **Frontend**: React 18, TypeScript, Tailwind CSS, shadcn/ui
- **Auth**: Custom JWT (Access/Refresh tokens) in HTTP-only cookies
- **Security**: bcrypt, Helmet, CORS, express-rate-limit, Zod validation

## 📁 Project Structure

```
bookstore-pern/
├── backend/
│   ├── src/
│   │   ├── config/         # Database & env config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic (Wallet, Orders, Redeem)
│   │   ├── utils/          # JWT helpers, redeem code generator
│   │   └── index.ts        # Express app entry
│   ├── prisma/
│   │   ├── schema.prisma   # Database schema
│   │   └── seed.ts         # Seed data
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ui/           # shadcn/ui components
    │   │   ├── admin/        # Admin components
    │   │   ├── customer/     # Customer components
    │   │   └── auth/         # Auth components
    │   ├── pages/
    │   │   ├── admin/        # Admin pages
    │   │   ├── customer/     # Customer pages
    │   │   └── auth/         # Auth pages
    │   ├── context/          # React contexts
    │   ├── hooks/            # Custom hooks
    │   ├── lib/              # Utilities & API client
    │   ├── types/            # TypeScript types
    │   ├── App.tsx           # Router & routes
    │   └── main.tsx          # Entry point
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── tsconfig.json
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (running locally)

### 1. Configure Environment

Create `.env` in the repo root (or `backend/.env`) from `.env.example`:

```bash
cp .env.example .env
```

Set your local PostgreSQL connection string and JWT secrets:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/booki?schema=public
JWT_ACCESS_SECRET=replace-with-long-random-secret
JWT_REFRESH_SECRET=replace-with-another-long-random-secret
FRONTEND_URL=http://localhost:5173
PORT=3000
```

### 2. Install Dependencies, Push Schema & Seed PostgreSQL

```bash
# Install workspace dependencies
npm install

# Generate Prisma Client
npm run db:generate

# Create tables in your local PostgreSQL database
npm run db:push
# (or create a named migration with: npm run db:migrate -- --name init)

# Seed Admin, Employee, Customer, sample books, and default settings
npm run db:seed
```

### 3. Run the App

```bash
# Build frontend & backend and start the server on http://localhost:3000
npm run build
npm start
```

Or run frontend and backend in watch mode separately:

```bash
# Terminal 1 (Backend API)
npm run dev --workspace=bookstore-backend

# Terminal 2 (Frontend Vite dev server)
npm run dev --workspace=bookstore-frontend
```

### Default Seeded Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@booki.com | admin123 |
| Employee | employee@booki.com | emp123 |
| Customer | customer@booki.com | cust123 |

## 🔐 Authentication Flow

1. User logs in with email/password
2. Backend validates credentials and issues:
   - **Access Token** (15 min expiry) - stored in HTTP-only cookie
   - **Refresh Token** (7 day expiry) - stored in HTTP-only cookie
3. Frontend receives user object with `role` field
4. `ProtectedRoute` component handles role-based redirection:
   - `ADMIN` → `/admin/dashboard`
   - `CUSTOMER` → `/shop`
5. Axios interceptor auto-refreshes expired access tokens

## 💰 Wallet System

### Features
- **Internal Balance**: Every user has a wallet with balance in cents (integer storage)
- **Atomic Transactions**: All purchases use Prisma `$transaction` for ACID compliance
- **Redeem Codes**: Batch-generated codes (format: `BK-XXXX-XXXX-XXXX`) with ambiguous character exclusion
- **Admin Recharge**: Manual credit/debit by User ID or Email
- **Transaction Ledger**: Full audit trail of all Credits (Top-up, Refund, Redeem, Admin) and Debits (Purchase)

### Redeem Code Format
- Pattern: `BK-XXXX-XXXX-XXXX`
- Excludes ambiguous characters: `0`, `O`, `1`, `I`, `L`
- One-time use only
- Optional expiration date

## 🛡️ Security Measures

- **Password Hashing**: bcrypt with 12 rounds
- **Input Validation**: Zod schemas for all API inputs
- **CORS**: Configured for frontend origin only
- **Helmet**: Security headers
- **Rate Limiting**: 10 attempts per 15 minutes on redeem endpoint
- **HTTP-only Cookies**: JWT tokens not accessible via JavaScript
- **SQL Injection Protection**: Prisma ORM parameterized queries

## 📊 Database Schema

### Models
- **User** (id, email, password, name, role)
- **Wallet** (id, balance, userId) - one-to-one with User
- **TransactionHistory** (id, type, reason, amount, balanceAfter, walletId, orderId, redeemCodeId)
- **Book** (id, title, author, isbn, price, stock, description, coverImage)
- **CartItem** (id, quantity, userId, bookId)
- **Order** (id, total, status, userId)
- **OrderItem** (id, quantity, unitPrice, orderId, bookId)
- **RedeemCode** (id, code, amount, isUsed, usedById, usedAt, expiresAt)

## 🔧 API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Books
- `GET /api/books` - List all books
- `GET /api/books/:id` - Get book details
- `POST /api/books` - Create book (Admin)
- `PUT /api/books/:id` - Update book (Admin)
- `DELETE /api/books/:id` - Delete book (Admin)

### Cart
- `GET /api/cart` - Get cart items
- `POST /api/cart` - Add to cart
- `PUT /api/cart/:id` - Update quantity
- `DELETE /api/cart/:id` - Remove item
- `DELETE /api/cart` - Clear cart

### Orders
- `POST /api/orders` - Place order
- `GET /api/orders/my` - Get my orders
- `GET /api/orders` - Get all orders (Admin)
- `POST /api/orders/:id/refund` - Refund order (Admin)

### Wallet
- `GET /api/wallet/me` - Get my wallet
- `GET /api/wallet/all` - Get all wallets (Admin)
- `POST /api/wallet/admin-recharge` - Recharge user (Admin)

### Redeem
- `POST /api/redeem/redeem` - Redeem code (Rate limited)
- `GET /api/redeem/codes` - List all codes (Admin)
- `POST /api/redeem/codes` - Generate codes (Admin)

## 📜 License

MIT
