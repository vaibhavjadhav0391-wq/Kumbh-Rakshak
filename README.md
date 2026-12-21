# 🕉️ Kumbh Rakshak

**AI-Powered Pilgrim Navigation, Crowd Monitoring & Safety Platform**

Kumbh Rakshak is a full-stack web application built for **Ujjain / Simhastha Kumbh Mela pilgrims and administrators**. It combines live crowd heatmaps, arrival & ghat routing, AI multilingual assistance (**KumbhBot**), Lost & Found case management, Digital Pilgrim QR IDs, Spiritual schedules, and an Admin Control Portal with 2FA and PDF reporting.

---

## ✨ Key Features

- **🗺️ Interactive Smart Map (`/map`)**
  - Real-time crowd density heatmap & zone status synced with PostgreSQL and WebSockets
  - Arrival routes for **Railway Station (Ujjain Junction)**, **Bus Terminal**, and **Private Vehicle (Parking Zones)**
  - Dedicated temple & Shipra ghat routes (Male, Female, Senior Citizens, Family)
  - Emergency evacuation exit corridors & Safe Exit markers activated by admins
  - Live bathing ghat occupancy, nearby essential facilities, overcrowding reporting, and one-tap emergency contacts (`English` & `हिंदी`)
- **🤖 KumbhBot AI Assistant**
  - Powered by **Google Gemini** (`gemini-flash-latest` / `gemini-3-flash-preview`)
  - Context-aware replies using live crowd zones, active safety alerts, and upcoming spiritual events
  - Supports **12 Indian languages**, browser voice input, and text-to-speech playback
- **🔍 Lost & Found System (`/lost-found`)**
  - Report and search missing persons or lost items with real-time WebSocket updates
  - Server-side & UI ownership protection so only the original reporter or an administrator can mark a case as Found
- **🪪 Pilgrim Digital QR ID & Dashboard (`/dashboard`)**
  - Personal QR badge (`KMB-...`) containing emergency details + built-in camera QR scanner
- **🛕 Spiritual Events & Attractions (`/spiritual`, `/attractions`)**
  - Embedded temple & Shipra Ghat live streams, List & Calendar views, event reminders, and a curated Ujjain attractions guide with local photography
- **🛡️ Admin Control Portal (`/admin`)**
  - Email **2FA OTP** authentication via Brevo / SMTP
  - User verification, blocking, and **Send Welcome Mail** dispatch for new and existing pilgrims
  - Live crowd zone count & density editor, pilgrim overcrowding reports feed, and Evacuation Route activation/deactivation
  - Formatted **PDF** (`jsPDF` + `jspdf-autotable`) and **CSV** report exports

---

## 🛠️ Tech Stack

### Frontend
| Category | Technologies |
| --- | --- |
| **Core** | React 18, TypeScript, Vite |
| **Routing & State** | Wouter, TanStack React Query, React Context API |
| **UI & Styling** | Tailwind CSS, Radix UI primitives (shadcn/ui), Framer Motion, Lucide Icons |
| **Forms & Validation** | React Hook Form, Zod |
| **Maps & QR** | Leaflet, `qrcode`, `html5-qrcode` |
| **Reports** | `jspdf`, `jspdf-autotable` |

### Backend & Database
| Category | Technologies |
| --- | --- |
| **Server & Realtime** | Node.js, Express.js, WebSockets (`ws`) |
| **Authentication** | `express-session`, `connect-pg-simple`, `scrypt` password hashing, Admin 2FA OTP |
| **Database & ORM** | PostgreSQL (Neon Serverless), Drizzle ORM (`drizzle-kit`) + local JSON file fallback (`./data/kumbh-rakshak-db.json`) |
| **AI & Email** | Google Gemini REST API (`GEMINI_API_KEY`), Brevo HTTPS API (`BREVO_API_KEY`), Nodemailer SMTP |

---

## ⚙️ Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
DATABASE_URL=postgresql://...          # Neon / PostgreSQL connection string (optional locally)
SESSION_SECRET=your-long-random-secret
GEMINI_API_KEY=your-gemini-api-key     # Powers KumbhBot AI

# Transactional Email (Admin 2FA OTP & Pilgrim Welcome Emails)
BREVO_API_KEY=                         # Recommended on Render Free tier (HTTPS)
SMTP_USER=kumbhrakshak@gmail.com
SMTP_PASS=                             # Optional Gmail App Password for local SMTP
MAIL_FROM=Kumbh Rakshak <kumbhrakshak@gmail.com>
```

> **Note:** Never commit `.env` or real API keys to GitHub. Configure production secrets directly in your hosting dashboard (such as **Render -> Environment**).

---

## 🚀 Local Setup & Commands

### Prerequisites
- **Node.js** v20+
- **npm**
- (Optional) **PostgreSQL / Neon** connection string (runs with local JSON storage in `./data/` if omitted)

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Push database schema (when using PostgreSQL)
npm run db:push

# 3. Start development server (frontend + backend on http://localhost:5000)
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run Vite + Express development server on port `5000` |
| `npm run check` | Run TypeScript type checking (`tsc`) |
| `npm run build` | Build frontend (`vite build`) and bundle backend (`esbuild`) to `dist/` |
| `npm run start` | Start production server (`node dist/index.js`) |
| `npm run db:push` | Sync Drizzle schema to PostgreSQL |

---

## 🌐 Deployment (Render)

1. Push the repository to GitHub (`main` branch).
2. Create a **Web Service** on Render linked to the repository:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
3. Add environment variables in **Render -> Environment**: `DATABASE_URL`, `SESSION_SECRET`, `GEMINI_API_KEY`, `BREVO_API_KEY`, and `SMTP_USER`.

---

## 👥 Team Members

- **HOLKAR SNEHA CHANDRASHEKHAR**
- **CHAVAN MADHURI NILESH**
- **GEND DIYA SHARAD**
- **SONAWANE MOKSHADA JITENDRA**

---

© 2026 Kumbh Rakshak. A Digital India Initiative.
