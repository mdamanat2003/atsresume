# ResumeCraft Pro — All-Department Resume Builder SaaS

A production-ready, responsive, zero-build-step Resume Builder SaaS built with **HTML5, CSS3, Tailwind CSS, FontAwesome, and modular Vanilla JavaScript**.

## Folder Structure

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete architecture diagram.

```text
ResumeCraft/
├── index.html                  # SaaS Homepage / Landing Page (FlowCV-inspired)
├── builder.html                # Full Resume Builder Workspace
├── assets/favicon.svg          # Brand icon
├── src/
│   ├── styles/                 # styles.css (builder/templates), landing.css (homepage)
│   └── js/
│       ├── core/               # config.js, utils.js
│       ├── data/               # departments.js (8 presets + samples)
│       ├── features/           # parser.js, templates.js, pdf-export.js, spellcheck.js
│       ├── services/           # auth.js, security.js, admin.js
│       └── app.js              # Main UI controller
├── backend/                    # Ready-to-wire production verification templates
│   ├── firestore.rules
│   └── api/                    # create-order.js, verify-payment.js, razorpay-webhook.js
├── docs/ARCHITECTURE.md
├── .env.example / .gitignore
└── netlify.toml / vercel.json
```

## Key Features

- **Smart Multi-Page ATS Parser** (`src/js/features/parser.js`): `.PDF` (PDF.js), `.DOCX` (Mammoth.js), `.TXT` & pasted text; handles 2–3 page resumes, strips page headers/footers, detects custom ATS sections (`Publications`, `Awards`, `Patents`, etc.), parses categorized skills & inline metadata cleanly.
- **Categorized ATS Skills + FlowCV-Style Section Manager**: `Frontend / Backend / Databases / Core Concepts / Tools` with Add/Remove category controls, drag-and-drop reordering, heading rename, section swap/replace, and unlimited custom sections.
- **8 Print-Ready A4 Templates** (with live filled mini-previews in the gallery): 4 With Photo (language progress bars) & 4 ATS No-Photo (scannable badges).
- **Native Vector Selectable A4 PDF Export** (`src/js/features/pdf-export.js`): powered by `jsPDF` — **100% text-selectable**, ATS-scannable, and **clickable links** (`mailto:`, `tel:`, LinkedIn, GitHub, Portfolio, Project & Credential Verify URLs). Supports 1-Page Auto-Fit & Multi-Page (2–3+ pages).
- **Built-in Spell & Proofread Checker** (`src/js/features/spellcheck.js`): 378+ common resume typos, email domain typos, repeated words, double spaces, capitalization, plus native browser red-underline spellcheck.
- **Pricing, Access Tokens & Admin Dashboard** (`src/js/services/`):
  - Plans: **₹19** (1 Resume), **₹49** (1 Week Unlimited), **₹99** (1 Month Unlimited), **₹399** (1 Year Unlimited).
  - **Access Tokens**: Admin issues tokens with **Expiry Date** & **Use Limit** — every token strictly unlocks **1 single resume PDF**.
  - Multi-layer anti-screenshot watermark, blur shield, copy/print blocking, and real-time Admin global toggles.

## Quick Run (Local)

```powershell
python -m http.server 8000
# or: npx --yes serve -l 8000
```
Open **http://localhost:8000**.

## Demo Credentials & Sample Token

| Type | Credentials / Code | Access |
| :--- | :--- | :--- |
| **Admin** | `admin@resumecraft.pro` / `Admin@123` | Unlimited PDFs + Admin Dashboard + Token Issuer |
| **Pro User** | `kavya.menon@example.com` / `Demo@123` | Watermark-free PDFs |
| **Free User** | `neha.verma@example.com` / `Demo@123` | Protected preview + payment/token gate |
| **Demo Token** | `WELCOME-1PDF` | **1 Resume PDF Credit** (30-day expiry, 25 uses) |

## Deployment

Deploy directly to **Netlify**, **Vercel**, or **GitHub Pages** (configs included in `netlify.toml` and `vercel.json`). For live payments & server-verified expiry, copy `.env.example` secrets into your hosting dashboard and wire `backend/api/` + `backend/firestore.rules`.
