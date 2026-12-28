# ResumeCraft Pro — All-Department Resume Builder SaaS

A production-ready, responsive, zero-build-step Resume Builder SaaS built with **HTML5, CSS3, Tailwind CSS, FontAwesome, and modular Vanilla JavaScript**.

## Folder Structure

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete architecture diagram and module load order.

```text
ResumeCraft/
├── index.html                  # SaaS Homepage / Landing Page
├── builder.html                # Full Resume Builder Workspace
├── 404.html                    # Custom Page Not Found (root scope for hosts)
├── sw.js                       # PWA Service Worker
├── site.webmanifest            # PWA Manifest
├── robots.txt / sitemap.xml    # SEO Discovery
├── netlify.toml / vercel.json  # Hosting configs + security headers
├── .env.example / .gitignore
│
├── pages/                      # Legal & Policy Pages
│   ├── privacy.html
│   ├── terms.html
│   └── refund.html
│
├── assets/                     # Organized Static Assets
│   ├── icons/                  # favicon.svg, icon-192.png, icon-512.png
│   ├── images/                 # og-banner.png (1200x630), og-banner.svg
│   └── payments/               # upi-qr.jpg (QR-Only Privacy Mode)
│
├── src/
│   ├── styles/                 # styles.css (builder/templates), landing.css (homepage)
│   └── js/
│       ├── core/               # config.js, utils.js
│       ├── data/               # departments.js (8 presets + samples)
│       ├── features/           # parser.js, templates.js, pdf-export.js, spellcheck.js
│       ├── services/           # auth.js, security.js, admin.js, pwa.js
│       ├── pages/              # landing.js (homepage controller)
│       └── app.js              # Builder workspace controller
│
├── backend/                    # Production verification templates
│   ├── firestore.rules
│   └── api/                    # create-order.js, verify-payment.js, razorpay-webhook.js
│
└── docs/ARCHITECTURE.md
```

## Key Features

- **Smart Multi-Page ATS Parser** (`src/js/features/parser.js`): `.PDF` (PDF.js), `.DOCX` (Mammoth.js), `.TXT` & pasted text; handles 2–3 page resumes, strips page headers/footers, detects custom ATS sections, parses categorized skills & inline metadata cleanly.
- **Categorized ATS Skills + FlowCV-Style Section Manager**: `Frontend / Backend / Databases / Core Concepts / Tools` with Add/Remove category controls, drag-and-drop reordering, heading rename, section swap/replace, and unlimited custom sections.
- **8 Print-Ready A4 Templates** (with live filled mini-previews): 4 With Photo (language progress bars) & 4 ATS No-Photo (scannable badges).
- **Native Vector Selectable A4 PDF Export** (`src/js/features/pdf-export.js`): powered by `jsPDF` — **100% text-selectable**, ATS-scannable, and **clickable links**. Supports 1-Page Auto-Fit & Multi-Page (2–3+ pages).
- **Built-in Spell & Proofread Checker** (`src/js/features/spellcheck.js`): 378+ common resume typos, email domain typos, repeated words, double spaces, capitalization.
- **Pricing, QR-Only Checkout, Access Tokens & Help Support** (`src/js/services/`):
  - Plans: **₹19** (1 Resume), **₹49** (1 Week Unlimited), **₹99** (1 Month Unlimited), **₹399** (1 Year Unlimited).
  - **QR-Only Privacy Mode**: Displays `assets/payments/upi-qr.jpg` while hiding public UPI ID, WhatsApp number, and support email.
  - **In-App Help & Support** (`builder.html?modal=help`): Users submit tickets directly to the Admin Dashboard Support Queue.
  - **Access Tokens**: Admin issues tokens with **Expiry Date** & **Use Limit** (1 single resume PDF per redemption).
  - Multi-layer anti-screenshot watermark, blur shield, copy/print blocking, and PWA mobile/desktop install banner.

## Quick Run (Local)

```powershell
python -m http.server 8000
# or: npx --yes serve -l 8000
```
Open **http://localhost:8000**.

## Deployment

Deploy directly to **Netlify**, **Vercel**, or **GitHub Pages** (configs included in `netlify.toml` and `vercel.json`). For live cross-device auth, payments, support tickets, and server-verified expiry, wire `backend/api/` + `backend/firestore.rules` with `.env.example` secrets.
