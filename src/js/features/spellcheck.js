/**
 * AwsmResume — Client-Side Resume Spell & Proofread Checker
 * ------------------------------------------------------------------
 * Scans resume prose for:
 *  1. Common resume & professional spelling mistakes (160+ mappings)
 *  2. Email domain typos (gmial.com, gmai.com, yaho.com, outlok.com...)
 *  3. Repeated consecutive words ("the the", "and and")
 *  4. Double spaces & lowercase bullet/summary starts
 * Preserves capitalization when applying 1-click Fix / Fix All.
 * Skips URLs, credentials, person names, and known tech/academia acronyms.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  // Common resume & English spelling mistakes: wrong -> suggested correction
  const TYPO_MAP = {
    // High-frequency typos
    teh: 'the', hte: 'the', adn: 'and', nad: 'and', waht: 'what', wih: 'with', wiht: 'with',
    taht: 'that', foor: 'for', fro: 'for', thier: 'their', ther: 'their',
    recieve: 'receive', recieved: 'received', recieveing: 'receiving', reciept: 'receipt',
    acheive: 'achieve', acheived: 'achieved', acheiving: 'achieving', acheivement: 'achievement',
    achive: 'achieve', achived: 'achieved', achivement: 'achievement', achivements: 'achievements',
    proffesional: 'professional', profesional: 'professional', proffessional: 'professional',
    professonal: 'professional', profssional: 'professional',
    experiance: 'experience', exprience: 'experience', experince: 'experience', experiances: 'experiences',
    exprince: 'experience', expereince: 'experience',
    managment: 'management', mangement: 'management', managemnt: 'management', mananger: 'manager',
    manger: 'manager', mangager: 'manager', mananging: 'managing',
    devlopment: 'development', developement: 'development', devloped: 'developed', devloper: 'developer',
    developr: 'developer', developmnt: 'development',
    enginner: 'engineer', enginer: 'engineer', engineeing: 'engineering', enginering: 'engineering',
    softwere: 'software', sofware: 'software', softwre: 'software',
    analyis: 'analysis', anaysis: 'analysis', analyist: 'analyst', anayst: 'analyst', analitics: 'analytics',
    responsibilty: 'responsibility', responsiblity: 'responsibility', responsiblities: 'responsibilities',
    responsibilitiese: 'responsibilities', responsble: 'responsible', responisble: 'responsible',
    communcation: 'communication', comunication: 'communication', communicaton: 'communication',
    comunications: 'communications', communicat: 'communicate',
    colloboration: 'collaboration', colaboration: 'collaboration', collabration: 'collaboration',
    collaboratve: 'collaborative', colaborative: 'collaborative',
    enviroment: 'environment', environement: 'environment', enviornment: 'environment',
    sucess: 'success', sucessful: 'successful', succesful: 'successful', successfull: 'successful',
    sucessfully: 'successfully', succesfuly: 'successfully',
    implementaion: 'implementation', implentation: 'implementation', implmented: 'implemented',
    impemented: 'implemented', impliment: 'implement', implimented: 'implemented',
    optmized: 'optimized', optimzed: 'optimized', optimizaton: 'optimization', optmization: 'optimization',
    maintainance: 'maintenance', maintanance: 'maintenance', maintenence: 'maintenance',
    performace: 'performance', perfomance: 'performance', preformace: 'performance', perfromance: 'performance',
    independant: 'independent', independantly: 'independently',
    guidence: 'guidance', guidnce: 'guidance',
    knowlege: 'knowledge', knowledege: 'knowledge', knwoledge: 'knowledge',
    excelent: 'excellent', excellant: 'excellent', exellent: 'excellent',
    strenghts: 'strengths', strenght: 'strength',
    organzation: 'organization', orgnization: 'organization', organisaton: 'organization',
    organzational: 'organizational',
    coordinaton: 'coordination', cordinated: 'coordinated', cordinating: 'coordinating',
    coordinater: 'coordinator',
    refernce: 'reference', refernces: 'references', refrence: 'reference',
    avalable: 'available', availble: 'available', availabilty: 'availability',
    certficate: 'certificate', certficates: 'certificates', certifcation: 'certification',
    certificationss: 'certifications', certfied: 'certified', certifed: 'certified',
    langauge: 'language', langauges: 'languages', languge: 'language', languges: 'languages',
    eduction: 'education', educaton: 'education', eductaional: 'educational',
    sumary: 'summary', summery: 'summary', summry: 'summary',
    skils: 'skills', skillls: 'skills', skiils: 'skills',
    acounting: 'accounting', accouting: 'accounting', accountng: 'accounting',
    finacial: 'financial', finanacial: 'financial', finace: 'finance',
    markting: 'marketing', marketng: 'marketing', markteting: 'marketing',
    hospitel: 'hospital', hosptial: 'hospital',
    nursng: 'nursing', nusring: 'nursing',
    taching: 'teaching', teacing: 'teaching',
    goverment: 'government', govenment: 'government', governmnt: 'government',
    univercity: 'university', unversity: 'university', univsersity: 'university',
    bachelar: 'bachelor', bachleor: 'bachelor', bacholor: 'bachelor',
    intership: 'internship', internhip: 'internship', intrenship: 'internship',
    bussiness: 'business', busness: 'business', buisness: 'business', busines: 'business',
    definately: 'definitely', definetly: 'definitely', definitly: 'definitely',
    seperate: 'separate', seperated: 'separated', seperatly: 'separately',
    occured: 'occurred', occurence: 'occurrence',
    untill: 'until', alway: 'always', beacuse: 'because', becuase: 'because',
    beleive: 'believe', belive: 'believe',
    calender: 'calendar',
    catagory: 'category',
    challange: 'challenge', challanges: 'challenges',
    cheif: 'chief',
    colleage: 'colleague',
    commited: 'committed', committment: 'commitment',
    compatability: 'compatibility',
    competative: 'competitive',
    compleated: 'completed', complted: 'completed',
    consistant: 'consistent', consistantly: 'consistently',
    consultent: 'consultant',
    continous: 'continuous', continously: 'continuously',
    costumer: 'customer', custmer: 'customer', customr: 'customer',
    critial: 'critical',
    curriculam: 'curriculum', curiculum: 'curriculum',
    databse: 'database', databses: 'databases',
    decison: 'decision', decisons: 'decisions',
    dedicted: 'dedicated', dedicatd: 'dedicated',
    deliever: 'deliver', delievery: 'delivery', delivred: 'delivered',
    departement: 'department', depratment: 'department',
    desing: 'design', desigend: 'designed', desinger: 'designer',
    detaild: 'detailed', detials: 'details',
    diffrent: 'different',
    directer: 'director',
    documntation: 'documentation', documentaton: 'documentation',
    effeciency: 'efficiency', effecient: 'efficient', efficent: 'efficient',
    emplyee: 'employee', employess: 'employees',
    enigneer: 'engineer',
    ensur: 'ensure', ensurd: 'ensured',
    excelence: 'excellence',
    excecutive: 'executive', executve: 'executive',
    familar: 'familiar',
    fianl: 'final',
    flexable: 'flexible',
    forcast: 'forecast', forcasting: 'forecasting',
    fresherz: 'fresher',
    fuctional: 'functional', functonal: 'functional',
    futher: 'further',
    genrated: 'generated', generatd: 'generated',
    grouth: 'growth',
    improvment: 'improvement', improvments: 'improvements', improvd: 'improved',
    increasd: 'increased', increse: 'increase',
    infomation: 'information', informaton: 'information',
    initative: 'initiative', intiative: 'initiative',
    inovation: 'innovation', inovative: 'innovative',
    integratd: 'integrated', integraton: 'integration',
    intrested: 'interested',
    leadship: 'leadership', leardership: 'leadership',
    learing: 'learning', lerning: 'learning',
    liason: 'liaison',
    manging: 'managing',
    manufaturing: 'manufacturing',
    mesure: 'measure', mesurable: 'measurable',
    migratedd: 'migrated',
    moniter: 'monitor', monitering: 'monitoring',
    negotiaton: 'negotiation',
    netwrok: 'network',
    objecive: 'objective',
    operatons: 'operations', opertion: 'operation',
    oppertunity: 'opportunity', oportunity: 'opportunity',
    outstandng: 'outstanding',
    particpate: 'participate', particpated: 'participated',
    pasword: 'password',
    planing: 'planning',
    posistion: 'position', postion: 'position',
    preformance: 'performance',
    preparaton: 'preparation',
    presentaton: 'presentation',
    priortize: 'prioritize',
    problemz: 'problems',
    proces: 'process', proccess: 'process', proceses: 'processes',
    productvity: 'productivity',
    profesionalism: 'professionalism',
    programing: 'programming', progamming: 'programming',
    projct: 'project', projcts: 'projects',
    proficent: 'proficient', proficency: 'proficiency',
    qualifcation: 'qualification', qualifcations: 'qualifications',
    qualitty: 'quality',
    quaterly: 'quarterly',
    recomand: 'recommend', reccomend: 'recommend', recomend: 'recommend',
    reducd: 'reduced', reducton: 'reduction',
    relevnt: 'relevant', relevent: 'relevant',
    reliablity: 'reliability',
    reportng: 'reporting',
    requirment: 'requirement', requirments: 'requirements',
    resarch: 'research', reasearch: 'research',
    resolvd: 'resolved', resoluton: 'resolution',
    resturant: 'restaurant',
    reveneu: 'revenue',
    reviewd: 'reviewed',
    schedualing: 'scheduling', scedule: 'schedule',
    secuity: 'security', securty: 'security',
    servic: 'service', servcies: 'services',
    signficant: 'significant', signifcant: 'significant',
    similiar: 'similar',
    soluton: 'solution', solutons: 'solutions',
    specalist: 'specialist', speclialist: 'specialist',
    startegy: 'strategy', stratgy: 'strategy', stratgic: 'strategic',
    strcutured: 'structured',
    studnt: 'student',
    suport: 'support', suppot: 'support',
    sytem: 'system', sytems: 'systems',
    teamwrk: 'teamwork',
    techincal: 'technical', technial: 'technical', techinal: 'technical',
    technlogy: 'technology', technolgies: 'technologies',
    trianing: 'training', trainig: 'training',
    troublshooting: 'troubleshooting',
    updted: 'updated',
    usabilty: 'usability',
    utilze: 'utilize', utilzed: 'utilized',
    varient: 'variant',
    verifed: 'verified',
    webiste: 'website', websit: 'website',
    workflw: 'workflow', workflws: 'workflows',
    writting: 'writing'
  };

  // Common email domain typos
  const EMAIL_DOMAIN_TYPOS = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yhoo.com': 'yahoo.com',
    'yahho.com': 'yahoo.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'hotmial.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',
    'iclud.com': 'icloud.com'
  };

  const ignoredWords = new Set();

  function matchCase(original, suggestion) {
    if (!original || !suggestion) return suggestion;
    if (original === original.toUpperCase() && original.length > 1) {
      return suggestion.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase()) {
      return suggestion[0].toUpperCase() + suggestion.slice(1);
    }
    return suggestion;
  }

  function scanText(text, fieldLabel, ref) {
    const issues = [];
    if (!text || !String(text).trim()) return issues;
    const str = String(text);

    // 1. Check spelling mistakes (skip URLs & email addresses)
    const tokenRe = /\b[A-Za-z]{3,}\b/g;
    let m;
    while ((m = tokenRe.exec(str)) !== null) {
      const word = m[0];
      const lower = word.toLowerCase();
      if (ignoredWords.has(lower)) continue;
      // Skip if part of a URL/email token
      const prevCh = str[m.index - 1] || '';
      const nextCh = str[m.index + word.length] || '';
      if (prevCh === '@' || prevCh === '/' || nextCh === '@' || nextCh === '.') {
        // Still allow word before period if it's sentence-ending period (followed by space or end)
        const afterPeriod = str[m.index + word.length + 1] || '';
        if (nextCh === '.' && afterPeriod && /\w/.test(afterPeriod)) continue;
        if (prevCh === '@' || prevCh === '/' || nextCh === '@') continue;
      }
      if (Object.prototype.hasOwnProperty.call(TYPO_MAP, lower)) {
        const replacement = matchCase(word, TYPO_MAP[lower]);
        issues.push({
          id: 'sp_' + issues.length + '_' + m.index + '_' + lower,
          kind: 'spelling',
          severity: 'error',
          fieldLabel: fieldLabel,
          wrong: word,
          suggestion: replacement,
          message: 'Spelling mistake: "' + word + '" → "' + replacement + '"',
          ref: ref
        });
      }
    }

    // 2. Check repeated consecutive words ("the the", "and and")
    // Skip legitimate proper-noun place/college names (e.g. "Budge Budge", "Dum Dum", "Bora Bora") & valid grammar ("had had")
    const LEGIT_REPEATED_WORDS = new Set(['budge', 'dum', 'bora', 'walla', 'pago', 'daman', 'kutch', 'kochi', 'had', 'that']);
    const isProperNounField = Boolean(ref && (ref.field === 'institution' || ref.field === 'company' || ref.field === 'location' || ref.field === 'issuer'));
    const dupRe = /\b([A-Za-z]{2,})\s+\1\b/gi;
    while ((m = dupRe.exec(str)) !== null) {
      const pair = m[0];
      const single = m[1];
      const singleLower = single.toLowerCase();
      if (ignoredWords.has('__dup_' + pair.toLowerCase())) continue;
      if (LEGIT_REPEATED_WORDS.has(singleLower)) continue;
      const parts = pair.split(/\s+/);
      if (isProperNounField && parts.length === 2 && /^[A-Z]/.test(parts[0]) && /^[A-Z]/.test(parts[1])) continue;
      issues.push({
        id: 'dup_' + m.index + '_' + singleLower,
        kind: 'repeat',
        severity: 'warning',
        fieldLabel: fieldLabel,
        wrong: pair,
        suggestion: single,
        message: 'Repeated word: "' + pair + '" → "' + single + '"',
        ref: ref
      });
    }

    // 3. Check double spaces inside text
    if (/[^\s]  +[^\s]/.test(str)) {
      issues.push({
        id: 'ws_' + fieldLabel,
        kind: 'spacing',
        severity: 'info',
        fieldLabel: fieldLabel,
        wrong: '  ',
        suggestion: ' ',
        message: 'Extra double spaces detected.',
        ref: ref
      });
    }

    // 4. Lowercase sentence start (for summary, bullets, descriptions)
    if (ref.checkCapital && /^[a-z]/.test(str.trim())) {
      const firstWord = str.trim().split(/\s+/)[0];
      if (firstWord && firstWord.length > 1 && firstWord.indexOf('.') === -1 && !/^iOS$|^eBay$|^iPhone$|^macOS$|^npm$|^k8s$/i.test(firstWord)) {
        const cap = firstWord[0].toUpperCase() + firstWord.slice(1);
        issues.push({
          id: 'cap_' + fieldLabel,
          kind: 'capital',
          severity: 'info',
          fieldLabel: fieldLabel,
          wrong: firstWord,
          suggestion: cap,
          message: 'Consider capitalizing start: "' + firstWord + '" → "' + cap + '"',
          ref: ref
        });
      }
    }

    return issues;
  }

  function scanResume(resume) {
    const issues = [];
    if (!resume) return issues;

    // Personal (skip fullName to avoid flagging valid names; check jobTitle + email domain)
    const p = resume.personal || {};
    if (p.jobTitle) {
      scanText(p.jobTitle, 'Target Job Title', { path: 'personal.jobTitle' }).forEach(function (x) { issues.push(x); });
    }
    if (p.email && p.email.indexOf('@') !== -1) {
      const domain = p.email.split('@')[1].trim().toLowerCase();
      if (Object.prototype.hasOwnProperty.call(EMAIL_DOMAIN_TYPOS, domain)) {
        const fixed = p.email.split('@')[0] + '@' + EMAIL_DOMAIN_TYPOS[domain];
        issues.push({
          id: 'email_domain',
          kind: 'email',
          severity: 'error',
          fieldLabel: 'Email',
          wrong: p.email,
          suggestion: fixed,
          message: 'Possible email typo: "' + p.email + '" → "' + fixed + '"',
          ref: { path: 'personal.email' }
        });
      }
    }

    // Summary
    if (resume.summary) {
      scanText(resume.summary, 'Summary', { path: 'summary', checkCapital: true }).forEach(function (x) { issues.push(x); });
    }

    // Skills (flat list or categorized groups)
    if (resume.skillMode === 'grouped' && resume.skillGroups && resume.skillGroups.length) {
      resume.skillGroups.forEach(function (g, i) {
        if (g.category) scanText(g.category, 'Skill Category #' + (i + 1), { path: 'skillGroups', index: i, field: 'category' }).forEach(function (x) { issues.push(x); });
        (g.items || []).forEach(function (it, j) {
          if (it) scanText(it, (g.category || ('Category #' + (i + 1))) + ' Skill', { path: 'skillGroups', index: i, field: 'items', subIndex: j }).forEach(function (x) { issues.push(x); });
        });
      });
    } else {
      (resume.skills || []).forEach(function (sk, i) {
        scanText(sk, 'Skill #' + (i + 1), { path: 'skills', index: i }).forEach(function (x) { issues.push(x); });
      });
    }

    // Experience
    (resume.experience || []).forEach(function (exp, i) {
      const lbl = 'Experience #' + (i + 1);
      if (exp.title) scanText(exp.title, lbl + ' (Title)', { path: 'experience', index: i, field: 'title' }).forEach(function (x) { issues.push(x); });
      (exp.bullets || []).forEach(function (b, j) {
        if (b && b.trim()) {
          scanText(b, lbl + ' Bullet ' + (j + 1), { path: 'experience', index: i, field: 'bullets', subIndex: j, checkCapital: true }).forEach(function (x) { issues.push(x); });
        }
      });
    });

    // Education
    (resume.education || []).forEach(function (ed, i) {
      const lbl = 'Education #' + (i + 1);
      if (ed.degree) scanText(ed.degree, lbl + ' (Degree)', { path: 'education', index: i, field: 'degree' }).forEach(function (x) { issues.push(x); });
      if (ed.institution) scanText(ed.institution, lbl + ' (Institution)', { path: 'education', index: i, field: 'institution' }).forEach(function (x) { issues.push(x); });
    });

    // Projects
    (resume.projects || []).forEach(function (pr, i) {
      const lbl = 'Project #' + (i + 1);
      if (pr.title) scanText(pr.title, lbl + ' (Title)', { path: 'projects', index: i, field: 'title' }).forEach(function (x) { issues.push(x); });
      if (pr.description) scanText(pr.description, lbl + ' (Description)', { path: 'projects', index: i, field: 'description', checkCapital: true }).forEach(function (x) { issues.push(x); });
    });

    // Certifications
    (resume.certifications || []).forEach(function (c, i) {
      const lbl = 'Certification #' + (i + 1);
      if (c.name) scanText(c.name, lbl + ' (Name)', { path: 'certifications', index: i, field: 'name' }).forEach(function (x) { issues.push(x); });
      if (c.note) scanText(c.note, lbl + ' (Note)', { path: 'certifications', index: i, field: 'note' }).forEach(function (x) { issues.push(x); });
    });

    // Custom Sections
    (resume.customSections || []).forEach(function (cs, i) {
      const lbl = cs.title || ('Custom Section #' + (i + 1));
      if (cs.title) scanText(cs.title, lbl + ' (Heading)', { path: 'customSections', index: i, field: 'title' }).forEach(function (x) { issues.push(x); });
      (cs.items || []).forEach(function (it, j) {
        if (it && it.trim()) {
          scanText(it, lbl + ' Item ' + (j + 1), { path: 'customSections', index: i, field: 'items', subIndex: j, checkCapital: true }).forEach(function (x) { issues.push(x); });
        }
      });
    });

    return issues;
  }

  function replaceInString(str, issue) {
    if (!str) return str;
    if (issue.kind === 'email') return issue.suggestion;
    if (issue.kind === 'spacing') return String(str).replace(/  +/g, ' ');
    if (issue.kind === 'capital') {
      const re = new RegExp('^(\\s*)' + escapeRegex(issue.wrong));
      return String(str).replace(re, '$1' + issue.suggestion);
    }
    if (issue.kind === 'repeat') {
      const re = new RegExp('\\b' + escapeRegex(issue.wrong) + '\\b', 'i');
      return String(str).replace(re, issue.suggestion);
    }
    const re = new RegExp('\\b' + escapeRegex(issue.wrong) + '\\b');
    return String(str).replace(re, issue.suggestion);
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function applyFix(resume, issue) {
    const ref = issue.ref;
    if (!ref || !resume) return false;
    if (ref.path === 'personal.jobTitle') {
      resume.personal.jobTitle = replaceInString(resume.personal.jobTitle, issue);
      return true;
    }
    if (ref.path === 'personal.email') {
      resume.personal.email = replaceInString(resume.personal.email, issue);
      return true;
    }
    if (ref.path === 'summary') {
      resume.summary = replaceInString(resume.summary, issue);
      return true;
    }
    if (ref.path === 'skills') {
      resume.skills[ref.index] = replaceInString(resume.skills[ref.index], issue);
      return true;
    }
    if (ref.path === 'skillGroups' && ref.field === 'category') {
      resume.skillGroups[ref.index].category = replaceInString(resume.skillGroups[ref.index].category, issue);
      return true;
    }
    if (ref.path === 'skillGroups' && ref.field === 'items') {
      resume.skillGroups[ref.index].items[ref.subIndex] = replaceInString(resume.skillGroups[ref.index].items[ref.subIndex], issue);
      return true;
    }
    if (ref.field === 'bullets' || ref.field === 'items') {
      resume[ref.path][ref.index][ref.field][ref.subIndex] = replaceInString(resume[ref.path][ref.index][ref.field][ref.subIndex], issue);
      return true;
    }
    if (ref.path && ref.index !== undefined && ref.field) {
      resume[ref.path][ref.index][ref.field] = replaceInString(resume[ref.path][ref.index][ref.field], issue);
      return true;
    }
    return false;
  }

  function ignoreIssue(issue) {
    if (!issue) return;
    if (issue.kind === 'repeat') {
      ignoredWords.add('__dup_' + issue.wrong.toLowerCase());
    } else if (issue.kind === 'spelling') {
      ignoredWords.add(issue.wrong.toLowerCase());
    }
  }

  global.RC.spellcheck = {
    scanResume: scanResume,
    applyFix: applyFix,
    ignoreIssue: ignoreIssue,
    typoCount: Object.keys(TYPO_MAP).length
  };
})(window);
