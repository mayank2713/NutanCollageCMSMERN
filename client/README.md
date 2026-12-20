# Nutan College CMS (MERN Stack)

A full-stack **Content Management System (CMS)** and **bilingual public college website** (Hindi & English) migrated from CodeIgniter to the MERN stack (**MongoDB, Express.js, React, Node.js**).

---

## Key Features

- **Role-Based Access Control (RBAC):** Primary-role and mapped-role privilege enforcement (`SuperAdmin`, `Administrator`, `Publisher`, `Editor`, `Department User`).
- **Admin CMS:**
  - Dynamic Dashboard with live statistics and role-filtered Quick Access.
  - Hierarchical Admin Menu & Front Menu management with drag-and-drop ordering.
  - Manage Pages with **CKEditor 4 (4.22.1 Standard)** rich-text editing and HTML sanitization.
  - Manage Modules (Notice Board, Events, What's New, Explore Departments, Circulars, Tenders, Gallery, RTI, etc.).
  - User Management, User & Role Mapping, Access List, ACL, and Manage Logs audit viewer.
  - Website Settings with dynamic header, footer, and Admin CMS logos.
- **Public College Website:**
  - Bilingual (English / Hindi) navigation, pages, modules, and detail views.
  - CAPTCHA-protected Public Feedback form.
- **Authentication & Recovery:**
  - Session-based authentication (`express-session` + `connect-mongo`) with SVG CAPTCHA.
  - Multi-channel Password Recovery: **Email (Gmail SMTP / Nodemailer)**, **Mobile (MPSeva DLT SMS)**, and **Username** (with masked contact selection).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 8, React Router 7, Redux Toolkit, Axios, React Hook Form, Zod, CKEditor 4.22.1, Lucide React |
| **Backend** | Node.js 26, Express 5, Mongoose 9, `express-session`, `connect-mongo`, Multer, `bcryptjs`, `helmet`, `sanitize-html`, `svg-captcha`, Nodemailer |
| **Database** | MongoDB |

---

## Project File Structure

```text
NutanCollageCMS-MERN/
├── client/                         # React + Vite frontend
│   ├── public/                     # Static assets & copied CKEditor4 files
│   ├── scripts/                    # Prebuild scripts (copy-ckeditor.js)
│   └── src/
│       ├── components/common/      # Shared UI (Sidebar, Topbar, RichTextEditor, DataTable)
│       ├── features/               # Feature modules (auth, dashboard, menu, page, user, public-website, etc.)
│       ├── layouts/                # AdminLayout & PublicLayout
│       ├── routes/                 # AppRoutes & ProtectedRoute
│       ├── services/               # Axios API clients
│       └── styles/                 # Modular CSS stylesheets
├── server/                         # Express + Mongoose backend
│   ├── scripts/                    # Migration & utility scripts
│   ├── uploads/                    # Uploaded media, logos, and attachments
│   └── src/
│       ├── config/                 # Database & environment configuration
│       ├── middlewares/            # auth, activePrivilege, superAdminOnly
│       ├── modules/                # Domain modules (auth, email, user, menu, page, frontMenu, manageModules, logs, etc.)
│       └── utils/                  # Shared utilities (counter, ip normalization)
├── TESTING_DOCUMENTATION/          # QA audit reports & architecture docs
└── report.md                       # Full technology & dependency inventory
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` (tested on `v26.13.1`)
- **MongoDB** running locally or remotely

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Configure MONGODB_URI, SESSION_SECRET, CLIENT_URL, and optional SMTP / MPSeva SMS variables
npm run dev
```

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev
```

---

## Scripts

| Directory | Command | Description |
|---|---|---|
| `client/` | `npm run dev` | Start Vite development server |
| `client/` | `npm run build` | Copy CKEditor assets and build for production |
| `client/` | `npm run lint` | Run ESLint |
| `server/` | `npm run dev` | Start backend with Nodemon |
| `server/` | `npm start` | Start backend in production mode |
| `server/` | `npm test` | Run backend unit & integration tests (`node --test`) |
