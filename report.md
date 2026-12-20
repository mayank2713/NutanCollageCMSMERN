# NutanCollegeCMS-MERN — Technology & Dependency Report

**Project Root:** `C:\NutanCollageCMS-MERN`  
**Generated:** 2026-12-20  

---

## 1. Core Runtime & Stack

| Component | Technology / Version |
|---|---|
| **Runtime** | Node.js `v26.13.1` |
| **Package Manager** | npm `11.20.0` |
| **Frontend Framework** | React `^19.3.1` + Vite `^8.3.6` |
| **Backend Framework** | Express.js `^5.3.0` (ES Modules) |
| **Database & ODM** | MongoDB + Mongoose `^9.12.3` |
| **Rich-Text Editor** | CKEditor 4 (`4.22.1` Standard, open-source) |

---

## 2. Frontend (`client/package.json`)

### Production Dependencies
| Package | Version | Purpose |
|---|---|---|
| `react` | `^19.3.1` | Core UI library |
| `react-dom` | `^19.3.1` | DOM rendering |
| `react-router-dom` | `^7.18.6` | Client-side routing |
| `@reduxjs/toolkit` | `^2.15.0` | State management |
| `react-redux` | `^9.3.1` | React bindings for Redux |
| `axios` | `^1.21.1` | HTTP client for API requests |
| `react-hook-form` | `^7.92.0` | Form state & validation |
| `@hookform/resolvers` | `^7.0.8` | Schema validation resolver for React Hook Form |
| `zod` | `^4.6.7` | Schema validation |
| `ckeditor4` | `4.22.1` | Rich-text editor |
| `@dnd-kit/core` | `^6.3.1` | Drag-and-drop core (menu tree) |
| `@dnd-kit/sortable` | `^10.0.0` | Sortable drag-and-drop lists/trees |
| `@dnd-kit/utilities` | `^3.2.2` | Drag-and-drop CSS/transform utilities |
| `lucide-react` | `^1.78.0` | Modern icon library |
| `font-awesome` | `^4.7.0` | Legacy/CMS menu icon support |

### Development Dependencies
| Package | Version | Purpose |
|---|---|---|
| `vite` | `^8.3.6` | Build tool & dev server |
| `@vitejs/plugin-react` | `^6.1.2` | Vite React plugin |
| `eslint` | `^10.14.0` | Linter |
| `@eslint/js` | `^10.0.1` | ESLint JS config |
| `eslint-plugin-react-hooks` | `^7.1.1` | React Hooks lint rules |
| `eslint-plugin-react-refresh` | `^0.5.7` | Fast Refresh lint rules |
| `globals` | `^17.13.0` | Global variables for ESLint |
| `@types/react` | `^19.3.0` | React TypeScript definitions |
| `@types/react-dom` | `^19.3.0` | React DOM TypeScript definitions |

---

## 3. Backend (`server/package.json`)

### Production Dependencies
| Package | Version | Purpose |
|---|---|---|
| `express` | `^5.3.0` | Web framework & REST API |
| `mongoose` | `^9.12.3` | MongoDB ODM |
| `express-session` | `^1.19.0` | Session management |
| `connect-mongo` | `^6.0.0` | MongoDB session store |
| `cookie-parser` | `^1.4.7` | Cookie parsing middleware |
| `cors` | `^2.8.6` | Cross-Origin Resource Sharing |
| `helmet` | `^8.3.0` | HTTP security headers |
| `express-rate-limit` | `^8.7.5` | Rate limiting middleware |
| `bcryptjs` | `^3.0.3` | Password hashing |
| `multer` | `^2.5.0` | Multipart file upload handling |
| `nodemailer` | `^10.6.8` | Gmail SMTP email delivery |
| `sanitize-html` | `^2.19.0` | HTML sanitization for CMS content |
| `svg-captcha` | `^1.4.0` | Server-side SVG CAPTCHA generation |
| `dotenv` | `^18.0.10` | Environment variable loading |

### Development Dependencies
| Package | Version | Purpose |
|---|---|---|
| `nodemon` | `^3.1.14` | Auto-restart dev server |

---

## 4. External Services & Integrations
- **Gmail SMTP (Nodemailer):** Password-reset email delivery (`STARTTLS` on port `587`).
- **MPSeva DLT SMS Gateway:** Password-reset SMS delivery (`https://msdgweb.mgov.gov.in/esms/sendsmsrequestDLT`).
