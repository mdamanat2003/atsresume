/**
 * AwsmResume — 8 All-Department Presets & Sample Data
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  function emptyResume(departmentId) {
    return {
      department: departmentId || 'it',
      personal: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        github: '',
        portfolio: '',
        photo: '',
        photoVisible: true,
        photoShape: 'circle' // circle | rounded | square
      },
      summary: '',
      skills: [],
      skillMode: 'grouped', // grouped (ATS Category: Skills) | flat
      skillGroups: [],
      experience: [],
      education: [],
      projects: [],
      certifications: [],
      languages: [],
      customSections: [],
      sectionOrder: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages'],
      visibility: {
        summary: true,
        skills: true,
        experience: true,
        education: true,
        projects: true,
        certifications: true,
        languages: true
      }
    };
  }

  const DEPARTMENTS = [
    {
      id: 'it',
      name: 'IT & Software Engineering',
      shortName: 'IT & Software',
      icon: 'fa-code',
      accent: '#16a34a',
      labels: {
        summary: 'Professional Summary',
        skills: 'Technical Skills',
        experience: 'Work Experience',
        education: 'Education',
        projects: 'Key Projects',
        certifications: 'Certifications & Licenses',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Aarav Sharma',
        jobTitle: 'e.g. Senior Full-Stack Engineer',
        summary: 'Full-stack engineer with 5+ years building scalable distributed systems, React/TypeScript UIs, and cloud-native APIs...',
        expTitle: 'Software Engineer',
        expCompany: 'TechNova Systems',
        projName: 'Real-Time Analytics Pipeline',
        projTech: 'React, Node.js, PostgreSQL, Redis, AWS',
        certName: 'AWS Certified Solutions Architect – Associate',
        certIssuer: 'Amazon Web Services'
      },
      skillChips: [
        'JavaScript', 'TypeScript', 'React.js', 'Node.js', 'Python', 'Java',
        'SQL', 'PostgreSQL', 'MongoDB', 'AWS', 'Docker', 'Kubernetes',
        'REST APIs', 'Git', 'CI/CD', 'System Design', 'Redis', 'Tailwind CSS'
      ],
      skillCategories: ['Frontend', 'Backend', 'Databases', 'Core Concepts', 'Cloud & Tools', 'Testing', 'Languages'],
      sample: {
        department: 'it',
        personal: {
          fullName: 'Aarav Sharma',
          jobTitle: 'Senior Full-Stack Software Engineer',
          email: 'aarav.sharma@devmail.in',
          phone: '+91 98765 43210',
          location: 'Bengaluru, Karnataka',
          linkedin: 'linkedin.com/in/aarav-sharma-dev',
          github: 'github.com/aaravsharma',
          portfolio: 'aaravsharma.dev',
          photo: '',
          photoVisible: true,
          photoShape: 'circle'
        },
        summary: 'Results-driven Senior Full-Stack Engineer with 5+ years of experience designing high-throughput microservices, responsive web applications, and cloud-native platforms. Reduced API p95 latency by 48% and mentored a team of 6 engineers across agile delivery cycles.',
        skillMode: 'grouped',
        skillGroups: [
          { id: 'sg_it_1', category: 'Frontend', items: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS'] },
          { id: 'sg_it_2', category: 'Backend', items: ['Node.js', 'Python', 'REST & GraphQL', 'Kafka'] },
          { id: 'sg_it_3', category: 'Databases', items: ['PostgreSQL', 'Redis', 'MongoDB'] },
          { id: 'sg_it_4', category: 'Core Concepts', items: ['System Design', 'Microservices', 'Automated Testing'] },
          { id: 'sg_it_5', category: 'Cloud & Tools', items: ['AWS (EC2, S3, Lambda)', 'Docker', 'Kubernetes', 'CI/CD (GitHub Actions)'] }
        ],
        skills: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js', 'Python', 'REST & GraphQL', 'Kafka', 'PostgreSQL', 'Redis', 'MongoDB', 'System Design', 'Microservices', 'Automated Testing', 'AWS (EC2, S3, Lambda)', 'Docker', 'Kubernetes', 'CI/CD (GitHub Actions)'],
        experience: [
          {
            id: 'exp_it_1',
            title: 'Senior Software Engineer',
            company: 'FinStack Technologies',
            location: 'Bengaluru, IN',
            startDate: 'Jan 2023',
            endDate: 'Present',
            bullets: [
              'Architected an event-driven settlement engine using Node.js, Kafka, and PostgreSQL processing 1.2M+ daily transactions at 99.98% uptime.',
              'Led frontend migration from legacy SPA to React + TypeScript, cutting bundle size by 41% and improving Core Web Vitals LCP to 1.4s.',
              'Mentored 6 junior developers through architecture reviews, automated testing standards, and weekly pairing sessions.'
            ]
          },
          {
            id: 'exp_it_2',
            title: 'Software Engineer',
            company: 'CloudOrbit Labs',
            location: 'Pune, IN',
            startDate: 'Jun 2020',
            endDate: 'Dec 2022',
            bullets: [
              'Built multi-tenant analytics dashboards serving 450+ enterprise clients with role-based access control and live WebSocket metrics.',
              'Optimized SQL indexing and introduced Redis caching layers, reducing cloud compute spend by ₹18 Lakhs annually.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_it_1',
            degree: 'B.Tech in Computer Science & Engineering',
            institution: 'National Institute of Technology Karnataka',
            location: 'Surathkal, IN',
            dateRange: '2016 – 2020',
            grade: 'CGPA: 8.84 / 10'
          }
        ],
        projects: [
          {
            id: 'prj_it_1',
            title: 'PulseBoard — Open-Source Status Monitor',
            tech: 'React, Go, Docker, TimescaleDB',
            date: '2024',
            link: 'github.com/aaravsharma/pulseboard',
            description: 'Self-hosted uptime monitoring platform with automated Slack/Webhook alerts and sub-second latency histograms (1.4k+ GitHub stars).'
          }
        ],
        certifications: [
          {
            id: 'cert_it_1',
            name: 'AWS Certified Solutions Architect – Associate',
            issuer: 'Amazon Web Services',
            year: '2025',
            credential: 'AWS-SAA-88241',
            note: 'Valid through 2028'
          },
          {
            id: 'cert_it_2',
            name: 'Certified Kubernetes Application Developer (CKAD)',
            issuer: 'Cloud Native Computing Foundation',
            year: '2024',
            credential: 'LF-ckad-44920',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_it_1', name: 'English', level: 'Fluent' },
          { id: 'lang_it_2', name: 'Hindi', level: 'Native' },
          { id: 'lang_it_3', name: 'Marathi', level: 'Intermediate' }
        ],
        customSections: [
          {
            id: 'cs_it_1',
            title: 'Additional Information',
            visible: true,
            items: [
              'Open-source contributor to React ecosystem tooling and local Bengaluru JS meetup speaker.',
              'Winner — Smart India Hackathon (Software Edition, 2019).'
            ]
          }
        ]
      }
    },
    {
      id: 'finance',
      name: 'Finance, Accounting & Banking',
      shortName: 'Finance & Banking',
      icon: 'fa-chart-line',
      accent: '#0f766e',
      labels: {
        summary: 'Executive Profile',
        skills: 'Financial & Analytical Competencies',
        experience: 'Professional Experience',
        education: 'Academic Qualifications',
        projects: 'Deal Experience & Financial Models',
        certifications: 'Licenses & Certifications',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Priya Nair',
        jobTitle: 'e.g. Senior Financial Analyst, FP&A',
        summary: 'Chartered Accountant and FP&A specialist with 6+ years driving budgeting, variance analysis, M&A modeling, and regulatory compliance...',
        expTitle: 'Senior Financial Analyst',
        expCompany: 'Apex Capital Partners',
        projName: '₹240 Cr Series B Valuation Model',
        projTech: 'DCF, LBO, Sensitivity Analysis, Excel VBA',
        certName: 'CFA Level III Candidate / Chartered Accountant',
        certIssuer: 'CFA Institute / ICAI'
      },
      skillChips: [
        'Financial Modeling', 'FP&A', 'DCF Valuation', 'SAP FICO', 'Tally Prime',
        'GST & Taxation', 'IFRS / Ind AS', 'Excel VBA', 'Power BI', 'Risk Management',
        'Statutory Audit', 'Credit Analysis', 'Budgeting & Forecasting', 'SQL', 'Bloomberg Terminal'
      ],
      skillCategories: ['Financial Analysis', 'Accounting & Tax', 'Software & BI', 'Audit & Compliance'],
      sample: {
        department: 'finance',
        personal: {
          fullName: 'Priya Nair',
          jobTitle: 'Chartered Accountant | Senior FP&A Analyst',
          email: 'priya.nair@finpro.in',
          phone: '+91 98201 55421',
          location: 'Mumbai, Maharashtra',
          linkedin: 'linkedin.com/in/priyanair-ca',
          github: '',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'rounded'
        },
        summary: 'Detail-oriented Chartered Accountant with 6 years of experience across corporate FP&A, statutory auditing, and financial modeling for BFSI and SaaS organizations. Partnered with C-suite leadership to improve EBITDA margins by 340 bps through working-capital optimization.',
        skills: ['Financial Modeling (DCF/3-Statement)', 'FP&A & Variance Analysis', 'Ind AS / IFRS', 'GST & Direct Tax', 'SAP S/4HANA', 'Power BI', 'Advanced Excel & VBA', 'Statutory Audit', 'Treasury Management', 'Budgeting & Forecasting'],
        experience: [
          {
            id: 'exp_fin_1',
            title: 'Senior Financial Analyst — FP&A',
            company: 'Vanguard Retail India Pvt. Ltd.',
            location: 'Mumbai, IN',
            startDate: 'Apr 2022',
            endDate: 'Present',
            bullets: [
              'Owned annual operating plan and rolling 12-month forecasts across ₹1,400 Cr pan-India revenue portfolio.',
              'Automated monthly MIS packs using Power Query and Power BI, trimming close-to-report cycle from 9 days to 3 days.',
              'Identified ₹14.2 Cr in vendor consolidation savings through unit-economics benchmarking.'
            ]
          },
          {
            id: 'exp_fin_2',
            title: 'Audit Associate',
            company: 'Deloitte Haskins & Sells',
            location: 'Mumbai, IN',
            startDate: 'Aug 2019',
            endDate: 'Mar 2022',
            bullets: [
              'Executed Ind AS statutory audits for 5 listed manufacturing and NBFC clients with zero regulatory observations.',
              'Tested internal financial controls (IFC) across revenue recognition, inventory valuation, and treasury workflows.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_fin_1',
            degree: 'Chartered Accountant (CA)',
            institution: 'Institute of Chartered Accountants of India (ICAI)',
            location: 'New Delhi, IN',
            dateRange: '2016 – 2019',
            grade: 'All-India Merit List (Top 5%)'
          },
          {
            id: 'edu_fin_2',
            degree: 'Bachelor of Commerce (Hons.)',
            institution: 'Narsee Monjee College of Commerce',
            location: 'Mumbai, IN',
            dateRange: '2014 – 2017',
            grade: 'First Class with Distinction (89%)'
          }
        ],
        projects: [
          {
            id: 'prj_fin_1',
            title: 'Omnichannel Store Expansion Feasibility Model',
            tech: 'Excel, DCF, Scenario Modeling, Power BI',
            date: '2024',
            link: '',
            description: 'Built 5-year IRR/NPV evaluation model for 28 new retail outlets, guiding board approval of ₹95 Cr CapEx allocation.'
          }
        ],
        certifications: [
          {
            id: 'cert_fin_1',
            name: 'CFA Level II Cleared',
            issuer: 'CFA Institute',
            year: '2025',
            credential: 'CFA-928311',
            note: '90th percentile in Financial Statement Analysis'
          },
          {
            id: 'cert_fin_2',
            name: 'Financial Modeling & Valuation Analyst (FMVA)',
            issuer: 'Corporate Finance Institute',
            year: '2023',
            credential: 'CFI-44102',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_fin_1', name: 'English', level: 'Fluent' },
          { id: 'lang_fin_2', name: 'Hindi', level: 'Fluent' },
          { id: 'lang_fin_3', name: 'Tamil', level: 'Native' }
        ],
        customSections: []
      }
    },
    {
      id: 'marketing',
      name: 'Marketing, Sales & Growth',
      shortName: 'Marketing & Sales',
      icon: 'fa-bullhorn',
      accent: '#be123c',
      labels: {
        summary: 'Growth Summary',
        skills: 'Marketing & Sales Toolkit',
        experience: 'Career Experience',
        education: 'Education',
        projects: 'Campaigns & Case Studies',
        certifications: 'Certifications',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Rohan Verma',
        jobTitle: 'e.g. Performance Marketing & Growth Lead',
        summary: 'Data-backed growth marketer scaling D2C and B2B SaaS funnels across paid media, SEO, lifecycle CRM, and enterprise outbound...',
        expTitle: 'Growth Marketing Manager',
        expCompany: 'ZestCommerce',
        projName: 'Festive D2C Acquisition Sprint (4.6x ROAS)',
        projTech: 'Meta Ads, Google Ads, GA4, HubSpot',
        certName: 'Google Ads Search & Analytics Certification',
        certIssuer: 'Google Skillshop'
      },
      skillChips: [
        'Performance Marketing', 'SEO / SEM', 'Google Ads', 'Meta Ads', 'GA4 Analytics',
        'HubSpot CRM', 'Salesforce', 'B2B Lead Generation', 'Content Strategy',
        'Email Lifecycle', 'CRO / A/B Testing', 'Brand Positioning', 'Copywriting', 'Account Management'
      ],
      skillCategories: ['Paid Media & SEO', 'Analytics & CRM', 'Content & Strategy', 'Sales & Growth'],
      sample: {
        department: 'marketing',
        personal: {
          fullName: 'Rohan Verma',
          jobTitle: 'Growth Marketing & Revenue Lead',
          email: 'rohan.verma@growthhq.in',
          phone: '+91 98112 77830',
          location: 'Gurugram, Haryana',
          linkedin: 'linkedin.com/in/rohanverma-growth',
          github: '',
          portfolio: 'rohangrowth.me',
          photo: '',
          photoVisible: true,
          photoShape: 'circle'
        },
        summary: 'ROI-obsessed Growth Marketing Lead with 5 years scaling B2B SaaS pipelines and D2C revenue engines. Managed ₹3.8 Cr annual paid media budgets, improved blended CAC by 32%, and delivered 2.4x organic pipeline growth year-over-year.',
        skills: ['Google Ads', 'Meta Ads Manager', 'GA4 & Looker Studio', 'SEO & Content Funnels', 'HubSpot & Salesforce', 'Conversion Rate Optimization', 'Email & WhatsApp Lifecycle', 'B2B Enterprise Sales', 'A/B Testing', 'Copywriting'],
        experience: [
          {
            id: 'exp_mkt_1',
            title: 'Growth Marketing Manager',
            company: 'NovaCloud SaaS',
            location: 'Gurugram, IN',
            startDate: 'Feb 2023',
            endDate: 'Present',
            bullets: [
              'Scaled qualified B2B MQLs from 320 to 1,180/month while lowering cost per SQL by 29% across Google Search and LinkedIn ABM.',
              'Rebuilt onboarding email & CRM nurture sequences in HubSpot, lifting free-to-paid conversion from 4.1% to 7.8%.'
            ]
          },
          {
            id: 'exp_mkt_2',
            title: 'Digital Marketing Specialist',
            company: 'UrbanLeaf Naturals',
            location: 'New Delhi, IN',
            startDate: 'May 2020',
            endDate: 'Jan 2023',
            bullets: [
              'Directed festive D2C acquisition campaigns generating ₹6.4 Cr gross revenue at 4.3x blended ROAS.',
              'Grew organic blog traffic 3.1x (42k to 130k monthly visits) via technical SEO audits and cluster content strategy.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_mkt_1',
            degree: 'MBA in Marketing & Strategy',
            institution: 'Institute of Management Technology (IMT)',
            location: 'Ghaziabad, IN',
            dateRange: '2018 – 2020',
            grade: 'CGPA: 8.4 / 10'
          }
        ],
        projects: [
          {
            id: 'prj_mkt_1',
            title: 'Product-Led SEO Hub Redesign',
            tech: 'Ahrefs, Webflow, GA4, Hotjar',
            date: '2024',
            link: 'rohangrowth.me/seo-case',
            description: 'Designed 65 high-intent comparison landing pages capturing 18% of total inbound demo requests within 6 months.'
          }
        ],
        certifications: [
          {
            id: 'cert_mkt_1',
            name: 'Google Analytics 4 & Search Ads Certified',
            issuer: 'Google Skillshop',
            year: '2025',
            credential: 'GSL-908412',
            note: ''
          },
          {
            id: 'cert_mkt_2',
            name: 'HubSpot Inbound Marketing Certification',
            issuer: 'HubSpot Academy',
            year: '2024',
            credential: 'HS-INB-2214',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_mkt_1', name: 'English', level: 'Fluent' },
          { id: 'lang_mkt_2', name: 'Hindi', level: 'Native' },
          { id: 'lang_mkt_3', name: 'French', level: 'Basic' }
        ],
        customSections: []
      }
    },
    {
      id: 'healthcare',
      name: 'Healthcare, Medical & Nursing',
      shortName: 'Healthcare & Nursing',
      icon: 'fa-stethoscope',
      accent: '#0284c7',
      labels: {
        summary: 'Clinical Summary',
        skills: 'Clinical & Patient Care Skills',
        experience: 'Clinical Experience & Rotations',
        education: 'Medical Education & Training',
        projects: 'Research, Audits & Case Reports',
        certifications: 'Medical Licenses & Certifications',
        languages: 'Languages Spoken'
      },
      placeholders: {
        fullName: 'e.g. Dr. Ananya Deshmukh',
        jobTitle: 'e.g. Registered Nurse (ICU) / Resident Physician',
        summary: 'Compassionate, NABH-trained healthcare professional with 4+ years in critical care, emergency triage, and patient safety protocols...',
        expTitle: 'Senior ICU Registered Nurse',
        expCompany: 'Apollo Multispecialty Hospital',
        projName: 'Hand Hygiene & CAUTI Reduction Audit',
        projTech: 'Infection Control, EHR Documentation, Clinical Audit',
        certName: 'BLS & ACLS Certification',
        certIssuer: 'American Heart Association'
      },
      skillChips: [
        'Critical Care (ICU)', 'Emergency Triage', 'IV Cannulation', 'Patient Assessment',
        'BLS / ACLS', 'EHR / EMR Systems', 'Medication Administration', 'Infection Control',
        'NABH Compliance', 'Ventilator Monitoring', 'Diagnostic Interpretation', 'Patient Counseling', 'Telemetry'
      ],
      skillCategories: ['Clinical Care', 'Diagnostics & EHR', 'Safety & Compliance', 'Life Support'],
      sample: {
        department: 'healthcare',
        personal: {
          fullName: 'Ananya Deshmukh',
          jobTitle: 'Senior Registered Nurse — Critical Care (ICU)',
          email: 'ananya.deshmukh@caremail.org',
          phone: '+91 97654 33190',
          location: 'Hyderabad, Telangana',
          linkedin: 'linkedin.com/in/ananya-deshmukh-rn',
          github: '',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'circle'
        },
        summary: 'Dedicated Critical Care Registered Nurse with 5+ years of experience managing high-acuity adult ICU patients in NABH/JCI-accredited hospitals. Recognized for rapid emergency triage, zero medication errors, and compassionate family communication.',
        skills: ['ICU & Critical Care', 'Mechanical Ventilator Management', 'Emergency Triage & Code Blue', 'Hemodynamic Monitoring', 'IV Therapy & Central Line Care', 'EHR / EMR Documentation', 'NABH & JCI Quality Standards', 'Infection Prevention & Control', 'Patient & Family Education', 'Shift Handover (SBAR)'],
        experience: [
          {
            id: 'exp_hc_1',
            title: 'Senior Registered Nurse — Adult ICU',
            company: 'CareWell Multispecialty Hospital',
            location: 'Hyderabad, IN',
            startDate: 'Mar 2022',
            endDate: 'Present',
            bullets: [
              'Managed care for 1:1 / 1:2 high-acuity ventilated and post-cardiac surgery patients across 24-bed ICU unit.',
              'Led unit hand-hygiene compliance initiative raising adherence from 72% to 96% and cutting CLABSI incidents by 40%.',
              'Precepted 10 newly onboarded graduate nurses on infusion protocols, arterial line monitoring, and emergency drills.'
            ]
          },
          {
            id: 'exp_hc_2',
            title: 'Staff Nurse — Emergency Department',
            company: 'CityCare Teaching Hospital',
            location: 'Nagpur, IN',
            startDate: 'Jul 2019',
            endDate: 'Feb 2022',
            bullets: [
              'Performed rapid triage and stabilization for 40+ daily emergency arrivals including trauma and acute cardiac events.',
              'Maintained 100% accurate electronic charting and controlled-medication reconciliation logs.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_hc_1',
            degree: 'B.Sc. Nursing (Hons.)',
            institution: 'Government College of Nursing',
            location: 'Nagpur, IN',
            dateRange: '2015 – 2019',
            grade: 'First Division (81.5%)'
          }
        ],
        projects: [
          {
            id: 'prj_hc_1',
            title: 'SBAR Handover Quality Improvement Audit',
            tech: 'Clinical Audit, NABH Standards, Staff Training',
            date: '2024',
            link: '',
            description: 'Standardized shift handover checklist across 3 ICU wards, reducing missed diagnostic follow-ups by 52%.'
          }
        ],
        certifications: [
          {
            id: 'cert_hc_1',
            name: 'Basic Life Support (BLS) & ACLS',
            issuer: 'American Heart Association',
            year: '2025',
            credential: 'AHA-ACLS-77219',
            note: 'Valid through 2027'
          },
          {
            id: 'cert_hc_2',
            name: 'State Nursing Council Registration (RN & RM)',
            issuer: 'Telangana Nursing Council',
            year: '2022',
            credential: 'TSNC-RN-54901',
            note: 'Active License'
          }
        ],
        languages: [
          { id: 'lang_hc_1', name: 'English', level: 'Fluent' },
          { id: 'lang_hc_2', name: 'Telugu', level: 'Native' },
          { id: 'lang_hc_3', name: 'Hindi', level: 'Professional' },
          { id: 'lang_hc_4', name: 'Marathi', level: 'Intermediate' }
        ],
        customSections: []
      }
    },
    {
      id: 'core_eng',
      name: 'Core Engineering (Mech / Civil / Elec)',
      shortName: 'Core Engineering',
      icon: 'fa-gears',
      accent: '#b45309',
      labels: {
        summary: 'Engineering Summary',
        skills: 'Technical & CAD Competencies',
        experience: 'Engineering Experience',
        education: 'Education',
        projects: 'Industrial & Design Projects',
        certifications: 'Certifications & Safety Licenses',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Vikramaditya Rao',
        jobTitle: 'e.g. Senior Mechanical Design Engineer',
        summary: 'Mechanical engineer with 5+ years in CAD/FEA design, Lean manufacturing, GD&T tolerances, and cross-functional plant commissioning...',
        expTitle: 'Mechanical Design Engineer',
        expCompany: 'Bharat Precision Engineering',
        projName: 'Automated Conveyor Chassis Optimization',
        projTech: 'SolidWorks, ANSYS FEA, AutoCAD, GD&T',
        certName: 'Lean Six Sigma Green Belt',
        certIssuer: 'ASQ / KPMG'
      },
      skillChips: [
        'AutoCAD', 'SolidWorks', 'CATIA V5', 'ANSYS FEA', 'MATLAB', 'GD&T',
        'Lean Six Sigma', 'PLC / SCADA', 'STAAD.Pro', 'Revit BIM', 'HVAC Design',
        'Quality Control (QA/QC)', 'ISO 9001', 'Preventive Maintenance', 'BOM Management', 'Project Scheduling'
      ],
      skillCategories: ['CAD & Simulation', 'Standards & QA/QC', 'Manufacturing & Tools', 'Project Execution'],
      sample: {
        department: 'core_eng',
        personal: {
          fullName: 'Vikramaditya Rao',
          jobTitle: 'Senior Mechanical Design & Reliability Engineer',
          email: 'vikram.rao@mechcore.in',
          phone: '+91 94480 21876',
          location: 'Chennai, Tamil Nadu',
          linkedin: 'linkedin.com/in/vikramaditya-rao-mech',
          github: '',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'square'
        },
        summary: 'Analytical Mechanical Engineer with 5+ years specializing in 3D CAD product design, structural FEA validation, and Six Sigma process improvement for automotive and industrial machinery. Delivered 14% material cost reduction across high-volume assemblies.',
        skills: ['SolidWorks & CATIA V5', 'AutoCAD 2D/3D', 'ANSYS Structural FEA', 'GD&T (ASME Y14.5)', 'DFM / DFA', 'Lean Six Sigma Green Belt', 'Root Cause Analysis (8D/5-Why)', 'ISO 9001:2015 QA/QC', 'BOM & Vendor Coordination', 'MS Project'],
        experience: [
          {
            id: 'exp_ce_1',
            title: 'Senior Mechanical Design Engineer',
            company: 'Kaveri Mobility Systems',
            location: 'Chennai, IN',
            startDate: 'Jan 2022',
            endDate: 'Present',
            bullets: [
              'Designed sheet-metal and cast-aluminum EV battery enclosures in SolidWorks, reducing assembly mass by 11.5% while passing IP67 vibration tests.',
              'Conducted thermal and structural FEA simulations in ANSYS, accelerating prototype sign-off cycles by 3 weeks.',
              'Partnered with tooling suppliers to resolve GD&T stack-up tolerances, lowering line rejection rate from 3.4% to 0.9%.'
            ]
          },
          {
            id: 'exp_ce_2',
            title: 'Production & Maintenance Engineer',
            company: 'Apex Heavy Forgings',
            location: 'Coimbatore, IN',
            startDate: 'Jul 2019',
            endDate: 'Dec 2021',
            bullets: [
              'Implemented preventive maintenance scheduling across 18 CNC machining centers, improving OEE from 68% to 82%.',
              'Led Kaizen floor initiatives eliminating ₹22 Lakhs/year in scrap and downtime losses.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_ce_1',
            degree: 'B.E. in Mechanical Engineering',
            institution: 'PSG College of Technology',
            location: 'Coimbatore, IN',
            dateRange: '2015 – 2019',
            grade: 'CGPA: 8.62 / 10'
          }
        ],
        projects: [
          {
            id: 'prj_ce_1',
            title: 'Hydraulic Press Frame Fatigue Optimization',
            tech: 'ANSYS, SolidWorks, ASME Standards',
            date: '2023',
            link: '',
            description: 'Redesigned gusset plate geometry under 250-ton cyclic load, extending fatigue safety factor from 1.6 to 2.8.'
          }
        ],
        certifications: [
          {
            id: 'cert_ce_1',
            name: 'Certified SolidWorks Professional (CSWP)',
            issuer: 'Dassault Systèmes',
            year: '2024',
            credential: 'C-SWP-51289',
            note: ''
          },
          {
            id: 'cert_ce_2',
            name: 'Lean Six Sigma Green Belt',
            issuer: 'ASQ India',
            year: '2023',
            credential: 'ASQ-GB-7721',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_ce_1', name: 'English', level: 'Fluent' },
          { id: 'lang_ce_2', name: 'Tamil', level: 'Native' },
          { id: 'lang_ce_3', name: 'Hindi', level: 'Intermediate' },
          { id: 'lang_ce_4', name: 'German', level: 'Basic' }
        ],
        customSections: []
      }
    },
    {
      id: 'hr_ops',
      name: 'HR, Operations & Management',
      shortName: 'HR & Operations',
      icon: 'fa-users-gear',
      accent: '#7c3aed',
      labels: {
        summary: 'Leadership Summary',
        skills: 'Core HR & Operations Skills',
        experience: 'Professional Experience',
        education: 'Education',
        projects: 'Key Initiatives & Programs',
        certifications: 'HR & Management Certifications',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Meera Krishnan',
        jobTitle: 'e.g. HR Business Partner / Operations Manager',
        summary: 'People-first HRBP & operations leader experienced in talent acquisition, policy design, HRMS transformation, and SLA governance...',
        expTitle: 'HR Business Partner',
        expCompany: 'Horizon Logistics Group',
        projName: 'Campus Hiring & Onboarding Automation',
        projTech: 'Workday, Darwinbox, OKRs, People Analytics',
        certName: 'SHRM-CP / PMP Certification',
        certIssuer: 'SHRM / PMI'
      },
      skillChips: [
        'Talent Acquisition', 'HRBP Strategy', 'Employee Relations', 'Payroll & Compliance',
        'Performance Management', 'Darwinbox / Workday', 'Zoho People', 'Labor Laws',
        'SOP Design', 'Vendor Management', 'SLA Governance', 'People Analytics', 'Onboarding', 'Change Management'
      ],
      skillCategories: ['Talent & HRBP', 'HRMS & Analytics', 'Operations & SOPs', 'Compliance & Laws'],
      sample: {
        department: 'hr_ops',
        personal: {
          fullName: 'Meera Krishnan',
          jobTitle: 'Senior HR Business Partner & Operations Lead',
          email: 'meera.krishnan@peopleops.in',
          phone: '+91 98450 66219',
          location: 'Kochi, Kerala',
          linkedin: 'linkedin.com/in/meerakrishnan-hr',
          github: '',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'rounded'
        },
        summary: 'Strategic HR Business Partner with 6+ years driving full-lifecycle talent management, labor law compliance, and scalable operations across 900+ employee organizations. Reduced annual voluntary attrition by 9% and shortened time-to-hire by 34%.',
        skills: ['HR Business Partnering', 'End-to-End Talent Acquisition', 'Employee Engagement & Retention', 'Compensation & Benefits', 'Indian Labor Law Compliance', 'Darwinbox & Workday HRMS', 'OKR & Appraisal Frameworks', 'SOP & Process Governance', 'Stakeholder Management', 'People Analytics'],
        experience: [
          {
            id: 'exp_hr_1',
            title: 'Senior HR Business Partner',
            company: 'CloudBridge Services India',
            location: 'Kochi, IN',
            startDate: 'May 2022',
            endDate: 'Present',
            bullets: [
              'Partnered with Engineering & Sales directors supporting 420+ employees across hybrid work locations.',
              'Redesigned structured interview scorecards and onboarding journeys, cutting 90-day new-hire drop-off by 46%.',
              'Spearheaded Darwinbox HRMS rollout unifying attendance, payroll inputs, and OKR reviews with 98% adoption.'
            ]
          },
          {
            id: 'exp_hr_2',
            title: 'HR & Operations Executive',
            company: 'CrestLine Logistics',
            location: 'Bengaluru, IN',
            startDate: 'Jun 2019',
            endDate: 'Apr 2022',
            bullets: [
              'Closed 140+ annual hiring requisitions across warehouse operations, finance, and regional sales.',
              'Maintained 100% statutory compliance (PF, ESI, Gratuity, POSH committee documentation) across 6 branch offices.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_hr_1',
            degree: 'MBA in Human Resource Management',
            institution: 'Symbiosis Centre for Management & HRD',
            location: 'Pune, IN',
            dateRange: '2017 – 2019',
            grade: 'CGPA: 8.5 / 10'
          }
        ],
        projects: [
          {
            id: 'prj_hr_1',
            title: 'Manager Leadership Enablement Program',
            tech: 'LMS Design, Pulse Surveys, Cohort Workshops',
            date: '2024',
            link: '',
            description: 'Trained 38 first-time people managers on feedback and coaching; eNPS rose from +18 to +42 in two quarters.'
          }
        ],
        certifications: [
          {
            id: 'cert_hr_1',
            name: 'SHRM Certified Professional (SHRM-CP)',
            issuer: 'Society for Human Resource Management',
            year: '2024',
            credential: 'SHRM-2024-8812',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_hr_1', name: 'English', level: 'Fluent' },
          { id: 'lang_hr_2', name: 'Hindi', level: 'Professional' },
          { id: 'lang_hr_3', name: 'Tamil', level: 'Intermediate' }
        ],
        customSections: []
      }
    },
    {
      id: 'education',
      name: 'Education, Teaching & Academia',
      shortName: 'Education & Academia',
      icon: 'fa-graduation-cap',
      accent: '#059669',
      labels: {
        summary: 'Academic Profile',
        skills: 'Pedagogy & Research Competencies',
        experience: 'Teaching & Academic Positions',
        education: 'Academic Qualifications',
        projects: 'Publications & Research Projects',
        certifications: 'Eligibility, Fellowships & Certs',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Dr. Siddharth Mukherjee',
        jobTitle: 'e.g. Assistant Professor — Data Science / PGT Educator',
        summary: 'Educator and researcher with 7+ years delivering engaging STEM curricula, peer-reviewed publications, and student mentorship...',
        expTitle: 'Assistant Professor',
        expCompany: 'St. Xavier’s University',
        projName: 'Adaptive Assessment Framework for Undergraduate CS',
        projTech: 'LMS Design, LaTeX, SPSS, Python',
        certName: 'UGC-NET Qualified / CTET Certified',
        certIssuer: 'NTA / CBSE'
      },
      skillChips: [
        'Curriculum Design', 'Classroom Management', 'Differentiated Instruction',
        'Research Methodology', 'Academic Writing', 'Moodle / Google Classroom',
        'NEP 2020 Alignment', 'Student Mentorship', 'Grant Writing', 'LaTeX',
        'SPSS / R Analytics', 'Assessment & Rubrics', 'Public Speaking', 'Lab Supervision'
      ],
      skillCategories: ['Teaching & Pedagogy', 'Research & Publishing', 'Tools & LMS', 'Accreditation'],
      sample: {
        department: 'education',
        personal: {
          fullName: 'Siddharth Mukherjee',
          jobTitle: 'Assistant Professor & Curriculum Coordinator',
          email: 's.mukherjee@acadmail.edu.in',
          phone: '+91 98301 44512',
          location: 'Kolkata, West Bengal',
          linkedin: 'linkedin.com/in/siddharth-mukherjee-edu',
          github: '',
          portfolio: 'scholar.google.com',
          photo: '',
          photoVisible: true,
          photoShape: 'rounded'
        },
        summary: 'Passionate Educator and UGC-NET qualified Academic with 6+ years teaching undergraduate Computer Science & Applied Mathematics. Authored 5 peer-reviewed papers and achieved 4.8/5 average student feedback across blended and laboratory courses.',
        skills: ['Curriculum & Syllabus Design', 'Outcome-Based Education (OBE)', 'NAAC / NEP 2020 Documentation', 'Blended & LMS Teaching (Moodle)', 'Academic Research & Publishing', 'LaTeX & Reference Management', 'Statistical Analysis (R, Python)', 'Student Advising & Mentorship', 'Workshop Facilitation'],
        experience: [
          {
            id: 'exp_edu_1',
            title: 'Assistant Professor — Computer Applications',
            company: 'Heritage Institute of Technology',
            location: 'Kolkata, IN',
            startDate: 'Aug 2021',
            endDate: 'Present',
            bullets: [
              'Instructed 240+ annual undergraduates in Data Structures, Database Systems, and Applied Statistics with 94% course pass rate.',
              'Supervised 14 final-year capstone projects, resulting in 3 national conference publications.',
              'Coordinated department NAAC accreditation documentation and faculty development workshops.'
            ]
          },
          {
            id: 'exp_edu_2',
            title: 'Senior Lecturer & Lab Instructor',
            company: 'Eastern College of Science',
            location: 'Kolkata, IN',
            startDate: 'Jul 2018',
            endDate: 'Jul 2021',
            bullets: [
              'Developed interactive lab manuals and automated rubric grading templates via Google Classroom.',
              'Mentored competitive programming and science Olympiad student chapters.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_ed_1',
            degree: 'M.Sc. in Computer Science (Gold Medalist)',
            institution: 'Jadavpur University',
            location: 'Kolkata, IN',
            dateRange: '2016 – 2018',
            grade: '9.1 / 10 CGPA'
          }
        ],
        projects: [
          {
            id: 'prj_ed_1',
            title: 'Peer-Reviewed Journal: Adaptive Quiz Generation',
            tech: 'Springer Education Tech, Python, Item Response Theory',
            date: '2024',
            link: '',
            description: 'Published empirical study demonstrating 19% improvement in concept retention using adaptive spaced-repetition quizzes.'
          }
        ],
        certifications: [
          {
            id: 'cert_ed_1',
            name: 'UGC-NET (Computer Science & Applications)',
            issuer: 'National Testing Agency (NTA)',
            year: '2019',
            credential: 'NTA-NET-339104',
            note: 'Qualified for Assistant Professorship'
          }
        ],
        languages: [
          { id: 'lang_ed_1', name: 'English', level: 'Fluent' },
          { id: 'lang_ed_2', name: 'Bengali', level: 'Native' },
          { id: 'lang_ed_3', name: 'Hindi', level: 'Professional' }
        ],
        customSections: [
          {
            id: 'cs_ed_1',
            title: 'Awards & Honors',
            visible: true,
            items: [
              'Best Paper Award — International Conference on Computing & Pedagogy (2024).',
              'Excellence in Teaching Recognition, Heritage Institute (2023).'
            ]
          }
        ]
      }
    },
    {
      id: 'fresher',
      name: 'Fresher / Entry-Level',
      shortName: 'Fresher',
      icon: 'fa-sparkles',
      accent: '#0d9488',
      labels: {
        summary: 'Career Objective',
        skills: 'Core Skills',
        experience: 'Internships & Experience',
        education: 'Education',
        projects: 'Academic & Personal Projects',
        certifications: 'Certifications & Courses',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'e.g. Sneha Kulkarni',
        jobTitle: 'e.g. Graduate Trainee | Business & Tech Associate',
        summary: 'Motivated recent graduate with strong communication, analytical problem-solving, and hands-on internship experience seeking an entry-level role...',
        expTitle: 'Summer Intern — Operations & Analytics',
        expCompany: 'BrightPath Solutions',
        projName: 'Campus Event Registration Portal',
        projTech: 'HTML, CSS, Excel, Canva, Google Forms',
        certName: 'Google Digital Garage / Excel Essentials',
        certIssuer: 'Coursera / Google'
      },
      skillChips: [
        'Microsoft Excel', 'PowerPoint', 'Communication', 'Problem Solving',
        'Time Management', 'Team Collaboration', 'Data Analysis', 'SQL Basics',
        'Python Basics', 'HTML & CSS', 'Customer Service', 'Research', 'Canva', 'Adaptability'
      ],
      skillCategories: ['Technical Skills', 'Software & Tools', 'Soft Skills', 'Domain Knowledge'],
      sample: {
        department: 'fresher',
        personal: {
          fullName: 'Sneha Kulkarni',
          jobTitle: 'Final-Year Graduate | Aspiring Business Analyst',
          email: 'sneha.kulkarni@campusmail.in',
          phone: '+91 90123 45678',
          location: 'Pune, Maharashtra',
          linkedin: 'linkedin.com/in/sneha-kulkarni-grad',
          github: 'github.com/snehakulkarni',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'circle'
        },
        summary: 'Enthusiastic and detail-oriented graduate with hands-on internship experience in reporting, customer research, and spreadsheet automation. Eager to contribute strong analytical thinking, rapid learning ability, and collaborative energy to a growth-focused team.',
        skills: ['Microsoft Excel (Pivot Tables, VLOOKUP)', 'PowerPoint Presentations', 'SQL Fundamentals', 'Python Basics', 'Google Workspace', 'Data Visualization', 'Written & Verbal Communication', 'Team Collaboration', 'Stakeholder Coordination', 'Time Management'],
        experience: [
          {
            id: 'exp_fr_1',
            title: 'Summer Intern — Business Operations',
            company: 'QuickServe Digital Solutions',
            location: 'Pune, IN',
            startDate: '06/2025',
            endDate: '08/2025',
            bullets: [
              'Automated weekly customer feedback summaries using Excel Pivot Tables, saving the support team 6 hours/week.',
              'Conducted competitive pricing research across 12 regional vendors and presented findings to operations leadership.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_fr_1',
            degree: 'Bachelor of Science in Computer & Data Studies',
            institution: 'Fergusson College',
            location: 'Pune, IN',
            dateRange: '2022 – 2026',
            grade: 'CGPA: 8.7 / 10'
          }
        ],
        projects: [
          {
            id: 'prj_fr_1',
            title: 'Student Expense Tracker Dashboard',
            tech: 'Excel, SQLite, Google Charts',
            date: '2025',
            link: 'github.com/snehakulkarni/expense-tracker',
            description: 'Built a monthly budgeting tracker categorizing 500+ sample transactions with automated overspending alerts.'
          }
        ],
        certifications: [
          {
            id: 'cert_fr_1',
            name: 'Google Data Analytics Professional Certificate',
            issuer: 'Coursera / Google',
            year: '2025',
            credential: 'GDA-55190',
            note: 'Completed capstone case study'
          }
        ],
        languages: [
          { id: 'lang_fr_1', name: 'English', level: 'Fluent' },
          { id: 'lang_fr_2', name: 'Hindi', level: 'Native' },
          { id: 'lang_fr_3', name: 'Marathi', level: 'Native' }
        ],
        customSections: [
          {
            id: 'cs_fr_1',
            title: 'Additional Information',
            visible: true,
            items: [
              'Placement Cell Student Coordinator managing 15+ recruiter drives.',
              'Volunteer tutor at TeachForAll Weekend Literacy Club (2024–2025).'
            ]
          }
        ]
      }
    },
    {
      id: 'general',
      name: 'General / All-Purpose',
      shortName: 'General',
      icon: 'fa-file-lines',
      accent: '#059669',
      labels: {
        summary: 'Professional Summary',
        skills: 'Key Skills',
        experience: 'Work Experience',
        education: 'Education',
        projects: 'Projects & Highlights',
        certifications: 'Certifications & Training',
        languages: 'Languages'
      },
      placeholders: {
        fullName: 'Your Full Name',
        jobTitle: 'Your Target Job Title',
        summary: 'Write 2–3 simple lines about your background, strengths, and the type of role you are looking for...',
        expTitle: 'Job Title / Role',
        expCompany: 'Company / Organization Name',
        projName: 'Project or Achievement Title',
        projTech: 'Tools or Skills Used (Optional)',
        certName: 'Certificate or Course Name',
        certIssuer: 'Issuing Organization'
      },
      skillChips: [
        'Communication', 'Teamwork', 'Time Management', 'Problem Solving',
        'MS Office', 'Excel Basics', 'Customer Service', 'Organization',
        'Attention to Detail', 'Adaptability', 'Record Keeping', 'Multitasking',
        'Leadership', 'Planning'
      ],
      skillCategories: ['Core Skills', 'Office & Tools', 'Soft Skills', 'Other Strengths'],
      sample: {
        department: 'general',
        personal: {
          fullName: 'Your Full Name',
          jobTitle: 'Target Job Title',
          email: 'your.email@example.com',
          phone: '+91 98765 43210',
          location: 'City, State, India',
          linkedin: '',
          github: '',
          portfolio: '',
          photo: '',
          photoVisible: true,
          photoShape: 'circle'
        },
        summary: 'Dedicated and reliable professional with strong communication, teamwork, and problem-solving skills. Looking to contribute consistent quality, quick learning, and positive energy to a supportive team and grow with the organization.',
        skills: [
          'Communication', 'Teamwork', 'Time Management', 'Problem Solving',
          'MS Office (Word, Excel)', 'Customer Service', 'Attention to Detail',
          'Adaptability', 'Record Keeping', 'Planning & Organization'
        ],
        experience: [
          {
            id: 'exp_gen_1',
            title: 'Job Title / Role',
            company: 'Company / Organization Name',
            location: 'City, State',
            dateRange: '2022 – Present',
            bullets: [
              'Handled daily responsibilities accurately and met team deadlines consistently.',
              'Coordinated with colleagues and customers to resolve issues quickly and improve satisfaction.'
            ]
          }
        ],
        education: [
          {
            id: 'edu_gen_1',
            degree: 'Degree / Diploma / High School',
            institution: 'College / School Name',
            location: 'City, State',
            dateRange: '2019 – 2022',
            grade: 'Score: XX% / CGPA'
          }
        ],
        projects: [
          {
            id: 'prj_gen_1',
            title: 'Key Achievement / Project Title',
            tech: '',
            date: '2024',
            link: '',
            description: 'Briefly describe an achievement, initiative, or activity you are proud of and the result it delivered.'
          }
        ],
        certifications: [
          {
            id: 'cert_gen_1',
            name: 'Certificate / Training Name',
            issuer: 'Organization / Institute Name',
            year: '2024',
            credential: '',
            note: ''
          }
        ],
        languages: [
          { id: 'lang_gen_1', name: 'English', level: 'Professional' },
          { id: 'lang_gen_2', name: 'Hindi', level: 'Native' }
        ],
        customSections: [
          {
            id: 'cs_gen_1',
            title: 'Additional Information',
            visible: true,
            items: [
              'Available to join immediately; comfortable working independently or in a team.',
              'I hereby declare that the information provided above is true to the best of my knowledge.'
            ]
          }
        ]
      }
    }
  ];

  const SAMPLE_3PAGE = {
    department: 'it',
    personal: {
      fullName: 'Vikramaditya Nair',
      jobTitle: 'Principal Software Architect & Engineering Leader',
      email: 'vikram.nair@example.com',
      phone: '+91 98450 22319',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/vikramnair-arch',
      github: 'github.com/vikramnair-dev',
      portfolio: 'vikramnair.dev',
      photo: '',
      photoVisible: true,
      photoShape: 'circle'
    },
    summary: 'Principal Software Architect with 12+ years designing cloud-native SaaS platforms, distributed payment pipelines, and high-availability APIs serving 18M+ monthly active users. Led cross-functional engineering teams of 30+ developers across Bengaluru and remote hubs, cutting infrastructure costs by 42% while maintaining 99.99% uptime.',
    skillMode: 'grouped',
    skillGroups: [
      { id: 'sg3_1', category: 'Frontend', items: ['React', 'Next.js', 'TypeScript', 'Redux Toolkit', 'Tailwind CSS', 'WebSockets', 'HTML5', 'CSS3'] },
      { id: 'sg3_2', category: 'Backend & APIs', items: ['Node.js', 'Express.js', 'Python', 'FastAPI', 'Go', 'Java', 'Spring Boot', 'GraphQL', 'REST APIs', 'gRPC'] },
      { id: 'sg3_3', category: 'Databases & Caching', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'ClickHouse', 'DynamoDB', 'Prisma'] },
      { id: 'sg3_4', category: 'Cloud & DevOps', items: ['AWS (EKS, Lambda, S3, RDS)', 'Google Cloud', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'CI/CD', 'Nginx'] },
      { id: 'sg3_5', category: 'Architecture & Security', items: ['Microservices', 'Event-Driven Systems', 'Apache Kafka', 'RabbitMQ', 'OAuth 2.0', 'JWT', 'System Design', 'SOC 2 Compliance'] },
      { id: 'sg3_6', category: 'Observability & Leadership', items: ['Prometheus', 'Grafana', 'OpenTelemetry', 'Datadog', 'Agile / Scrum', 'Technical Mentoring', 'RFC Reviews', 'FinOps'] }
    ],
    skills: [
      'React', 'Next.js', 'TypeScript', 'Node.js', 'Python', 'Go', 'Java', 'PostgreSQL', 'MongoDB', 'Redis',
      'Elasticsearch', 'Apache Kafka', 'AWS', 'Google Cloud', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD',
      'GraphQL', 'REST APIs', 'Microservices', 'System Design', 'OAuth 2.0', 'Prometheus', 'Grafana', 'Agile'
    ],
    experience: [
      {
        id: 'exp3_1',
        title: 'Principal Software Architect',
        company: 'FinPulse Cloud Technologies',
        location: 'Bengaluru, India',
        startDate: 'Jan 2022',
        endDate: 'Present',
        bullets: [
          'Architected a multi-region payment orchestration platform handling 4,500+ transactions per second with 99.99% uptime and zero data loss during regional failover drills.',
          'Directed 4 product engineering squads (32 engineers) across India and Singapore, establishing architecture RFC governance, automated canary rollouts, and SRE error budgets.',
          'Led AWS EKS migration to spot-instance auto-scaling and Graviton processors, reducing annual cloud spend by $1.4M (42%) while cutting p95 API latency from 420ms to 118ms.',
          'Designed an idempotent webhook delivery engine backed by Apache Kafka and PostgreSQL, processing 28M+ daily merchant callbacks with sub-second retries.',
          'Championed SOC 2 Type II security readiness, integrating centralized secrets management, automated SAST pipelines, and zero-trust service mesh authentication.'
        ]
      },
      {
        id: 'exp3_2',
        title: 'Staff Software Engineer',
        company: 'BharatCommerce Labs',
        location: 'Bengaluru, India',
        startDate: 'May 2019',
        endDate: 'Dec 2021',
        bullets: [
          'Spearheaded decomposition of a monolithic checkout service into 9 resilient Node.js and Go microservices supporting 6M+ peak festival-season orders per day.',
          'Built a real-time inventory reservation engine using Redis Lua scripts and optimistic locking, eliminating 98% of overselling incidents during flash sales.',
          'Reduced CI/CD deployment lead time from 48 minutes to 7 minutes by redesigning Docker layer caching, parallel Jest suites, and GitHub Actions workflows.',
          'Mentored 12 senior engineers through weekly system-design clinics, resulting in 5 internal promotions within 18 months.'
        ]
      },
      {
        id: 'exp3_3',
        title: 'Senior Full-Stack Engineer',
        company: 'MetricFlow Analytics',
        location: 'Hyderabad, India',
        startDate: 'Jul 2016',
        endDate: 'Apr 2019',
        bullets: [
          'Engineered interactive React and TypeScript BI dashboards visualizing 200M+ daily clickstream events with sub-2-second filter response times using ClickHouse.',
          'Designed role-based access control (RBAC) and single sign-on (SAML 2.0 / OAuth 2.0) for 450+ enterprise customer workspaces.',
          'Improved frontend Lighthouse performance score from 58 to 94 via code splitting, route prefetching, and memoized virtualized tables.',
          'Automated nightly ETL validation jobs in Python, catching schema drift early and reducing customer-reported data issues by 76%.'
        ]
      },
      {
        id: 'exp3_4',
        title: 'Software Engineer',
        company: 'Zenith Digital Systems',
        location: 'Pune, India',
        startDate: 'Aug 2014',
        endDate: 'Jun 2016',
        bullets: [
          'Developed RESTful banking APIs in Java Spring Boot and PostgreSQL serving 1.2M+ retail mobile app users with strict audit logging.',
          'Implemented automated unit and integration test suites using JUnit and Mockito, lifting code coverage from 41% to 84%.',
          'Partnered with QA and DevOps teams to standardize Linux container builds and zero-downtime blue-green production releases.'
        ]
      },
      {
        id: 'exp3_5',
        title: 'Associate Software Developer',
        company: 'InfoBridge Solutions',
        location: 'Kochi, India',
        startDate: 'Jun 2012',
        endDate: 'Jul 2014',
        bullets: [
          'Built responsive internal HR and payroll web portals using JavaScript, HTML5, CSS3, and MySQL for 2,400+ enterprise employees.',
          'Optimized complex SQL reporting queries by adding composite indexes, cutting monthly payroll export runtime from 25 minutes to under 90 seconds.',
          'Collaborated with business analysts to translate requirements into sprint deliverables across 18 consecutive on-time releases.'
        ]
      }
    ],
    projects: [
      {
        id: 'prj3_1',
        title: 'PulseMesh — Open-Source Distributed Tracing Toolkit',
        techStack: 'Go, OpenTelemetry, ClickHouse, React',
        link: 'github.com/vikramnair-dev/pulsemesh',
        dateRange: '2023 – Present',
        description: 'Lightweight self-hosted observability toolkit with 3,800+ GitHub stars, adopted by 40+ startups to trace microservice latency and reduce Datadog billing by 60%.'
      },
      {
        id: 'prj3_2',
        title: 'PayGuard — Real-Time Fraud Scoring Engine',
        techStack: 'Python, FastAPI, Redis, Apache Kafka',
        link: 'github.com/vikramnair-dev/payguard',
        dateRange: '2021 – 2022',
        description: 'Streaming anomaly-detection service evaluating payment signals in under 15ms p99, flagging suspicious velocity patterns and cutting chargebacks by 31%.'
      },
      {
        id: 'prj3_3',
        title: 'SchemaDiff CLI — Automated PostgreSQL Migration Safety Tool',
        techStack: 'TypeScript, Node.js, PostgreSQL',
        link: 'github.com/vikramnair-dev/schemadiff',
        dateRange: '2020',
        description: 'CI plugin that detects table-locking SQL migrations before merge, preventing production downtime across 120+ repositories with 22,000+ monthly npm downloads.'
      },
      {
        id: 'prj3_4',
        title: 'CloudCost Lens — Multi-Account AWS FinOps Dashboard',
        techStack: 'Next.js, AWS SDK, Tailwind CSS',
        link: 'vikramnair.dev/cloudcost',
        dateRange: '2019',
        description: 'Automated idle-resource detector highlighting unused EBS volumes, unattached IPs, and oversized RDS instances, uncovering 28% average savings in audits.'
      }
    ],
    education: [
      {
        id: 'edu3_1',
        degree: 'M.Tech in Computer Science & Distributed Systems',
        institution: 'Indian Institute of Technology (IIT) Madras',
        location: 'Chennai, India',
        dateRange: '2010 – 2012',
        grade: 'CGPA: 9.1 / 10'
      },
      {
        id: 'edu3_2',
        degree: 'B.Tech in Computer Science & Engineering',
        institution: 'National Institute of Technology (NIT) Calicut',
        location: 'Kozhikode, India',
        dateRange: '2006 – 2010',
        grade: 'CGPA: 8.8 / 10 (First Class with Distinction)'
      }
    ],
    certifications: [
      { id: 'cert3_1', name: 'AWS Certified Solutions Architect – Professional', issuer: 'Amazon Web Services', year: '2025', credential: 'AWS-SAP-88421', note: 'Valid through 2028' },
      { id: 'cert3_2', name: 'Certified Kubernetes Administrator (CKA)', issuer: 'Cloud Native Computing Foundation', year: '2024', credential: 'LF-CKA-55109', note: 'Production cluster security & operations' },
      { id: 'cert3_3', name: 'Google Cloud Professional Cloud Architect', issuer: 'Google Cloud', year: '2023', credential: 'GCP-PCA-99214', note: 'Multi-cloud hybrid networking' },
      { id: 'cert3_4', name: 'HashiCorp Certified: Terraform Associate', issuer: 'HashiCorp', year: '2022', credential: 'HCP-TF-33018', note: 'Infrastructure as Code automation' },
      { id: 'cert3_5', name: 'Certified Information Systems Security Professional (CISSP)', issuer: 'ISC2', year: '2021', credential: 'ISC2-77412', note: 'Enterprise application security' }
    ],
    languages: [
      { id: 'lang3_1', name: 'English', level: 'Fluent' },
      { id: 'lang3_2', name: 'Malayalam', level: 'Native' },
      { id: 'lang3_3', name: 'Hindi', level: 'Professional' }
    ],
    customSections: [
      {
        id: 'cs3_pub',
        title: 'Publications & Technical Articles',
        visible: true,
        items: [
          'Designing Zero-Downtime Payment Ledgers at Scale — IEEE Cloud Engineering Symposium (2024).',
          'Practical Backpressure Patterns for Kafka & Node.js Microservices — Engineering Journal, 85K+ reads (2023).',
          'Cutting Kubernetes Egress & Compute Bills Without Losing Reliability — Medium Technical Digest (2022).'
        ]
      },
      {
        id: 'cs3_awd',
        title: 'Awards & Recognition',
        visible: true,
        items: [
          'Engineering Excellence Award — FinPulse Cloud Technologies (2024) for leading $1.4M cloud optimization.',
          'Top 100 Open-Source Maintainers in India — DevIndia Community Spotlight (2023).',
          'Innovator of the Year — BharatCommerce Labs (2021) for peak festival flash-sale architecture.'
        ]
      },
      {
        id: 'cs3_pat',
        title: 'Patents & Open Source',
        visible: true,
        items: [
          'Co-Inventor (Pending): Adaptive Idempotent Retry Routing Across Multi-Region Payment Gateways (IN-2024-04118).',
          'Core Contributor to OpenTelemetry JS Instrumentation and Redis Connection Pool diagnostics.'
        ]
      },
      {
        id: 'cs3_spk',
        title: 'Conferences & Speaking',
        visible: true,
        items: [
          'Keynote Speaker, CloudScale India Summit (2025): "Resilient Event-Driven Payments Under 5K TPS".',
          'Workshop Instructor, GopherCon & JSConf India (2023–2024): Hands-on Distributed Tracing with OpenTelemetry.',
          'Guest Lecturer, IIT Madras Alumni Tech Forum (2022–Present): Annual System Design Masterclass for 300+ students.'
        ]
      }
    ],
    sectionOrder: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages', 'cs3_pub', 'cs3_awd', 'cs3_pat', 'cs3_spk']
  };

  function getDepartment(id) {
    return DEPARTMENTS.find(function (d) { return d.id === id; }) || DEPARTMENTS[0];
  }

  global.RC.departments = {
    LIST: DEPARTMENTS,
    SAMPLE_3PAGE: SAMPLE_3PAGE,
    getById: getDepartment,
    emptyResume: emptyResume
  };
})(window);
