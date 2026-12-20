# ExpenseFlow — AI-Powered Personal Finance & Expense Management Platform

**Live Application:** https://expenseflow-4fhi.onrender.com/login  
**API Health Endpoint:** https://expenseflow-4fhi.onrender.com/api/health  
**Hosted On:** Render Web Service (Node.js) · **Database:** MongoDB Atlas · **AI Inference:** Groq API

> **Note:** ExpenseFlow is deployed on Render's Free Web Service tier — if the instance has spun down due to inactivity, the first request may take ~30–50 seconds to wake up.

ExpenseFlow is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application enhanced with **Groq GenAI** inference. It enables users to record income and expenses with exact integer-paise precision, monitor monthly category budgets, explore interactive financial charts, and ask natural-language questions or generate reports grounded strictly in verified backend data.

---

## Table of Contents

- [Project Overview & Objectives](#project-overview--objectives)
- [Core & AI Features](#core--ai-features)
- [Technology Stack](#technology-stack)
- [Complete System Architecture](#complete-system-architecture)
  - [1. High-Level System Architecture](#1-high-level-system-architecture)
  - [2. Backend Layered Architecture & Request Lifecycle](#2-backend-layered-architecture--request-lifecycle)
  - [3. Database Schema, Conventions & Indexing](#3-database-schema-conventions--indexing)
  - [4. Groq GenAI Integration Architecture](#4-groq-genai-integration-architecture)
  - [5. Frontend Architecture & State Flow](#5-frontend-architecture--state-flow)
  - [6. Monorepo Repository Structure](#6-monorepo-repository-structure)
- [Screenshots & Visual Walkthrough](#screenshots--visual-walkthrough)
- [Installation & Local Setup](#installation--local-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [AI Development Experience (Code0)](#ai-development-experience-code0)
- [Deployment Packaging (Render + MongoDB Atlas)](#deployment-packaging-render--mongodb-atlas)
- [Known Limitations](#known-limitations)

---

## Project Overview & Objectives

Managing personal finances across spreadsheets and notes makes it hard to track daily cash flow, identify high-spend categories, and keep monthly budgets on target. ExpenseFlow centralizes personal finance tracking in one secure platform:

1. **Secure Multi-User Isolation**: Bcrypt password hashing (`12` rounds), HTTP-only JWT cookies (`SameSite=Lax`), and user-scoped MongoDB queries on every endpoint.
2. **Exact Financial Arithmetic**: All amounts are stored in **integer paise** (`₹1.00 = 100 paise`) to prevent floating-point rounding drift.
3. **Consistent Calendar Reporting**: Dates use `YYYY-MM-DD` strings anchored to the `Asia/Kolkata` (`IST`) reporting calendar.
4. **Backend-Driven Analytics**: Dashboard totals, 6-month trends, category breakdowns, and budget utilization are computed via MongoDB aggregation pipelines.
5. **Responsible GenAI Integration**: Groq LLM calls run strictly on the backend using anonymized financial context, Zod-validated structured outputs, and human-in-the-loop confirmation before saving or changing any financial record.

---

## Core & AI Features

### Personal Finance Modules
- **Authentication & Profile**: Register, log in, log out, persistent HTTP-only cookie sessions, and display name updates.
- **Interactive Dashboard**: Lifetime net balance, selected-month income, selected-month expenses, net cash flow, 6-month cash flow bar chart, expense category donut chart, recent transactions, and budget utilization bars.
- **Transaction Management**: Full CRUD for income and expense records with type-validated categories, payment methods (`UPI`, `Cash`, `Card`, `Bank`), debounced search, multi-filter queries, allowlisted sorting, and pagination.
- **Monthly Budgets**: Per-category monthly spending caps with real-time spent/remaining calculations and status thresholds (`normal < 80%`, `high 80–100%`, `exceeded > 100%`).
- **Dark & Light Themes**: Persisted via `localStorage` with responsive desktop, tablet, and mobile layouts.

### Groq GenAI Modules
- **AI Financial Assistant** (`/app/ai/assistant`): Conversational Q&A over your selected month's spending, category totals, month-over-month deltas, and budgets.
- **AI Monthly Report** (`/app/ai/report`): On-demand executive summary, positive habits, attention areas, and actionable recommendations paired with verified charts.
- **AI Budget Advisor** (`/app/ai/budget-advisor`): Data-backed budget adjustments with a **Review & Apply in Budgets** workflow requiring explicit user confirmation.
- **AI Spending Insights** (`/app/ai/insights`): Backend anomaly detection (budget overages, category surges, high transaction frequency, negative cash flow) explained in plain language by Groq.
- **Natural Language Transaction Parser** (embedded in **Transactions**): Extracts structured transaction drafts from natural text (e.g., *"I spent 450 rupees on dinner through UPI yesterday"*) and opens the transaction modal for review before saving.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query v5, Axios, Recharts, Lucide Icons |
| **Backend** | Node.js (20+), Express.js, Mongoose ODM, Zod, Helmet, Express Rate Limit, Cookie Parser, bcrypt, JSON Web Tokens |
| **AI Inference** | Groq API (`groq-sdk`) with JSON mode & Zod schema validation |
| **Database** | MongoDB Atlas (with automatic `mongodb-memory-server` fallback in local dev if `MONGODB_URI` is unset) |
| **Testing** | Vitest, Supertest, MongoDB Memory Server |
| **Deployment** | Render Web Service (`render.yaml` Blueprint) serving Express API + Vite static bundle |

---

## Complete System Architecture

### 1. High-Level System Architecture

```text
                        ┌───────────────────────────────┐
                        │         Web Browser           │
                        │  React 18 + Tailwind + Vite   │
                        │  Recharts + TanStack Query    │
                        └───────────────┬───────────────┘
                                        │
                        Axios (withCredentials: true, /api/*)
                     Dev: Vite Proxy  │  Prod: Same-Origin
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         Express.js Server (Node.js)                          │
│                                                                              │
│  Helmet Headers ─▶ JSON Limit (100KB) ─▶ Cookie Parser ─▶ CSRF Origin Check  │
│                                                                              │
│  ┌─────────────────────┐  ┌──────────────────────┐  ┌─────────────────────┐  │
│  │ Auth & Users        │  │ Finance Core         │  │ Groq GenAI Layer    │  │
│  │ /api/auth/*         │  │ /api/transactions/*  │  │ /api/ai/*           │  │
│  │ /api/users/*        │  │ /api/budgets/*       │  │ (Per-user RateLimit)│  │
│  │ (Rate Limited)      │  │ /api/dashboard/*     │  │ Anonymized Context  │  │
│  └─────────┬───────────┘  └──────────┬───────────┘  └──────────┬──────────┘  │
│            │                         │                         │             │
│            └─────────────────────────┴─────────────────────────┘             │
│                                      │                                       │
│                   Prod Static SPA Serving (client/dist)                      │
└──────────────────────────┬───────────────────────────────┬───────────────────┘
                           │                               │
                Mongoose ODM + Aggregations         groq-sdk (HTTPS)
                           ▼                               ▼
               ┌───────────────────────┐       ┌───────────────────────┐
               │     MongoDB Atlas     │       │       Groq API        │
               │ users / transactions  │       │   Structured JSON &   │
               │       budgets         │       │   Chat Completions    │
               └───────────────────────┘       └───────────────────────┘
```

### 2. Backend Layered Architecture & Request Lifecycle

Every API endpoint follows a strict layered separation of concerns inside `server/src/`:

| Layer | Directory | Responsibility |
|---|---|---|
| **Routes** | `src/routes/` | Endpoint registration, auth guards, rate limiters, and Zod middleware binding |
| **Middleware** | `src/middleware/` | `authenticate` (JWT cookie verification), `validate` (Zod), `csrfOrigin`, `rateLimiters`, `notFound`, `errorHandler` |
| **Validators** | `src/validators/` | Strict request body/query schemas and structured AI response schemas |
| **Controllers** | `src/controllers/` | Extracts validated inputs & `req.userId`, invokes services, formats `{ success: true, data }` responses |
| **Services** | `src/services/` | Business logic, paise conversions, user-scoped MongoDB queries, aggregation pipelines, and AI orchestration |
| **Models** | `src/models/` | Mongoose schemas, type/category validation hooks, `toJSON` sanitization, and compound indexes |
| **Utils & Config** | `src/utils/`, `src/config/` | `env.js`, `database.js`, `groq.js`, `financialContext.js`, `money.js`, `date.js`, `token.js`, `AppError.js` |

**Standard Transaction Request Flow:**
1. Browser sends `POST /api/transactions` with HTTP-only JWT cookie.
2. `csrfOrigin` validates same-origin headers in production; `authenticate` verifies JWT signature and attaches `req.userId`.
3. `validate(createTransactionSchema)` parses decimal rupees into integer paise (`parseRupeesToPaise`), validates calendar date (`YYYY-MM-DD`), and checks type-to-category compatibility.
4. `transaction.service.js` persists the document scoped to `req.userId`.
5. `errorHandler` normalizes any `AppError`, `ZodError`, Mongoose `ValidationError`/`CastError`, or `E11000` duplicate-key error into `{ success: false, error: { code, message } }`.

### 3. Database Schema, Conventions & Indexing

```text
  ┌──────────────────────────┐
  │          users           │
  ├──────────────────────────┤
  │ _id (ObjectId)           │
  │ name, email (unique)     │
  │ passwordHash (select: 0) │
  │ currency ('INR')         │
  └────────────┬─────────────┘
               │ 1 : N (userId)
      ┌────────┴──────────────────────┐
      ▼                               ▼
┌───────────────────────────┐   ┌───────────────────────────┐
│       transactions        │   │          budgets          │
├───────────────────────────┤   ├───────────────────────────┤
│ userId (ObjectId ref)     │   │ userId (ObjectId ref)     │
│ type ('income'|'expense') │   │ category (expense enum)   │
│ amountPaise (integer > 0) │   │ amountPaise (integer > 0) │
│ category, paymentMethod   │   │ month (1..12), year       │
│ description, notes        │   └───────────────────────────┘
│ date ('YYYY-MM-DD')       │
└───────────────────────────┘
```

**Defined MongoDB Indexes:**
- `users`: `{ email: 1 }` (`unique: true`)
- `transactions`: `{ userId: 1, date: -1, createdAt: -1 }`, `{ userId: 1, category: 1, date: -1 }`, `{ userId: 1, type: 1, date: -1 }`
- `budgets`: `{ userId: 1, year: 1, month: 1, category: 1 }` (`unique: true` prevents duplicate category budgets per month)

### 4. Groq GenAI Integration Architecture

1. **Zero Client Exposure**: `GROQ_API_KEY` stays exclusively on the backend (`server/src/config/groq.js`).
2. **Backend-First Calculations**: `server/src/utils/financialContext.js` runs MongoDB aggregations first, converts integer paise into INR rupees, and removes all PII (`name`, `email`, `_id`, `userId`) before building the LLM prompt.
3. **Deterministic Anomaly Detection**: `detectSpendingAnomalies()` identifies exceeded/near-limit budgets, month-over-month category spikes, high-frequency spending, and negative net cash flow on the server; Groq explains the verified facts.
4. **Zod Guardrails**: Structured AI responses (`monthlyReportResponseSchema`, `budgetAdvisorResponseSchema`, `parsedTransactionResponseSchema`, `spendingInsightsResponseSchema`) are validated with Zod; malformed or out-of-enum responses return HTTP `502 AI_INVALID_RESPONSE`.
5. **No Auto-Mutations**: Parsed transactions and budget suggestions always return drafts requiring explicit user confirmation via existing CRUD endpoints.

### 5. Frontend Architecture & State Flow

- **Providers (`client/src/app/providers/`)**: `ThemeProvider` (dark/light persisted in `localStorage`), `QueryProvider` (TanStack Query cache + invalidation across `['dashboard']`, `['transactions']`, `['budgets']`), `ToastProvider`, and `AuthProvider` (`/api/auth/me` session hydration).
- **Routing (`client/src/app/router.jsx`)**:
  - Public-only: `/login`, `/register`
  - Protected (`/app` inside `AppLayout` with responsive `Sidebar` + `Header`):
    - `/app/dashboard`, `/app/transactions`, `/app/budgets`
    - `/app/ai/assistant`, `/app/ai/report`, `/app/ai/budget-advisor`, `/app/ai/insights`
    - `/app/settings`
- **API Proxy & Production Serving**: In development, Vite proxies `/api/*` to `http://localhost:5000`. In production (`NODE_ENV=production`), Express serves the compiled `client/dist` bundle and falls back non-API `GET` routes to `client/dist/index.html`.

### 6. Monorepo Repository Structure

```text
expenseflow/
├── client/
│   ├── src/
│   │   ├── app/              # App.jsx, router.jsx, providers/
│   │   ├── components/       # ui/, layout/, charts/ (ExpenseChart, TrendChart)
│   │   ├── features/         # auth/, dashboard/, transactions/, budgets/, ai/, settings/
│   │   ├── hooks/            # useDebounce
│   │   ├── lib/              # apiClient.js, formatters.js, metaApi.js
│   │   └── styles/           # index.css (Tailwind v4 + dark variant)
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/           # env.js, database.js, groq.js
│   │   ├── controllers/      # auth, user, transaction, budget, dashboard, ai
│   │   ├── middleware/       # authenticate, validate, csrfOrigin, rateLimiters, errorHandler, notFound
│   │   ├── models/           # User, Transaction, Budget
│   │   ├── routes/           # auth, user, transaction, budget, dashboard, meta, ai
│   │   ├── services/         # core services + services/ai/*
│   │   ├── utils/            # AppError, asyncHandler, constants, date, money, token, financialContext
│   │   ├── validators/       # auth, user, transaction, budget, ai
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                # setup.js, helpers.js, auth, transaction, budget, dashboard, ai
│   ├── vitest.config.js
│   └── package.json
├── docs/
│   ├── screenshots/          # Place UI screenshots here
│   ├── API.md                # Complete REST API contract reference
│   └── CODE0-LOG.md          # Code0 AI development activity log
├── .env.example
├── .gitignore
├── package.json              # Root npm workspaces scripts
├── package-lock.json
├── render.yaml               # Render deployment blueprint
└── README.md
```

---

## Screenshots & Visual Walkthrough

### 1. Financial Dashboard (Light / Dark Theme)
![ExpenseFlow Dashboard](docs/screenshots/01-dashboard.png)

### 2. Transactions Ledger & AI Natural-Language Parser
![Transactions and AI Parser](docs/screenshots/02-transactions.png)


### 3. Monthly Budgets & AI Budget Advisor
![Monthly Budgets](docs/screenshots/03-budgets.png)


### 4. AI Financial Assistant & Monthly Report
![AI Financial Assistant](docs/screenshots/04-ai-assistant.png)


### 5. Spending Insights
![Spending Insights](docs/screenshots/05-insight.png)

---

## Installation & Local Setup

### Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **MongoDB Atlas** cluster (or local MongoDB URI)
- **Groq API Key** from [console.groq.com](https://console.groq.com/)

### Setup Steps

1. **Install monorepo dependencies** from the repository root:
   ```bash
   npm install
   ```

2. **Create environment file** from `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. **Configure `.env`**:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/expenseflow
   JWT_SECRET=<your-long-random-secret-at-least-32-chars>
   JWT_EXPIRES_IN=1d
   GROQ_API_KEY=<your-groq-api-key>
   GROQ_MODEL=openai/gpt-oss-120b
   ```
   - Never commit `.env` to version control.
   - In local development (`NODE_ENV=development`), if `MONGODB_URI` is left unset, [server/src/server.js](server/src/server.js) starts an ephemeral `mongodb-memory-server` instance so you can preview immediately.

---

## Running the Application

| Command | Description |
|---|---|
| `npm run dev` | Starts Express API (`:5000`) and Vite React dev server (`:5173`) concurrently |
| `npm run build` | Builds the React production assets into `client/dist/` |
| `npm start` | Starts the Express production server (serves `/api/*` + `client/dist/`) |
| `npm test` | Runs the Vitest + Supertest backend integration test suite |

---

## API Documentation

Complete request/response contracts, query parameters, and error codes are documented in [docs/API.md](docs/API.md).

Health check endpoint: `GET /api/health`

---

## Testing

Run the automated backend integration test suite:

```bash
npm test
```

| Test Suite | Coverage |
|---|---|
| [server/tests/auth.test.js](server/tests/auth.test.js) | Registration, duplicate emails (`409`), Zod validation (`400`), login (`200`/`401`), protected routes (`401`), logout, profile updates |
| [server/tests/transaction.test.js](server/tests/transaction.test.js) | Integer-paise conversion, calendar/category validation, search/filter/sort/pagination, CRUD, cross-user isolation (`404`) |
| [server/tests/budget.test.js](server/tests/budget.test.js) | Budget CRUD, duplicate prevention (`409`), expense-only utilization math, cross-user isolation (`404`) |
| [server/tests/dashboard.test.js](server/tests/dashboard.test.js) | Lifetime vs. monthly aggregations, breakdowns, 6-month trend, empty months, user isolation |
| [server/tests/ai.test.js](server/tests/ai.test.js) | Groq chat, monthly report, budget advisor, NL transaction parser, spending insights, Zod output rejection (`502`), PII exclusion, rate limiting (`429`), and provider outage handling (`503`) with mocked `groq-sdk` |

---

## AI Development Experience (Code0)

All Code0 (`frigga.code0`) development activities, prompts, implementation notes, and independent verification records are documented in [docs/CODE0-LOG.md](docs/CODE0-LOG.md).

---

## Deployment Packaging (Render + MongoDB Atlas)

ExpenseFlow is deployed as a single **Render Web Service** where Express serves both `/api/*` and the compiled `client/dist` SPA from the same origin.

### Live Render Service Overview

| Detail | Configuration |
|---|---|
| **Live URL** | https://expenseflow-4fhi.onrender.com/login |
| **Health Check** | https://expenseflow-4fhi.onrender.com/api/health |
| **Platform & Plan** | Render Web Service (`render.yaml` Blueprint, Node.js runtime, Free tier) |
| **Database** | MongoDB Atlas (`Cluster0`, TLS encrypted) |
| **Production Architecture** | Express (`server/src/app.js`) serves `/api/*` and static `client/dist/` assets with `trust proxy: 1`, Render HTTPS termination, Helmet CSP headers, and `Secure` HTTP-only JWT cookies |
| **Cold Start Behavior** | Free-tier Render instances sleep after inactivity and wake automatically on the next incoming request |

### Option A: Deploy with Render Blueprint (`render.yaml`)

1. Push the repository to GitHub (`.gitignore` excludes `.env`, `node_modules`, and `client/dist`).
2. In the Render dashboard, select **New + → Blueprint** and connect your repository — Render reads [render.yaml](render.yaml) automatically.
3. Fill in the secret environment variables prompted by Render:
   - `MONGODB_URI` (your MongoDB Atlas connection string)
   - `JWT_SECRET` (auto-generated or custom 32+ char secret)
   - `GROQ_API_KEY` (your Groq API key)

### Option B: Manual Render Web Service Configuration

| Setting | Value |
|---|---|
| **Environment / Runtime** | `Node` (`>= 20.0.0`) |
| **Build Command** | `npm ci --include=dev && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

> **Note:** `--include=dev` in the build command ensures Vite and Tailwind CSS devDependencies are installed to compile `client/dist` even when `NODE_ENV=production` is set.

### Required Production Environment Variables

- `NODE_ENV=production`
- `MONGODB_URI=<mongodb-atlas-uri>`
- `JWT_SECRET=<random-secret-min-32-chars>`
- `JWT_EXPIRES_IN=1d`
- `GROQ_API_KEY=<groq-api-key>`
- `GROQ_MODEL=openai/gpt-oss-120b`

---

## Known Limitations

- Predefined income and expense categories only (no custom category creation in V1)
- Single currency (`INR`) with `Asia/Kolkata` calendar reporting
- No bank synchronization, recurring transactions, shared accounts, or PDF/Excel exports
