/**
 * AwsmResume — ATS Shortlisting & Optimization Suite (100% Client-Side)
 * ------------------------------------------------------------------
 * 1. JD-to-Resume Keyword Matcher (Naukri / LinkedIn / Internshala)
 * 2. Raw ATS Parser View ("Bot kaise padhta hai")
 * 3. Smart Bullet-Point Enhancer + Role-Wise Template Bank
 * 4. Resume Checklist & Readability Meter (Live 0–100 Score)
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  // Curated cross-department keyword taxonomy (multi-word & single-word)
  const KEYWORD_BANK = [
    // Software / Web / Backend
    'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'golang', 'rust', 'php', 'ruby', 'kotlin', 'swift', 'dart', 'scala',
    'react', 'react.js', 'next.js', 'angular', 'vue.js', 'redux', 'tailwind css', 'html', 'css', 'bootstrap', 'sass', 'webpack', 'vite',
    'node.js', 'express.js', 'django', 'flask', 'fastapi', 'spring boot', '.net', 'laravel', 'graphql', 'rest api', 'restful api', 'microservices', 'websockets',
    'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'firestore', 'supabase', 'oracle', 'sqlite', 'elasticsearch', 'prisma',
    'git', 'github', 'gitlab', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'google cloud', 'ci/cd', 'github actions', 'jenkins', 'terraform', 'linux', 'nginx', 'vercel', 'netlify',
    'unit testing', 'jest', 'cypress', 'selenium', 'postman', 'agile', 'scrum', 'jira', 'system design', 'data structures', 'algorithms', 'oop', 'dsa', 'jwt', 'oauth',
    // Data / AI / Analytics
    'data analysis', 'data analytics', 'machine learning', 'deep learning', 'nlp', 'artificial intelligence', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy',
    'power bi', 'tableau', 'excel', 'advanced excel', 'google sheets', 'looker', 'sql queries', 'etl', 'data visualization', 'a/b testing', 'statistics', 'big data', 'spark', 'hadoop', 'airflow',
    // Finance / Accounting
    'tally', 'gst', 'tds', 'financial modeling', 'valuation', 'accounting', 'bookkeeping', 'reconciliation', 'budgeting', 'forecasting', 'audit', 'taxation', 'sap', 'quickbooks', 'zoho books', 'mis reporting', 'ifrs', 'gaap', 'financial analysis', 'accounts payable', 'accounts receivable', 'payroll',
    // Marketing / Sales / Growth
    'seo', 'sem', 'google ads', 'meta ads', 'facebook ads', 'google analytics', 'ga4', 'content marketing', 'social media marketing', 'email marketing', 'copywriting', 'lead generation', 'crm', 'salesforce', 'hubspot', 'b2b sales', 'b2c sales', 'cold calling', 'negotiation', 'conversion rate', 'digital marketing', 'influencer marketing', 'brand strategy', 'market research', 'canva', 'figma',
    // HR / Operations / Management
    'recruitment', 'talent acquisition', 'onboarding', 'employee engagement', 'hris', 'performance management', 'vendor management', 'supply chain', 'logistics', 'inventory management', 'operations management', 'project management', 'stakeholder management', 'cross-functional', 'client relationship', 'customer support', 'sla', 'kpi',
    // Core Engineering
    'autocad', 'solidworks', 'matlab', 'catia', 'ansys', 'revit', 'plc', 'scada', 'pcb design', 'embedded systems', 'iot', 'six sigma', 'lean manufacturing', 'quality assurance', 'qa', 'cad', 'cam', 'hvac', 'structural analysis', 'maintenance', 'troubleshooting',
    // Healthcare / Teaching / General Soft Skills
    'patient care', 'clinical research', 'electronic health records', 'ehr', 'emr', 'hipaa', 'curriculum design', 'lesson planning', 'classroom management', 'mentoring', 'public speaking',
    'communication', 'leadership', 'teamwork', 'problem solving', 'analytical thinking', 'time management', 'adaptability', 'critical thinking', 'presentation skills', 'attention to detail', 'documentation', 'collaboration'
  ];

  const STOPWORDS = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'about', 'into', 'over', 'more', 'such', 'than', 'when',
    'what', 'which', 'their', 'there', 'they', 'them', 'been', 'were', 'also', 'must', 'should', 'could', 'would', 'role', 'work', 'working',
    'team', 'good', 'strong', 'experience', 'years', 'year', 'knowledge', 'understanding', 'ability', 'skills', 'skill', 'using', 'used',
    'preferred', 'required', 'requirements', 'responsibilities', 'looking', 'candidate', 'candidates', 'ideal', 'join', 'company', 'apply',
    'india', 'remote', 'hybrid', 'full', 'time', 'part', 'internship', 'intern', 'fresher', 'degree', 'bachelor', 'master', 'btech', 'mba',
    'plus', 'bonus', 'nice', 'great', 'high', 'fast', 'paced', 'environment', 'deliver', 'ensure', 'support', 'across', 'including', 'related',
    'hands', 'deep', 'solid', 'proven', 'track', 'record', 'excellent', 'written', 'verbal', 'jobs', 'job', 'position', 'opportunity', 'salary',
    'lpa', 'ctc', 'per', 'month', 'location', 'bangalore', 'bengaluru', 'mumbai', 'delhi', 'noida', 'gurgaon', 'hyderabad', 'pune', 'chennai', 'kolkata'
  ]);

  const WEAK_STARTERS = [
    { re: /^(?:i\s+)?(?:made|make|making)\b/i, label: 'made' },
    { re: /^(?:i\s+)?(?:worked on|working on|work on)\b/i, label: 'worked on' },
    { re: /^(?:i\s+)?(?:did|do|doing)\b/i, label: 'did' },
    { re: /^(?:i\s+)?(?:helped|help|helping)\s+(?:in|with|to)?\b/i, label: 'helped' },
    { re: /^(?:i\s+)?(?:was\s+)?responsible for\b/i, label: 'responsible for' },
    { re: /^(?:i\s+)?(?:was\s+)?part of\b/i, label: 'part of' },
    { re: /^(?:i\s+)?(?:assisted|assist)\s+(?:in|with)?\b/i, label: 'assisted' },
    { re: /^(?:i\s+)?(?:handled|handle)\b/i, label: 'handled' },
    { re: /^(?:i\s+)?(?:learned|learn|learnt)\b/i, label: 'learned' },
    { re: /^(?:i\s+)?(?:used|use)\b/i, label: 'used' },
    { re: /^(?:i\s+)?(?:tried to|tried)\b/i, label: 'tried' },
    { re: /^(?:i\s+)?(?:tasked with)\b/i, label: 'tasked with' },
    { re: /^(?:i\s+)?(?:created|built)\s+(?:a|an|the)?\s*(?:simple|basic|small)?\s*(?:website|app|project|page)\b/i, label: 'plain build line' }
  ];

  const STRONG_VERBS = new Set([
    'achieved', 'accelerated', 'architected', 'automated', 'boosted', 'built', 'centralized', 'collaborated', 'completed', 'configured',
    'consolidated', 'converted', 'coordinated', 'created', 'decreased', 'delivered', 'deployed', 'designed', 'developed', 'devised',
    'diagnosed', 'directed', 'doubled', 'drove', 'eliminated', 'engineered', 'enhanced', 'established', 'evaluated', 'executed',
    'expanded', 'facilitated', 'formulated', 'generated', 'grew', 'identified', 'implemented', 'improved', 'increased', 'initiated',
    'integrated', 'introduced', 'launched', 'led', 'maintained', 'managed', 'mentored', 'migrated', 'modeled', 'modernized',
    'negotiated', 'optimized', 'orchestrated', 'organized', 'outperformed', 'oversaw', 'partnered', 'pioneered', 'planned', 'prepared',
    'presented', 'processed', 'produced', 'published', 'rebuilt', 'reconciled', 'redesigned', 'reduced', 'refactored', 'resolved',
    'revamped', 'scaled', 'secured', 'shipped', 'simplified', 'solved', 'spearheaded', 'standardized', 'streamlined', 'strengthened',
    'supervised', 'supported', 'surpassed', 'tested', 'trained', 'transformed', 'troubleshot', 'upgraded', 'validated', 'visualized'
  ]);

  const SAMPLE_JD =
    'Frontend Software Developer (Fresher / 0–2 Years)\n' +
    'Required Skills: React, JavaScript, TypeScript, Tailwind CSS, HTML, CSS, REST API, Git, GitHub, Responsive Design.\n' +
    'Good to have: Next.js, Node.js, Firebase, SQL, Docker, CI/CD, Unit Testing (Jest), Agile, Problem Solving, Communication.\n' +
    'Responsibilities:\n' +
    '- Build fast, accessible web interfaces using React and Tailwind CSS.\n' +
    '- Integrate REST APIs and optimize page load performance.\n' +
    '- Collaborate in an Agile team with code reviews on GitHub.';

  const BULLET_TEMPLATES = {
    'IT / Software': [
      'Engineered a responsive web application using [Tech Stack], reducing page load time by 35% across mobile and desktop users.',
      'Integrated RESTful APIs with robust error handling and caching, improving data retrieval speed by 40%.',
      'Automated testing and CI/CD deployment workflows via GitHub Actions, cutting manual release time by 60%.'
    ],
    'Data & Analytics': [
      'Analyzed 50,000+ transaction records using SQL and Python to identify trends that increased quarterly revenue by 12%.',
      'Built interactive Power BI / Excel dashboards tracking 8 core KPIs, saving stakeholders 6+ hours of manual reporting weekly.',
      'Automated ETL data-cleaning pipelines, reducing reporting discrepancies by 90% and accelerating insight delivery.'
    ],
    'Marketing & Sales': [
      'Executed SEO and Google Ads campaigns that grew organic traffic by 45% and lowered cost-per-lead by 22% in 3 months.',
      'Generated ₹8L+ in qualified pipeline by qualifying 120+ monthly B2B leads and streamlining CRM follow-ups.',
      'Increased social media engagement by 60% through data-backed content calendars and A/B-tested creatives.'
    ],
    'Finance & Accounting': [
      'Reconciled 400+ monthly invoices and GST filings with 99.8% accuracy, reducing month-end close time by 2 days.',
      'Developed automated Excel financial models and variance reports supporting ₹2Cr+ annual budget planning.',
      'Identified cost-saving opportunities across vendor contracts, lowering operational expenses by 9%.'
    ],
    'HR & Operations': [
      'Managed end-to-end hiring for 25+ roles across departments, reducing average time-to-hire from 38 to 24 days.',
      'Streamlined onboarding workflows and documentation checklists, improving new-hire satisfaction scores by 28%.',
      'Coordinated cross-functional logistics and vendor SLAs, maintaining 98% on-time delivery performance.'
    ],
    'Fresher / General': [
      'Designed and deployed a full-stack academic project serving 200+ student users with responsive mobile UX.',
      'Collaborated in a 4-member Agile team to deliver milestones 1 week ahead of deadline using Git and Jira.',
      'Resolved 30+ user-reported bugs and documented setup guides, improving onboarding clarity for teammates.'
    ]
  };

  function collectAllSkills(resume) {
    const out = [];
    const seen = new Set();
    function push(val) {
      const s = String(val || '').trim();
      const k = s.toLowerCase();
      if (s && !seen.has(k)) { seen.add(k); out.push(s); }
    }
    (resume.skills || []).forEach(push);
    (resume.skillGroups || []).forEach(function (g) {
      (g.items || []).forEach(push);
    });
    return out;
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasTerm(haystackLower, termLower) {
    // Word-boundary safe match so "java" doesn't match "javascript", while handling C++, C#, Node.js, CI/CD
    const pattern = '(?:^|[^a-z0-9+#])' + escapeRegex(termLower) + '(?=$|[^a-z0-9+#])';
    try {
      return new RegExp(pattern, 'i').test(haystackLower);
    } catch (e) {
      return haystackLower.indexOf(termLower) !== -1;
    }
  }

  function formatKeywordTitle(term) {
    const special = {
      'html': 'HTML', 'css': 'CSS', 'sql': 'SQL', 'aws': 'AWS', 'gcp': 'GCP', 'api': 'API', 'rest api': 'REST API',
      'restful api': 'RESTful API', 'ci/cd': 'CI/CD', 'oop': 'OOP', 'dsa': 'DSA', 'jwt': 'JWT', 'oauth': 'OAuth',
      'seo': 'SEO', 'sem': 'SEM', 'ga4': 'GA4', 'crm': 'CRM', 'gst': 'GST', 'tds': 'TDS', 'sap': 'SAP', 'ifrs': 'IFRS',
      'gaap': 'GAAP', 'hris': 'HRIS', 'sla': 'SLA', 'kpi': 'KPI', 'nlp': 'NLP', 'etl': 'ETL', 'iot': 'IoT', 'plc': 'PLC',
      'scada': 'SCADA', 'cad': 'CAD', 'cam': 'CAM', 'hvac': 'HVAC', 'ehr': 'EHR', 'emr': 'EMR', 'hipaa': 'HIPAA', 'qa': 'QA',
      'b2b sales': 'B2B Sales', 'b2c sales': 'B2C Sales', 'power bi': 'Power BI', 'next.js': 'Next.js', 'node.js': 'Node.js',
      'react.js': 'React.js', 'vue.js': 'Vue.js', 'express.js': 'Express.js', 'github': 'GitHub', 'gitlab': 'GitLab',
      'javascript': 'JavaScript', 'typescript': 'TypeScript', 'mongodb': 'MongoDB', 'postgresql': 'PostgreSQL', 'mysql': 'MySQL',
      'fastapi': 'FastAPI', 'autocad': 'AutoCAD', 'solidworks': 'SolidWorks', 'matlab': 'MATLAB', 'a/b testing': 'A/B Testing',
      'mis reporting': 'MIS Reporting', 'tailwind css': 'Tailwind CSS'
    };
    if (special[term]) return special[term];
    return term.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function buildFullResumeText(resume) {
    const p = resume.personal || {};
    const parts = [
      p.fullName, p.jobTitle, p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio,
      resume.summary,
      collectAllSkills(resume).join(', ')
    ];
    (resume.experience || []).forEach(function (e) {
      parts.push(e.title || e.role, e.company, e.location, e.dateRange || e.dates, (e.bullets || []).join('\n'));
    });
    (resume.projects || []).forEach(function (pr) {
      parts.push(pr.title || pr.name, pr.tech, pr.link, pr.date || pr.dates, pr.description, (pr.bullets || []).join('\n'));
    });
    (resume.education || []).forEach(function (ed) {
      parts.push(ed.degree, ed.institution || ed.school, ed.location, ed.dateRange || ed.dates, ed.grade, ed.details);
    });
    (resume.certifications || []).forEach(function (c) {
      parts.push(c.name, c.issuer, c.year || c.date, c.credential || c.credentialId, c.note);
    });
    (resume.languages || []).forEach(function (l) {
      parts.push(l.name, l.level);
    });
    (resume.customSections || []).forEach(function (cs) {
      const itemsText = Array.isArray(cs.items) ? cs.items.join('\n') : (cs.content || '');
      parts.push(cs.title, itemsText);
    });
    return parts.filter(Boolean).join('\n');
  }

  // ---------- 1. JD-to-Resume Keyword Matcher ----------
  function matchJobDescription(jdText, resume) {
    const rawJd = String(jdText || '').trim();
    if (!rawJd) {
      return { empty: true, matchPct: 0, matched: [], missing: [], total: 0 };
    }
    const jdLower = rawJd.toLowerCase();
    const resLower = buildFullResumeText(resume).toLowerCase();

    const foundSet = new Set();
    const keywords = [];
    function addKw(term) {
      const k = term.trim().toLowerCase();
      if (!k || k.length < 2 || STOPWORDS.has(k) || foundSet.has(k)) return;
      // Avoid duplicating both "react" and "react.js" if react.js is already found
      if (k === 'react' && foundSet.has('react.js')) return;
      if (k === 'node' && foundSet.has('node.js')) return;
      foundSet.add(k);
      keywords.push(k);
    }

    // Pass 1: curated taxonomy matches (longest first so multi-word wins)
    KEYWORD_BANK.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (term) {
      if (hasTerm(jdLower, term)) addKw(term);
    });

    // Pass 2: pick up capitalized/technical acronyms in JD (skip fragments already inside multi-char terms like CI/CD)
    const strippedForAcronyms = rawJd.replace(/\bCI\/CD\b/gi, ' ').replace(/\bA\/B\b/gi, ' ');
    const extraMatches = strippedForAcronyms.match(/\b[A-Z][A-Za-z0-9+#.-]{1,18}\b/g) || [];
    const freq = {};
    extraMatches.forEach(function (w) {
      const low = w.toLowerCase().replace(/^[.-]+|[.-]+$/g, '');
      if (low.length < 2 || STOPWORDS.has(low) || /^\d+$/.test(low)) return;
      if (foundSet.has(low)) return;
      // Keep ALL-CAPS acronyms (2–6 chars) or terms appearing 2+ times
      const isAcronym = /^[A-Z]{2,6}$/.test(w);
      freq[low] = (freq[low] || 0) + 1;
      if (isAcronym && ['THE', 'AND', 'FOR', 'YOU', 'ARE', 'OUR', 'JOB', 'NOT', 'WHO', 'ALL', 'ANY', 'CAN', 'CTC', 'LPA', 'INR', 'REQ'].indexOf(w) === -1) {
        addKw(low);
      } else if (freq[low] >= 2 && !/^(monday|tuesday|wednesday|thursday|friday|january|february|march|april|june|july|august|september|october|november|december|we|our|you|must|good|strong)$/.test(low)) {
        addKw(low);
      }
    });

    const matched = [];
    const missing = [];
    keywords.forEach(function (k) {
      const label = formatKeywordTitle(k);
      if (hasTerm(resLower, k)) matched.push(label);
      else missing.push(label);
    });

    const total = keywords.length;
    const matchPct = total ? Math.round((matched.length / total) * 100) : 0;

    return {
      empty: false,
      matchPct: matchPct,
      matched: matched,
      missing: missing,
      total: total
    };
  }

  // ---------- 2. Raw ATS Parser View ("Bot kaise padhta hai") ----------
  function buildRawAtsView(resume) {
    const p = resume.personal || {};
    const vis = resume.visibility || {};
    const lines = [];
    const checks = [];

    function pushCheck(label, pass, note) {
      checks.push({ label: label, pass: pass, note: note || '' });
    }

    lines.push('==================================================');
    lines.push((p.fullName || '[MISSING FULL NAME]').toUpperCase());
    if (p.jobTitle) lines.push(p.jobTitle);
    const contact = [p.email, p.phone, p.location].filter(Boolean);
    if (contact.length) lines.push(contact.join(' | '));
    const links = [p.linkedin, p.github, p.portfolio].filter(Boolean);
    if (links.length) lines.push(links.join(' | '));
    lines.push('==================================================');

    pushCheck('Name Extracted', Boolean(p.fullName && p.fullName.trim()), p.fullName || 'Missing');
    pushCheck('Email Detected', Boolean(p.email && /@/.test(p.email)), p.email || 'Missing');
    pushCheck('Phone Detected', Boolean(p.phone && /\d{7,}/.test(p.phone.replace(/\D/g, ''))), p.phone || 'Missing');
    pushCheck('Links / URLs', links.length > 0, links.length + ' link(s)');

    if (resume.summary && resume.summary.trim() && vis.summary !== false) {
      lines.push('', 'SUMMARY', '-------', resume.summary.trim());
      pushCheck('Summary Section', true, resume.summary.trim().split(/\s+/).length + ' words');
    } else {
      pushCheck('Summary Section', false, 'Empty or hidden');
    }

    const groups = (resume.skillGroups || []).filter(function (g) { return g && g.items && g.items.length; });
    const flatSkills = collectAllSkills(resume);
    if (flatSkills.length && vis.skills !== false) {
      lines.push('', 'SKILLS', '------');
      if (groups.length) {
        groups.forEach(function (g) { lines.push((g.category || 'Skills') + ': ' + g.items.join(', ')); });
      } else {
        lines.push(flatSkills.join(', '));
      }
      pushCheck('Skills Section', true, flatSkills.length + ' skills');
    } else {
      pushCheck('Skills Section', false, 'No skills found');
    }

    const exps = (resume.experience || []).filter(function (e) { return e.title || e.role || e.company; });
    let dateCount = 0;
    if (exps.length && vis.experience !== false) {
      lines.push('', 'WORK EXPERIENCE', '---------------');
      exps.forEach(function (e) {
        const dt = e.dateRange || e.dates || '';
        if (dt) dateCount++;
        lines.push([e.title || e.role, e.company, dt].filter(Boolean).join(' | '));
        if (e.location) lines.push(e.location);
        (e.bullets || []).forEach(function (b) { if (String(b).trim()) lines.push('- ' + String(b).trim()); });
        lines.push('');
      });
      pushCheck('Experience Entries', true, exps.length + ' role(s)');
    } else {
      pushCheck('Experience Entries', false, 'Optional for freshers');
    }

    const projs = (resume.projects || []).filter(function (pr) { return pr.title || pr.name; });
    if (projs.length && vis.projects !== false) {
      lines.push('', 'PROJECTS', '--------');
      projs.forEach(function (pr) {
        const pd = pr.date || pr.dates || '';
        if (pd) dateCount++;
        lines.push([pr.title || pr.name, pr.tech, pd].filter(Boolean).join(' | '));
        if (pr.link) lines.push('Link: ' + pr.link);
        if (pr.description && String(pr.description).trim()) {
          lines.push('- ' + String(pr.description).trim());
        }
        (pr.bullets || []).forEach(function (b) { if (String(b).trim()) lines.push('- ' + String(b).trim()); });
        lines.push('');
      });
    }

    const edus = (resume.education || []).filter(function (ed) { return ed.degree || ed.institution || ed.school; });
    if (edus.length && vis.education !== false) {
      lines.push('', 'EDUCATION', '---------');
      edus.forEach(function (ed) {
        const edt = ed.dateRange || ed.dates || '';
        if (edt) dateCount++;
        lines.push([ed.degree, ed.institution || ed.school, edt].filter(Boolean).join(' | '));
        if (ed.location) lines.push(ed.location);
        if (ed.grade) lines.push('Score: ' + ed.grade);
        if (ed.details) lines.push(ed.details);
      });
      pushCheck('Education Section', true, edus.length + ' entry(s)');
    } else {
      pushCheck('Education Section', false, 'Missing education');
    }

    pushCheck('Dates Parseable', dateCount > 0, dateCount + ' date range(s)');

    const certs = (resume.certifications || []).filter(function (c) { return c.name; });
    if (certs.length && vis.certifications !== false) {
      lines.push('', 'CERTIFICATIONS', '--------------');
      certs.forEach(function (c) {
        lines.push([c.name, c.issuer, c.year || c.date, c.credential || c.credentialId].filter(Boolean).join(' | '));
        if (c.note) lines.push('  ' + c.note);
      });
    }

    const langs = (resume.languages || []).filter(function (l) { return l.name; });
    if (langs.length && vis.languages !== false) {
      lines.push('', 'LANGUAGES', '---------');
      lines.push(langs.map(function (l) { return l.name + ' (' + (l.level || 'Fluent') + ')'; }).join(', '));
    }

    (resume.customSections || []).forEach(function (cs) {
      if (cs.visible === false || !cs.title) return;
      const bodyText = Array.isArray(cs.items)
        ? cs.items.map(function (x) { return String(x || '').trim(); }).filter(Boolean).map(function (x) { return '- ' + x; }).join('\n')
        : String(cs.content || '').trim();
      if (bodyText) {
        lines.push('', cs.title.toUpperCase(), '-'.repeat(Math.min(20, cs.title.length)), bodyText);
      }
    });

    return {
      text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
      checks: checks
    };
  }

  // ---------- 3. Smart Bullet-Point Enhancer ----------
  function detectTechHint(line) {
    const found = [];
    KEYWORD_BANK.forEach(function (term) {
      if (hasTerm(line.toLowerCase(), term) && found.length < 2) {
        found.push(formatKeywordTitle(term));
      }
    });
    return found.join(' and ');
  }

  function enhanceBullet(rawLine) {
    const clean = String(rawLine || '').trim().replace(/^[-•*]\s*/, '').replace(/\.$/, '');
    if (!clean) return [];
    const tech = detectTechHint(clean);
    // Strip weak starter to extract the core noun/action
    let core = clean;
    let weakHit = '';
    for (let i = 0; i < WEAK_STARTERS.length; i++) {
      if (WEAK_STARTERS[i].re.test(clean)) {
        weakHit = WEAK_STARTERS[i].label;
        core = clean.replace(WEAK_STARTERS[i].re, '').trim();
        break;
      }
    }
    core = core.replace(/^(a|an|the|on|in|to|my|our)\s+/i, '').trim() || clean;
    const coreFrag = /^[A-Z]{2,}|^(React|Next|Node|Python|Java|SQL|AWS|GST|SEO|Power)/.test(core)
      ? core
      : core.charAt(0).toLowerCase() + core.slice(1);
    const alreadyHasTech = tech && coreFrag.toLowerCase().indexOf(tech.toLowerCase().split(' and ')[0]) !== -1;
    const tail = (!alreadyHasTech && tech) ? (' using ' + tech) : '';

    return [
      {
        tag: 'Impact + Speed',
        text: 'Engineered ' + coreFrag + tail + ', improving performance and user load speed by 35%.'
      },
      {
        tag: 'Scale + Quality',
        text: 'Developed and deployed ' + coreFrag + tail + ', supporting 500+ users with 99% reliability and clean responsive UX.'
      },
      {
        tag: 'Efficiency + Metrics',
        text: 'Streamlined ' + coreFrag + tail + ', cutting manual effort by 40% and accelerating delivery timelines.'
      }
    ].map(function (item) {
      return Object.assign({ weakHit: weakHit }, item);
    });
  }

  function scanWeakBullets(resume) {
    const flagged = [];
    function evalLine(line, section, eIdx, bIdx, entryTitle, isDescription) {
      const clean = String(line || '').trim();
      if (!clean) return;
      const weak = WEAK_STARTERS.find(function (w) { return w.re.test(clean); });
      const hasMetric = /\d+\s*(%|x|\+|k|l|cr|m|hrs?|hours?|days?|users?|records?|leads?|clients?|₹|\$)/i.test(clean) || /₹|\$|\b\d{2,}\b/.test(clean);
      const wordCount = clean.split(/\s+/).length;
      if (weak || !hasMetric || wordCount < 6) {
        const reasons = [];
        if (weak) reasons.push('Weak starter ("' + weak.label + '")');
        if (!hasMetric) reasons.push('No number / metric');
        if (wordCount < 6) reasons.push('Too short');
        flagged.push({
          section: section,
          entryIdx: eIdx,
          bulletIdx: bIdx,
          isDescription: Boolean(isDescription),
          entryTitle: entryTitle || (section === 'experience' ? 'Role' : 'Project'),
          original: clean,
          reasons: reasons,
          suggestions: enhanceBullet(clean)
        });
      }
    }
    (resume.experience || []).forEach(function (entry, eIdx) {
      const title = entry.title || entry.role || entry.company || 'Role';
      (entry.bullets || []).forEach(function (b, bIdx) {
        evalLine(b, 'experience', eIdx, bIdx, title, false);
      });
    });
    (resume.projects || []).forEach(function (entry, eIdx) {
      const title = entry.title || entry.name || 'Project';
      if (entry.description && String(entry.description).trim()) {
        evalLine(entry.description, 'projects', eIdx, -1, title, true);
      }
      (entry.bullets || []).forEach(function (b, bIdx) {
        evalLine(b, 'projects', eIdx, bIdx, title, false);
      });
    });
    return flagged;
  }

  // ---------- 4. Resume Checklist & Readability Meter ----------
  function computeChecklistAndScore(resume) {
    const p = resume.personal || {};
    const skills = collectAllSkills(resume);
    const summaryText = String(resume.summary || '').trim();
    const summaryWords = summaryText ? summaryText.split(/\s+/).length : 0;

    const bulletEntries = [];
    (resume.experience || []).forEach(function (e, eIdx) {
      const label = e.title || e.role || e.company || ('Role #' + (eIdx + 1));
      (e.bullets || []).forEach(function (b, bIdx) {
        const t = String(b || '').trim();
        if (t) bulletEntries.push({ text: t, where: 'Experience • ' + label + ' (Bullet #' + (bIdx + 1) + ')', words: t.split(/\s+/).length });
      });
    });
    (resume.projects || []).forEach(function (pr, pIdx) {
      const label = pr.title || pr.name || ('Project #' + (pIdx + 1));
      if (pr.description && String(pr.description).trim()) {
        // Split multi-sentence project paragraphs into individual sentences/lines so normal 3-sentence descriptions aren't falsely flagged as 1 giant 50-word bullet!
        const rawDesc = String(pr.description).trim();
        const parts = rawDesc
          .replace(/([.!?])\s+(?=[A-Z])/g, '$1\n')
          .split(/\n+/)
          .map(function (s) { return s.replace(/^[-•*]\s*/, '').trim(); })
          .filter(Boolean);
        if (parts.length <= 1) {
          const t = parts[0] || rawDesc;
          bulletEntries.push({ text: t, where: 'Project • ' + label + ' (Description)', words: t.split(/\s+/).length });
        } else {
          parts.forEach(function (t, sIdx) {
            bulletEntries.push({ text: t, where: 'Project • ' + label + ' (Point #' + (sIdx + 1) + ')', words: t.split(/\s+/).length });
          });
        }
      }
      (pr.bullets || []).forEach(function (b, bIdx) {
        const t = String(b || '').trim();
        if (t) bulletEntries.push({ text: t, where: 'Project • ' + label + ' (Bullet #' + (bIdx + 1) + ')', words: t.split(/\s+/).length });
      });
    });

    function shortSnippet(text) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim();
      return clean.length > 42 ? (clean.slice(0, 42) + '...') : clean;
    }

    const allBullets = bulletEntries.map(function (be) { return be.text; });
    const hasMetricRe = function (b) {
      return /\d+\s*(%|x|\+|k|l|cr|m|ms|sec|secs|mins?|hrs?|hours?|days?|weeks?|months?|years?|apis?|projects?|apps?|pages?|tables?|queries?|users?|students?|customers?|records?|leads?|clients?|teams?|members?|engineers?|repos?|modules?|bugs?|features?|₹|\$)/i.test(b) ||
             /[₹$]\s*\d/.test(b) ||
             /\b(?:team|group|batch|class|top)\s+(?:of\s+)?\d+/i.test(b);
    };
    const metricBullets = bulletEntries.filter(function (be) { return hasMetricRe(be.text); });
    const strongVerbBullets = bulletEntries.filter(function (be) {
      const first = be.text.replace(/^[-•*]\s*/, '').split(/\s+/)[0].replace(/[^a-z]/gi, '').toLowerCase();
      return STRONG_VERBS.has(first);
    });
    const longBullets = bulletEntries.filter(function (be) { return be.words > 32; });

    // Detect repeated starting words (3+ times)
    const starterFreq = {};
    bulletEntries.forEach(function (be) {
      const first = be.text.replace(/^[-•*]\s*/, '').split(/\s+/)[0].replace(/[^a-z]/gi, '').toLowerCase();
      if (first.length >= 3) starterFreq[first] = (starterFreq[first] || 0) + 1;
    });
    const repeatedStarters = Object.keys(starterFreq).filter(function (w) { return starterFreq[w] >= 3; });

    // Weak words inside bullets
    const weakEntries = bulletEntries.filter(function (be) {
      return WEAK_STARTERS.some(function (w) { return w.re.test(be.text); });
    });
    const weakCount = weakEntries.length;

    const spellIssues = (global.RC.spellcheck && typeof global.RC.spellcheck.scanResume === 'function')
      ? global.RC.spellcheck.scanResume(resume).length
      : 0;

    const hasContact = Boolean(p.fullName && p.email && p.phone);
    const hasLink = Boolean(p.linkedin || p.github || p.portfolio);
    const hasEdu = (resume.education || []).some(function (ed) { return ed.degree || ed.institution || ed.school; });
    const hasExpOrProj = (resume.experience || []).some(function (e) { return e.title || e.role || e.company; }) ||
                         (resume.projects || []).some(function (pr) { return pr.title || pr.name; });

    const hasAnyContent = Boolean(hasContact || summaryWords || skills.length || allBullets.length || hasEdu || hasExpOrProj);

    const longDetail = longBullets.length
      ? (longBullets.length + ' line(s) are longer than 32 words — split into 2 shorter lines: ' +
         longBullets.slice(0, 3).map(function (be) { return be.where + ' [' + be.words + 'w: "' + shortSnippet(be.text) + '"]'; }).join(' • ') +
         (longBullets.length > 3 ? (' (+' + (longBullets.length - 3) + ' more)') : '') + '. ')
      : '';
    const weakHint = weakEntries.length
      ? (' Improve: ' + weakEntries.slice(0, 2).map(function (be) { return be.where + ' ("' + shortSnippet(be.text) + '")'; }).join('; ') + (weakEntries.length > 2 ? (' (+' + (weakEntries.length - 2) + ' more)') : '') + '.')
      : '';

    const items = [
      {
        title: 'Core Contact Info (Name, Email, Phone)',
        status: hasContact ? 'pass' : 'fail',
        detail: hasContact ? 'All essential recruiter contact fields found.' : 'Fill Full Name, Email & Phone to prevent auto-rejection.',
        weight: 18
      },
      {
        title: 'Professional Links (LinkedIn / GitHub / Portfolio)',
        status: hasLink ? 'pass' : (hasAnyContent ? 'warn' : 'fail'),
        detail: hasLink ? 'At least 1 clickable profile link included.' : 'Add LinkedIn or GitHub URL to boost recruiter trust.',
        weight: 8
      },
      {
        title: 'Summary Length (Ideal: 25–65 words)',
        status: !summaryWords ? 'fail' : (summaryWords >= 20 && summaryWords <= 75 ? 'pass' : 'warn'),
        detail: !summaryWords
          ? 'Add a 2–3 line professional summary tailored to your target role.'
          : (summaryWords < 20 ? 'Too short (' + summaryWords + ' words). Add key skills & value.' : (summaryWords > 75 ? 'Too long (' + summaryWords + ' words). Trim to 25–65 words for readability.' : 'Great crisp length (' + summaryWords + ' words).')),
        weight: 14
      },
      {
        title: 'Skills Coverage (Recommended: 6–20)',
        status: skills.length >= 6 ? 'pass' : (skills.length > 0 ? 'warn' : 'fail'),
        detail: skills.length + ' skill(s) listed. ' + (skills.length >= 6 ? 'Good ATS keyword coverage.' : 'Add at least 6 relevant technical/domain skills.'),
        weight: 16
      },
      {
        title: 'Numbers & Measurable Results (Optional Tip)',
        status: !allBullets.length
          ? 'fail'
          : (metricBullets.length >= 2 ? 'pass' : 'warn'),
        detail: !allBullets.length
          ? 'Add experience or project lines first. Including real numbers (like "Built 3 APIs" or "20% faster") is optional but boosts callbacks.'
          : (metricBullets.length >= 2
            ? ('Great! ' + metricBullets.length + ' highlight(s) show real numbers/impact.')
            : (metricBullets.length === 1
              ? 'Nice start — 1 line includes real numbers! Add 1 more real count (e.g. "3 APIs", "10+ tables", "20% faster") for full bonus points.'
              : 'Optional for freshers — add real counts inside your sentences to stand out, e.g. "Built 3 REST APIs", "Optimized 10+ queries", or "30% faster".')),
        weight: 10
      },
      {
        title: 'Strong Action Verbs & No Weak Starters',
        status: allBullets.length === 0
          ? 'fail'
          : ((weakCount === 0 && strongVerbBullets.length >= Math.ceil(allBullets.length * 0.5)) ? 'pass' : (weakCount <= 1 ? 'warn' : 'fail')),
        detail: allBullets.length === 0
          ? 'Add experience or project highlights beginning with strong action verbs (e.g. Built, Developed, Managed).'
          : (weakCount > 0
            ? (weakCount + ' line(s) start with weak phrasing (e.g. "made", "worked on", "helped").' + weakHint)
            : (strongVerbBullets.length + ' / ' + allBullets.length + ' lines begin with strong action verbs.')),
        weight: 12
      },
      {
        title: 'Bullet Readability & Repetition',
        status: allBullets.length === 0
          ? 'fail'
          : ((longBullets.length === 0 && repeatedStarters.length === 0) ? 'pass' : 'warn'),
        detail: allBullets.length === 0
          ? 'No bullet points found to evaluate readability.'
          : (longDetail +
             (repeatedStarters.length ? 'Repeated starter(s): ' + repeatedStarters.join(', ') + '.' : (!longBullets.length ? 'Clean, punchy & varied bullets.' : ''))),
        weight: 8
      },
      {
        title: 'Education + Experience / Projects',
        status: (hasEdu && hasExpOrProj) ? 'pass' : ((!hasEdu && !hasExpOrProj) ? 'fail' : 'warn'),
        detail: (hasEdu ? 'Education ✓ ' : 'Missing Education ') + (hasExpOrProj ? '• Roles/Projects ✓' : '• Add Experience or Projects'),
        weight: 8
      },
      {
        title: 'Zero Spelling / Proofread Typos',
        status: !hasAnyContent ? 'fail' : (spellIssues === 0 ? 'pass' : (spellIssues <= 2 ? 'warn' : 'fail')),
        detail: !hasAnyContent
          ? 'Add resume content first to run spelling & proofread verification.'
          : (spellIssues === 0 ? 'No typos detected.' : spellIssues + ' typo/formatting issue(s) found — check Spelling ✓ button.'),
        weight: 6
      }
    ];

    let score = 0;
    items.forEach(function (it) {
      if (it.status === 'pass') score += it.weight;
      else if (it.status === 'warn') score += Math.round(it.weight * 0.5);
    });
    score = Math.max(0, Math.min(100, score));

    const grade = score >= 85 ? 'Excellent' : (score >= 70 ? 'Good' : (score >= 50 ? 'Needs Polish' : 'Weak ATS Score'));
    return {
      score: score,
      grade: grade,
      items: items,
      stats: {
        summaryWords: summaryWords,
        totalBullets: allBullets.length,
        metricBullets: metricBullets.length,
        weakCount: weakCount,
        skillsCount: skills.length,
        repeatedStarters: repeatedStarters,
        spellIssues: spellIssues
      }
    };
  }

  global.RC.atsSuite = {
    SAMPLE_JD: SAMPLE_JD,
    BULLET_TEMPLATES: BULLET_TEMPLATES,
    matchJobDescription: matchJobDescription,
    buildRawAtsView: buildRawAtsView,
    enhanceBullet: enhanceBullet,
    scanWeakBullets: scanWeakBullets,
    computeChecklistAndScore: computeChecklistAndScore
  };
})(window);
