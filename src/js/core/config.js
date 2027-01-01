/**
 * AwsmResume — Configuration & Production Integration Stubs
 * ------------------------------------------------------------------
 * Works 100% client-side out of the box using localStorage.
 * To enable cloud sync & live payments in production:
 *   1. Populate FIREBASE_CONFIG with your Firebase Web App credentials.
 *   2. Populate RAZORPAY_KEY_ID with your Razorpay Live/Test key.
 *   3. Point PAYMENT_VERIFY_ENDPOINT to your backend webhook/verifier.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  global.RC.CONFIG = {
    APP_NAME: 'AwsmResume',
    VERSION: '1.0.0',

    // Firebase Auth + Cloud Firestore (Spark Free Plan — awsmresume-693fc)
    // Note: These are public client SDK identifiers; security is enforced by backend/firestore.rules.
    FIREBASE_CONFIG: {
      apiKey: 'AIzaSyArylS_u62F3d2-p99dJoERQxvLZQRXaL8',
      authDomain: 'awsmresume-693fc.firebaseapp.com',
      projectId: 'awsmresume-693fc',
      storageBucket: 'awsmresume-693fc.firebasestorage.app',
      messagingSenderId: '213193833731',
      appId: '1:213193833731:web:443bc37fbcf17b87453d36',
      measurementId: 'G-K3GB2S1SFS'
    },

    // Add your Admin Google/Email address(es) here, OR set role: "admin" in Firestore users/{uid}
    ADMIN_EMAILS: [],

    // Optional Razorpay / Cashfree checkout key (leave empty for UPI QR mode)
    RAZORPAY_KEY_ID: '',
    PAYMENT_VERIFY_ENDPOINT: '/api/verify-payment',

    // Privacy-first payment & support defaults (hides phone/UPI ID/email from public UI)
    DEFAULT_UPI_QR_IMAGE: 'assets/payments/upi-qr.jpg',
    QR_ONLY_MODE: true,
    HIDE_SUPPORT_EMAIL: true,
    CUSTOM_RESUME_TELEGRAM_URL: 'https://t.me/awsm34',
    CUSTOM_RESUME_TELEGRAM_HANDLE: '@awsm34',

    // Storage keys
    STORAGE_KEYS: {
      RESUME_DATA: 'rc_pro_resume_data_v1',
      DESIGN: 'rc_pro_design_v2',
      USERS: 'rc_pro_users_v1',
      SESSION: 'rc_pro_session_v1',
      PAYMENTS: 'rc_pro_payments_v1',
      SETTINGS: 'rc_pro_settings_v1',
      TOKENS: 'rc_pro_tokens_v2',
      SUPPORT_TICKETS: 'rc_pro_support_tickets_v1',
      STATS: 'rc_pro_stats_v1'
    },

    // Subscription plans (INR)
    PLANS: [
      {
        id: 'single',
        name: 'Same-Day 3-Resume Pass',
        price: 19,
        currency: '₹',
        period: 'same day',
        credits: 3,
        durationDays: 1,
        badge: 'Best Starter',
        tagline: 'Edit & download up to 3 clean A4 PDF resumes on the same day',
        features: [
          '3 Clean Vector A4 PDF Downloads',
          'Same-Day Edit & Download (till midnight)',
          'Clickable Links (Email, LinkedIn, GitHub)',
          'All 8 Photo & ATS Templates'
        ]
      },
      {
        id: 'weekly',
        name: '1 Week Unlimited',
        price: 49,
        currency: '₹',
        period: '/ week',
        credits: 0,
        durationDays: 7,
        badge: 'Job Sprint',
        tagline: 'Unlimited PDFs for 7 days — ideal for active applications',
        features: [
          'Unlimited A4 PDF Downloads (7 Days)',
          'Zero Watermark & No Blur Shield',
          'All 8 Templates & Categorized Skills',
          'Smart 2–3 Page Parser & Spell Check'
        ]
      },
      {
        id: 'monthly',
        name: '1 Month Unlimited',
        price: 99,
        currency: '₹',
        period: '/ month',
        credits: 0,
        durationDays: 30,
        badge: 'Most Popular',
        popular: true,
        tagline: 'Unlimited clean PDFs & updates for 30 days',
        features: [
          'Unlimited A4 PDF Downloads (30 Days)',
          'Zero Watermark & No Blur Shield',
          'All 8 Photo & ATS Templates',
          'Smart Section Reorder & Replace',
          'Smart Auto-Fill Parser & JSON Backup'
        ]
      },
      {
        id: 'yearly',
        name: '1 Year Unlimited',
        price: 399,
        currency: '₹',
        period: '/ year',
        credits: 0,
        durationDays: 365,
        badge: 'Best Value',
        tagline: '12 months unlimited clean PDF exports — save 66%',
        features: [
          'Everything in 1 Month Unlimited',
          'Unlimited Exports for Full 365 Days',
          'Just ₹33/month billed annually',
          'All Future Templates Included',
          'Priority Support & Backup Access'
        ]
      }
    ],

    // Quick-add spoken languages
    QUICK_LANGUAGES: [
      'English', 'Hindi', 'Bengali', 'Marathi',
      'Tamil', 'Telugu', 'German', 'French'
    ],

    PROFICIENCY_LEVELS: [
      { value: 'Native', label: 'Native', pct: 100 },
      { value: 'Fluent', label: 'Fluent', pct: 90 },
      { value: 'Professional', label: 'Professional', pct: 75 },
      { value: 'Intermediate', label: 'Intermediate', pct: 55 },
      { value: 'Basic', label: 'Basic', pct: 35 }
    ],

    FONTS: [
      { id: 'inter', label: 'Inter', family: "'Inter', sans-serif", style: 'Modern Sans' },
      { id: 'roboto', label: 'Roboto', family: "'Roboto', sans-serif", style: 'Clean Neutral' },
      { id: 'merriweather', label: 'Merriweather', family: "'Merriweather', serif", style: 'Classic Serif' },
      { id: 'playfair', label: 'Playfair Display', family: "'Playfair Display', serif", style: 'Editorial' }
    ],

    ACCENT_SWATCHES: [
      { name: 'Fresh Green', hex: '#16a34a' },
      { name: 'Light Green', hex: '#22c55e' },
      { name: 'Emerald', hex: '#059669' },
      { name: 'Mint Teal', hex: '#0d9488' },
      { name: 'Forest', hex: '#15803d' },
      { name: 'Ocean Blue', hex: '#0284c7' },
      { name: 'Crimson', hex: '#be123c' },
      { name: 'Amber Gold', hex: '#b45309' }
    ],

    DENSITIES: [
      { id: 'compact', label: 'Compact' },
      { id: 'standard', label: 'Standard' },
      { id: 'spacious', label: 'Spacious' }
    ]
  };
})(window);
