# ResumeCraft Pro — Architecture & Folder Structure

```text
ResumeCraft/
├── index.html                  # SaaS Homepage / Landing Page (links to builder.html)
├── builder.html                # Full Resume Builder Workspace (supports ?tpl=, ?dept=, ?tab=, ?modal=)
├── README.md                   # Quick start, demo credentials & feature list
├── .env.example                # Secret placeholders for Firebase & Razorpay
├── .gitignore                  # Ignores secrets, OS junk & temporary files
├── netlify.toml                # Netlify deployment config + security headers
├── vercel.json                 # Vercel deployment config + security headers
│
├── assets/                     # Static brand assets
│   └── favicon.svg
│
├── src/                        # Zero-build frontend source code
│   ├── styles/
│   │   ├── styles.css          # Light green UI theme, 8 A4 templates & print lock
│   │   └── landing.css         # Homepage hero, live mini-previews & FAQ styles
│   └── js/
│       ├── core/               # App constants, plans & pure helpers
│       │   ├── config.js
│       │   └── utils.js
│       ├── data/               # Static presets & realistic sample resumes
│       │   └── departments.js
│       ├── features/           # Domain engines
│       │   ├── parser.js       # Client-side PDF/DOCX/TXT & multi-page ATS parser
│       │   ├── templates.js    # 8 A4 templates, sectionOrder & 1-page/multi-page fit
│       │   ├── pdf-export.js   # Native vector selectable jsPDF + clickable links
│       │   └── spellcheck.js   # 378+ resume typos, email, spacing & repeat checks
│       ├── services/           # SaaS gating, security & admin
│       │   ├── auth.js         # Auth, ₹19/₹49/₹99/₹399 plans & 1-resume tokens
│       │   ├── security.js     # Watermark, anti-screenshot shield & copy/print lock
│       │   └── admin.js        # Admin KPIs, users, token issuer & security toggles
│       └── app.js              # Main UI state orchestrator & event wiring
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

## Script Load Order (`index.html`)
1. `src/js/core/config.js`
2. `src/js/core/utils.js`
3. `src/js/data/departments.js`
4. `src/js/features/parser.js`
5. `src/js/features/templates.js`
6. `src/js/features/pdf-export.js`
7. `src/js/features/spellcheck.js`
8. `src/js/services/auth.js`
9. `src/js/services/security.js`
10. `src/js/services/admin.js`
11. `src/js/app.js`

## Pricing & Token Policy
| Plan / Token | Price | Benefit |
| :--- | :---: | :--- |
| Single Resume Pass | ₹19 | 1 resume PDF credit |
| 1 Week Unlimited | ₹49 | 7 days unlimited PDFs |
| 1 Month Unlimited | ₹99 | 30 days unlimited PDFs |
| 1 Year Unlimited | ₹399 | 365 days unlimited PDFs |
| Access Token | Admin-issued | Strictly **1 resume PDF credit** (with expiry & use limit) |
