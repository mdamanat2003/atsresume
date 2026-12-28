# ResumeCraft Pro — Architecture & Folder Structure

```text
ResumeCraft/
├── index.html                  # SaaS Homepage / Landing Page
├── builder.html                # Full Resume Builder Workspace (?tpl=, ?dept=, ?tab=, ?modal=)
├── 404.html                    # Custom Not Found Page (kept at root for hosting platforms)
├── sw.js                       # PWA Service Worker (root scope)
├── site.webmanifest            # PWA Manifest
├── robots.txt                  # Crawler directives
├── sitemap.xml                 # SEO sitemap (index, builder, pages/*)
├── README.md                   # Quick start & feature overview
├── .env.example                # Secret placeholders for Firebase & Razorpay
├── .gitignore                  # Ignores secrets, OS junk & temporary files
├── netlify.toml                # Netlify config + security headers
├── vercel.json                 # Vercel config + security headers
│
├── pages/                      # Secondary static legal & policy pages
│   ├── privacy.html            # Privacy Policy
│   ├── terms.html              # Terms of Service
│   └── refund.html             # Refund & Cancellation Policy
│
├── assets/                     # Categorized static assets
│   ├── icons/                  # Brand & PWA icons (favicon.svg, icon-192.png, icon-512.png)
│   ├── images/                 # Social preview banners (og-banner.png, og-banner.svg)
│   └── payments/               # Static payment QR (upi-qr.jpg)
│
├── src/                        # Zero-build frontend source code
│   ├── styles/
│   │   ├── styles.css          # Light green UI theme, 8 A4 templates, print lock & mobile rules
│   │   └── landing.css         # Homepage hero, live mini-previews & FAQ styles
│   └── js/
│       ├── core/               # App constants, plans, privacy flags & pure helpers
│       │   ├── config.js
│       │   └── utils.js
│       ├── data/               # Static presets & realistic sample resumes
│       │   └── departments.js
│       ├── features/           # Domain engines
│       │   ├── parser.js       # Client-side PDF/DOCX/TXT & multi-page ATS parser
│       │   ├── templates.js    # 8 A4 templates, sectionOrder & 1-page/multi-page fit
│       │   ├── pdf-export.js   # Native vector selectable jsPDF + clickable links
│       │   └── spellcheck.js   # 378+ resume typos, email, spacing & repeat checks
│       ├── services/           # SaaS gating, security, admin & PWA
│       │   ├── auth.js         # Auth, plans, QR payment queue, tokens & help tickets
│       │   ├── security.js     # Watermark, anti-screenshot shield & copy/print lock
│       │   ├── admin.js        # Admin KPIs, pending payments, support tickets & toggles
│       │   └── pwa.js          # Service worker registration & install banner
│       ├── pages/              # Page-specific controllers
│       │   └── landing.js      # Homepage mockup, gallery filter, pricing & mobile drawer
│       └── app.js              # Builder workspace UI orchestrator
│
├── backend/                    # Optional production server-side templates
│   ├── firestore.rules         # Locks credits/plan/role/tokens from client tampering
│   └── api/
│       ├── create-order.js     # Creates Razorpay order (server-side price lock)
│       ├── verify-payment.js   # Verifies checkout HMAC-SHA256 signature
│       └── razorpay-webhook.js # Idempotent payment.captured webhook handler
│
└── docs/
    └── ARCHITECTURE.md         # This guide
```

## Script Load Order
- **`index.html`**: `core/config.js` → `core/utils.js` → `data/departments.js` → `features/templates.js` → `pages/landing.js` → `services/pwa.js`
- **`builder.html`**: `core/config.js` → `core/utils.js` → `data/departments.js` → `features/parser.js` → `features/templates.js` → `features/pdf-export.js` → `features/spellcheck.js` → `services/auth.js` → `services/security.js` → `services/admin.js` → `services/pwa.js` → `app.js`

## Pricing & Token Policy
| Plan / Token | Price | Benefit |
| :--- | :---: | :--- |
| Single Resume Pass | ₹19 | 1 resume PDF credit |
| 1 Week Unlimited | ₹49 | 7 days unlimited PDFs |
| 1 Month Unlimited | ₹99 | 30 days unlimited PDFs |
| 1 Year Unlimited | ₹399 | 365 days unlimited PDFs |
| Access Token | Admin-issued | Strictly **1 resume PDF credit** (with expiry & use limit) |
