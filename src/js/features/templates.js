/**
 * AwsmResume — 8 Print-Ready A4 Templates (4 With Photo + 4 ATS No-Photo)
 * ---------------------------------------------------------------------------
 * Visual templates render proficiency progress bars for Languages.
 * ATS templates render clean scannable badges for Languages.
 * All dynamic fields are XSS-escaped via RC.utils.escapeHtml.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const TEMPLATES = [
    // With Photo (4)
    {
      id: 'modern-split',
      name: 'Modern Split',
      category: 'photo',
      hasPhoto: true,
      description: 'Light green left sidebar with photo, contact stack & skill tags',
      badge: 'With Photo'
    },
    {
      id: 'creative-banner',
      name: 'Creative Banner',
      category: 'photo',
      hasPhoto: true,
      description: 'Bold colored top banner with portrait & dual-column body',
      badge: 'With Photo'
    },
    {
      id: 'corporate-right',
      name: 'Corporate Right',
      category: 'photo',
      hasPhoto: true,
      description: 'Clean executive main area with light right-side profile rail',
      badge: 'With Photo'
    },
    {
      id: 'elegant-portrait',
      name: 'Elegant Portrait',
      category: 'photo',
      hasPhoto: true,
      description: 'Refined editorial layout with top-right framed portrait',
      badge: 'With Photo'
    },
    // ATS No-Photo (4)
    {
      id: 'classic-ats',
      name: 'Classic ATS',
      category: 'ats',
      hasPhoto: false,
      description: 'Traditional single-column layout trusted by Fortune 500 ATS',
      badge: 'ATS Friendly'
    },
    {
      id: 'executive-serif',
      name: 'Executive Serif',
      category: 'ats',
      hasPhoto: false,
      description: 'Authoritative centered header with fine rules & serif hierarchy',
      badge: 'ATS Friendly'
    },
    {
      id: 'minimalist-clean',
      name: 'Minimalist Clean',
      category: 'ats',
      hasPhoto: false,
      description: 'Airy Scandinavian typography with subtle left accent markers',
      badge: 'ATS Friendly'
    },
    {
      id: 'tech-compact',
      name: 'Tech Compact',
      category: 'ats',
      hasPhoto: false,
      description: 'High-density scannable grid ideal for engineering & product roles',
      badge: 'ATS Friendly'
    }
  ];

  function getTemplate(id) {
    return TEMPLATES.find(function (t) { return t.id === id; }) || TEMPLATES[0];
  }

  function buildCtx(data, design) {
    const dept = global.RC.departments.getById(data.department);
    const config = global.RC.CONFIG;
    const fontObj = config.FONTS.find(function (f) { return f.id === design.font; }) || config.FONTS[0];
    const accent = /^#[0-9a-fA-F]{6}$/.test(design.accent) ? design.accent : '#16a34a';
    const labels = Object.assign({}, dept.labels, data.sectionTitles || {});
    return {
      data: data,
      p: data.personal || {},
      vis: data.visibility || {},
      labels: labels,
      accent: accent,
      accentSoft: global.RC.utils.hexToRgba(accent, 0.11),
      accentBorder: global.RC.utils.hexToRgba(accent, 0.28),
      fontFamily: fontObj.family,
      density: design.density || 'standard',
      u: global.RC.utils
    };
  }

  function getOrderedSectionKeys(data) {
    const defaults = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages'];
    const customIds = (data.customSections || []).map(function (cs) { return cs.id; });
    const raw = Array.isArray(data.sectionOrder) ? data.sectionOrder : [];
    const seen = new Set();
    const out = [];
    raw.forEach(function (k) {
      if ((defaults.indexOf(k) !== -1 || customIds.indexOf(k) !== -1) && !seen.has(k)) {
        out.push(k);
        seen.add(k);
      }
    });
    defaults.forEach(function (k) {
      if (!seen.has(k)) { out.push(k); seen.add(k); }
    });
    customIds.forEach(function (id) {
      if (!seen.has(id)) { out.push(id); seen.add(id); }
    });
    return out;
  }

  function renderSingleCustomSection(ctx, csId) {
    const u = ctx.u;
    const cs = (ctx.data.customSections || []).find(function (x) { return x.id === csId; });
    if (!cs || cs.visible === false) return '';
    const items = (cs.items || []).filter(function (i) { return i && String(i).trim(); });
    if (!items.length) return '';
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(cs.title || 'Additional Information') + '</h2>' +
      '<ul class="rc-bullets">' + items.map(function (it) { return '<li>' + u.escapeHtml(it) + '</li>'; }).join('') + '</ul>' +
    '</section>';
  }

  function renderSectionByKey(ctx, key, opts) {
    const o = opts || {};
    switch (key) {
      case 'summary': return renderSummary(ctx);
      case 'skills': return renderSkills(ctx, o.skillMode || 'tags-accent');
      case 'experience': return renderExperience(ctx);
      case 'projects': return renderProjects(ctx);
      case 'education': return renderEducation(ctx, Boolean(o.compactEdu));
      case 'certifications': return renderCertifications(ctx, Boolean(o.compactCert));
      case 'languages': return renderLanguages(ctx, Boolean(o.visualLang), false);
      default: return renderSingleCustomSection(ctx, key);
    }
  }

  function renderOrdered(ctx, filterFn, opts) {
    return getOrderedSectionKeys(ctx.data)
      .filter(function (k) { return !filterFn || filterFn(k); })
      .map(function (k) { return renderSectionByKey(ctx, k, opts); })
      .join('');
  }

  function sheetStyle(ctx) {
    return '--rc-accent:' + ctx.accent +
      ';--rc-accent-soft:' + ctx.accentSoft +
      ';--rc-accent-border:' + ctx.accentBorder +
      ';font-family:' + ctx.fontFamily + ';';
  }

  function renderAvatar(p, accent, sizePx, darkBg) {
    const u = global.RC.utils;
    if (p.photoVisible === false) return '';
    const shapeClass = p.photoShape === 'square'
      ? 'rc-photo-square'
      : (p.photoShape === 'rounded' ? 'rc-photo-rounded' : 'rc-photo-circle');
    const style = 'width:' + sizePx + 'px;height:' + sizePx + 'px;';

    if (p.photo && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(p.photo)) {
      return '<div class="rc-avatar ' + shapeClass + '" style="' + style + 'border-color:' + (darkBg ? 'rgba(255,255,255,0.28)' : accent) + ';">' +
        '<img src="' + p.photo + '" alt="' + u.escapeHtml(p.fullName || 'Profile Photo') + '" />' +
      '</div>';
    }
    const initials = u.getInitials(p.fullName);
    const bg = darkBg ? 'rgba(255,255,255,0.14)' : accent;
    const fg = '#ffffff';
    return '<div class="rc-avatar rc-avatar-initials rc-avatar-empty ' + shapeClass + '" title="Click to upload profile photo" style="' + style + 'background:' + bg + ';color:' + fg + ';border-color:' + (darkBg ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)') + ';font-size:' + Math.round(sizePx * 0.34) + 'px;position:relative;">' +
      '<span>' + u.escapeHtml(initials) + '</span>' +
      '<span class="rc-avatar-hint" aria-hidden="true"><i class="fa-solid fa-camera"></i> Photo</span>' +
    '</div>';
  }

  function contactItems(p, iconColor, onDark) {
    const u = global.RC.utils;
    const items = [];
    const linkClass = onDark ? 'color:#e2e8f0;' : 'color:#334155;';
    if (p.email) {
      items.push('<div class="rc-contact-item"><i class="fa-solid fa-envelope" style="color:' + iconColor + ';"></i><a href="mailto:' + u.escapeHtml(p.email.trim()) + '" style="' + linkClass + '">' + u.escapeHtml(p.email) + '</a></div>');
    }
    if (p.phone) {
      const tel = String(p.phone).replace(/[^\d+]/g, '');
      items.push('<div class="rc-contact-item"><i class="fa-solid fa-phone" style="color:' + iconColor + ';"></i>' +
        (tel ? '<a href="tel:' + u.escapeHtml(tel) + '" style="' + linkClass + '">' + u.escapeHtml(p.phone) + '</a>' : '<span>' + u.escapeHtml(p.phone) + '</span>') +
      '</div>');
    }
    if (p.location) {
      items.push('<div class="rc-contact-item"><i class="fa-solid fa-location-dot" style="color:' + iconColor + ';"></i><span>' + u.escapeHtml(p.location) + '</span></div>');
    }
    if (p.linkedin) {
      const href = u.sanitizeUrl(p.linkedin);
      items.push('<div class="rc-contact-item"><i class="fa-brands fa-linkedin" style="color:' + iconColor + ';"></i>' +
        (href ? '<a href="' + u.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" style="' + linkClass + '">' + u.escapeHtml(u.displayUrl(p.linkedin)) + '</a>' : '<span>' + u.escapeHtml(u.displayUrl(p.linkedin)) + '</span>') +
      '</div>');
    }
    if (p.github) {
      const href = u.sanitizeUrl(p.github);
      items.push('<div class="rc-contact-item"><i class="fa-brands fa-github" style="color:' + iconColor + ';"></i>' +
        (href ? '<a href="' + u.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" style="' + linkClass + '">' + u.escapeHtml(u.displayUrl(p.github)) + '</a>' : '<span>' + u.escapeHtml(u.displayUrl(p.github)) + '</span>') +
      '</div>');
    }
    if (p.portfolio) {
      const href = u.sanitizeUrl(p.portfolio);
      items.push('<div class="rc-contact-item"><i class="fa-solid fa-globe" style="color:' + iconColor + ';"></i>' +
        (href ? '<a href="' + u.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" style="' + linkClass + '">' + u.escapeHtml(u.displayUrl(p.portfolio)) + '</a>' : '<span>' + u.escapeHtml(u.displayUrl(p.portfolio)) + '</span>') +
      '</div>');
    }
    return items;
  }

  function renderContactInline(p, accent) {
    const items = contactItems(p, accent, false);
    if (!items.length) return '';
    return '<div class="rc-contact-inline">' + items.join('') + '</div>';
  }

  function renderExperience(ctx) {
    const u = ctx.u;
    if (ctx.vis.experience === false || !ctx.data.experience || !ctx.data.experience.length) return '';
    const rows = ctx.data.experience.map(function (e) {
      const dateStr = [e.startDate, e.endDate].filter(Boolean).join(' – ');
      const bullets = (e.bullets || []).filter(function (b) { return b && b.trim(); });
      return '<div class="rc-entry">' +
        '<div class="rc-entry-head">' +
          '<div>' +
            '<div class="rc-entry-title">' + u.escapeHtml(e.title || 'Role Title') + '</div>' +
            '<div class="rc-entry-sub">' + u.escapeHtml(e.company || '') + (e.location ? ' <span class="rc-dot">•</span> ' + u.escapeHtml(e.location) : '') + '</div>' +
          '</div>' +
          (dateStr ? '<div class="rc-entry-date">' + u.escapeHtml(dateStr) + '</div>' : '') +
        '</div>' +
        (bullets.length ? '<ul class="rc-bullets">' + bullets.map(function (b) { return '<li>' + u.escapeHtml(b) + '</li>'; }).join('') + '</ul>' : '') +
      '</div>';
    }).join('');
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.experience) + '</h2>' +
      rows +
    '</section>';
  }

  function renderEducation(ctx, compactSide) {
    const u = ctx.u;
    if (ctx.vis.education === false || !ctx.data.education || !ctx.data.education.length) return '';
    const rows = ctx.data.education.map(function (ed) {
      if (compactSide) {
        return '<div class="rc-entry rc-entry-compact">' +
          '<div class="rc-entry-title">' + u.escapeHtml(ed.degree || 'Degree') + '</div>' +
          '<div class="rc-entry-sub">' + u.escapeHtml(ed.institution || '') + '</div>' +
          '<div class="rc-entry-meta">' + u.escapeHtml([ed.dateRange, ed.grade].filter(Boolean).join(' • ')) + '</div>' +
        '</div>';
      }
      return '<div class="rc-entry">' +
        '<div class="rc-entry-head">' +
          '<div>' +
            '<div class="rc-entry-title">' + u.escapeHtml(ed.degree || 'Degree') + '</div>' +
            '<div class="rc-entry-sub">' + u.escapeHtml(ed.institution || '') + (ed.location ? ' <span class="rc-dot">•</span> ' + u.escapeHtml(ed.location) : '') + '</div>' +
          '</div>' +
          '<div class="rc-entry-date">' + u.escapeHtml(ed.dateRange || '') + '</div>' +
        '</div>' +
        (ed.grade ? '<div class="rc-entry-grade">' + u.escapeHtml(ed.grade) + '</div>' : '') +
      '</div>';
    }).join('');
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.education) + '</h2>' +
      rows +
    '</section>';
  }

  function renderProjects(ctx) {
    const u = ctx.u;
    if (ctx.vis.projects === false || !ctx.data.projects || !ctx.data.projects.length) return '';
    const rows = ctx.data.projects.map(function (pr) {
      const href = u.sanitizeUrl(pr.link);
      return '<div class="rc-entry">' +
        '<div class="rc-entry-head">' +
          '<div>' +
            '<div class="rc-entry-title">' + u.escapeHtml(pr.title || 'Project') +
              (href ? ' <a class="rc-inline-link" href="' + u.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>' : '') +
            '</div>' +
            (pr.tech ? '<div class="rc-entry-tech">' + u.escapeHtml(pr.tech) + '</div>' : '') +
          '</div>' +
          (pr.date ? '<div class="rc-entry-date">' + u.escapeHtml(pr.date) + '</div>' : '') +
        '</div>' +
        (pr.description ? '<p class="rc-text">' + u.escapeHtml(pr.description) + '</p>' : '') +
      '</div>';
    }).join('');
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.projects) + '</h2>' +
      rows +
    '</section>';
  }

  function renderCertifications(ctx, compactSide) {
    const u = ctx.u;
    if (ctx.vis.certifications === false || !ctx.data.certifications || !ctx.data.certifications.length) return '';
    const rows = ctx.data.certifications.map(function (c) {
      const credUrl = u.sanitizeUrl(c.credential);
      const credHtml = c.credential
        ? (credUrl
          ? '<a class="rc-cred-link" href="' + u.escapeHtml(credUrl) + '" target="_blank" rel="noopener noreferrer">Verify Credential</a>'
          : '<span class="rc-cred-id">ID: ' + u.escapeHtml(c.credential) + '</span>')
        : '';
      if (compactSide) {
        return '<div class="rc-cert-item">' +
          '<div class="rc-cert-name">' + u.escapeHtml(c.name || 'Certification') + '</div>' +
          '<div class="rc-cert-meta">' + u.escapeHtml([c.issuer, c.year].filter(Boolean).join(' • ')) + '</div>' +
          (c.note ? '<div class="rc-cert-note">' + u.escapeHtml(c.note) + '</div>' : '') +
        '</div>';
      }
      return '<div class="rc-cert-row">' +
        '<div class="rc-cert-left">' +
          '<span class="rc-cert-name">' + u.escapeHtml(c.name || 'Certification') + '</span>' +
          (c.issuer ? '<span class="rc-cert-issuer"> — ' + u.escapeHtml(c.issuer) + '</span>' : '') +
          (c.note ? '<div class="rc-cert-note">' + u.escapeHtml(c.note) + '</div>' : '') +
        '</div>' +
        '<div class="rc-cert-right">' +
          (c.year ? '<span class="rc-entry-date">' + u.escapeHtml(c.year) + '</span>' : '') +
          (credHtml ? '<div>' + credHtml + '</div>' : '') +
        '</div>' +
      '</div>';
    }).join('');
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.certifications) + '</h2>' +
      rows +
    '</section>';
  }

  function renderSkills(ctx, mode) {
    const u = ctx.u;
    if (ctx.vis.skills === false) return '';

    const groups = (ctx.data.skillGroups || []).filter(function (g) {
      return g && g.items && g.items.some(function (it) { return it && String(it).trim(); });
    });

    // 100% ATS-friendly categorized plain-text format: "Category: Skill 1, Skill 2, Skill 3"
    if (ctx.data.skillMode === 'grouped' && groups.length > 0) {
      const rows = groups.map(function (g) {
        const cleanItems = g.items.filter(function (it) { return it && String(it).trim(); }).map(function (it) {
          return u.escapeHtml(String(it).trim());
        }).join(', ');
        const cat = String(g.category || '').trim();
        return '<div class="rc-skill-group-line">' +
          (cat ? '<strong class="rc-skill-cat">' + u.escapeHtml(cat) + ':</strong> ' : '') +
          '<span class="rc-skill-vals">' + cleanItems + '</span>' +
        '</div>';
      }).join('');
      return '<section class="rc-sec">' +
        '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.skills) + '</h2>' +
        '<div class="rc-skill-groups">' + rows + '</div>' +
      '</section>';
    }

    if (!ctx.data.skills || !ctx.data.skills.length) return '';
    let inner = '';
    if (mode === 'tags-dark') {
      inner = '<div class="rc-tags rc-tags-dark">' + ctx.data.skills.map(function (s) {
        return '<span class="rc-tag">' + u.escapeHtml(s) + '</span>';
      }).join('') + '</div>';
    } else if (mode === 'tags-accent') {
      inner = '<div class="rc-tags rc-tags-accent">' + ctx.data.skills.map(function (s) {
        return '<span class="rc-tag">' + u.escapeHtml(s) + '</span>';
      }).join('') + '</div>';
    } else if (mode === 'comma') {
      inner = '<p class="rc-text rc-skills-comma">' + ctx.data.skills.map(function (s) {
        return '<span>' + u.escapeHtml(s) + '</span>';
      }).join('<span class="rc-sep"> • </span>') + '</p>';
    } else {
      inner = '<div class="rc-tags">' + ctx.data.skills.map(function (s) {
        return '<span class="rc-tag">' + u.escapeHtml(s) + '</span>';
      }).join('') + '</div>';
    }
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.skills) + '</h2>' +
      inner +
    '</section>';
  }

  /**
   * Visual templates: proficiency progress bars
   * ATS templates: clean scannable badges
   */
  function renderLanguages(ctx, isVisual, onDark) {
    const u = ctx.u;
    if (ctx.vis.languages === false || !ctx.data.languages || !ctx.data.languages.length) return '';
    let inner = '';
    if (isVisual) {
      inner = '<div class="rc-lang-bars">' + ctx.data.languages.map(function (l) {
        const pct = u.getProficiencyPercent(l.level);
        return '<div class="rc-lang-bar-row">' +
          '<div class="rc-lang-bar-label">' +
            '<span class="rc-lang-name">' + u.escapeHtml(l.name) + '</span>' +
            '<span class="rc-lang-lvl">' + u.escapeHtml(l.level || 'Professional') + '</span>' +
          '</div>' +
          '<div class="rc-lang-track' + (onDark ? ' rc-lang-track-dark' : '') + '">' +
            '<div class="rc-lang-fill" style="width:' + pct + '%;background:' + (onDark ? '#ffffff' : ctx.accent) + ';"></div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else {
      inner = '<div class="rc-lang-badges">' + ctx.data.languages.map(function (l) {
        return '<span class="rc-lang-badge">' +
          '<strong>' + u.escapeHtml(l.name) + '</strong>' +
          (l.level ? ' <span class="rc-lang-badge-lvl">(' + u.escapeHtml(l.level) + ')</span>' : '') +
        '</span>';
      }).join('') + '</div>';
    }
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + u.escapeHtml(ctx.labels.languages) + '</h2>' +
      inner +
    '</section>';
  }

  function renderSummary(ctx) {
    if (ctx.vis.summary === false || !ctx.data.summary || !ctx.data.summary.trim()) return '';
    return '<section class="rc-sec">' +
      '<h2 class="rc-sec-title">' + ctx.u.escapeHtml(ctx.labels.summary) + '</h2>' +
      '<p class="rc-text">' + ctx.u.escapeHtml(ctx.data.summary) + '</p>' +
    '</section>';
  }

  function renderCustomSections(ctx) {
    const u = ctx.u;
    if (!ctx.data.customSections || !ctx.data.customSections.length) return '';
    return ctx.data.customSections.filter(function (cs) {
      return cs.visible !== false && (cs.title || (cs.items && cs.items.length));
    }).map(function (cs) {
      const items = (cs.items || []).filter(function (i) { return i && String(i).trim(); });
      if (!items.length) return '';
      return '<section class="rc-sec">' +
        '<h2 class="rc-sec-title">' + u.escapeHtml(cs.title || 'Additional Information') + '</h2>' +
        '<ul class="rc-bullets">' + items.map(function (it) { return '<li>' + u.escapeHtml(it) + '</li>'; }).join('') + '</ul>' +
      '</section>';
    }).join('');
  }

  function nameOrPlaceholder(p) {
    return global.RC.utils.escapeHtml(p.fullName || 'Your Full Name');
  }

  function titleOrPlaceholder(p) {
    return global.RC.utils.escapeHtml(p.jobTitle || 'Target Job Title');
  }

  // ---- 8 Individual Template Renderers (all honor data.sectionOrder) ----

  function renderModernSplit(ctx) {
    const contacts = contactItems(ctx.p, ctx.accent, false).join('');
    const sideKeys = new Set(['skills', 'languages', 'certifications']);
    return '<div class="rc-sheet rc-tpl-modern-split rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<aside class="rc-ms-side">' +
        '<div class="rc-ms-avatar-wrap">' + renderAvatar(ctx.p, ctx.accent, 108, false) + '</div>' +
        '<h1 class="rc-ms-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
        '<div class="rc-ms-role">' + titleOrPlaceholder(ctx.p) + '</div>' +
        (contacts ? '<section class="rc-sec"><h2 class="rc-sec-title">Contact</h2><div class="rc-contact-stack">' + contacts + '</div></section>' : '') +
        renderOrdered(ctx, function (k) { return sideKeys.has(k); }, { skillMode: 'tags-accent', compactCert: true, visualLang: true }) +
      '</aside>' +
      '<main class="rc-ms-main">' +
        renderOrdered(ctx, function (k) { return !sideKeys.has(k); }, { compactEdu: false }) +
      '</main>' +
    '</div>';
  }

  function renderCreativeBanner(ctx) {
    const sideKeys = new Set(['skills', 'education', 'certifications', 'languages']);
    return '<div class="rc-sheet rc-tpl-creative-banner rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-cb-header" style="background:' + ctx.accent + ';">' +
        '<div class="rc-cb-header-left">' +
          renderAvatar(ctx.p, ctx.accent, 92, true) +
          '<div>' +
            '<h1 class="rc-cb-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
            '<div class="rc-cb-role">' + titleOrPlaceholder(ctx.p) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rc-cb-contact">' + contactItems(ctx.p, 'rgba(255,255,255,0.85)', true).join('') + '</div>' +
      '</header>' +
      '<div class="rc-cb-body">' +
        '<main class="rc-cb-main">' +
          renderOrdered(ctx, function (k) { return !sideKeys.has(k); }) +
        '</main>' +
        '<aside class="rc-cb-side">' +
          renderOrdered(ctx, function (k) { return sideKeys.has(k); }, { skillMode: 'tags-accent', compactEdu: true, compactCert: true, visualLang: true }) +
        '</aside>' +
      '</div>' +
    '</div>';
  }

  function renderCorporateRight(ctx) {
    const sideKeys = new Set(['skills', 'education', 'certifications', 'languages']);
    return '<div class="rc-sheet rc-tpl-corporate-right rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<main class="rc-cr-main">' +
        '<header class="rc-cr-header">' +
          '<h1 class="rc-cr-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
          '<div class="rc-cr-role" style="color:' + ctx.accent + ';">' + titleOrPlaceholder(ctx.p) + '</div>' +
        '</header>' +
        renderOrdered(ctx, function (k) { return !sideKeys.has(k); }) +
      '</main>' +
      '<aside class="rc-cr-side">' +
        '<div class="rc-cr-avatar-wrap">' + renderAvatar(ctx.p, ctx.accent, 102, false) + '</div>' +
        '<section class="rc-sec"><h2 class="rc-sec-title">Details</h2><div class="rc-contact-stack">' + contactItems(ctx.p, ctx.accent, false).join('') + '</div></section>' +
        renderOrdered(ctx, function (k) { return sideKeys.has(k); }, { skillMode: 'tags-accent', compactEdu: true, compactCert: true, visualLang: true }) +
      '</aside>' +
    '</div>';
  }

  function renderElegantPortrait(ctx) {
    return '<div class="rc-sheet rc-tpl-elegant-portrait rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-ep-header">' +
        '<div class="rc-ep-info">' +
          '<h1 class="rc-ep-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
          '<div class="rc-ep-role" style="color:' + ctx.accent + ';">' + titleOrPlaceholder(ctx.p) + '</div>' +
          renderContactInline(ctx.p, ctx.accent) +
        '</div>' +
        '<div class="rc-ep-photo">' + renderAvatar(ctx.p, ctx.accent, 96, false) + '</div>' +
      '</header>' +
      renderOrdered(ctx, null, { skillMode: 'tags-accent', compactEdu: false, compactCert: false, visualLang: true }) +
    '</div>';
  }

  function renderClassicAts(ctx) {
    return '<div class="rc-sheet rc-tpl-classic-ats rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-ats-header">' +
        '<h1 class="rc-ats-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
        '<div class="rc-ats-role">' + titleOrPlaceholder(ctx.p) + '</div>' +
        renderContactInline(ctx.p, ctx.accent) +
      '</header>' +
      renderOrdered(ctx, null, { skillMode: 'comma', compactEdu: false, compactCert: false, visualLang: false }) +
    '</div>';
  }

  function renderExecutiveSerif(ctx) {
    return '<div class="rc-sheet rc-tpl-executive-serif rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-ex-header">' +
        '<div class="rc-ex-bar" style="background:' + ctx.accent + ';"></div>' +
        '<h1 class="rc-ex-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
        '<div class="rc-ex-role">' + titleOrPlaceholder(ctx.p) + '</div>' +
        renderContactInline(ctx.p, ctx.accent) +
      '</header>' +
      renderOrdered(ctx, null, { skillMode: 'comma', compactEdu: false, compactCert: false, visualLang: false }) +
    '</div>';
  }

  function renderMinimalistClean(ctx) {
    return '<div class="rc-sheet rc-tpl-minimalist-clean rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-mc-header">' +
        '<h1 class="rc-mc-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
        '<div class="rc-mc-role" style="color:' + ctx.accent + ';">' + titleOrPlaceholder(ctx.p) + '</div>' +
        renderContactInline(ctx.p, ctx.accent) +
      '</header>' +
      renderOrdered(ctx, null, { skillMode: 'tags-accent', compactEdu: false, compactCert: false, visualLang: false }) +
    '</div>';
  }

  function renderTechCompact(ctx) {
    return '<div class="rc-sheet rc-tpl-tech-compact rc-density-' + ctx.density + '" style="' + sheetStyle(ctx) + '">' +
      '<header class="rc-tc-header">' +
        '<div>' +
          '<h1 class="rc-tc-name">' + nameOrPlaceholder(ctx.p) + '</h1>' +
          '<div class="rc-tc-role" style="color:' + ctx.accent + ';">' + titleOrPlaceholder(ctx.p) + '</div>' +
        '</div>' +
        '<div class="rc-tc-contact">' + contactItems(ctx.p, ctx.accent, false).join('') + '</div>' +
      '</header>' +
      renderOrdered(ctx, null, { skillMode: 'tags-accent', compactEdu: false, compactCert: false, visualLang: false }) +
    '</div>';
  }

  function render(templateId, data, design) {
    const ctx = buildCtx(data, design);
    switch (templateId) {
      case 'modern-split': return renderModernSplit(ctx);
      case 'creative-banner': return renderCreativeBanner(ctx);
      case 'corporate-right': return renderCorporateRight(ctx);
      case 'elegant-portrait': return renderElegantPortrait(ctx);
      case 'classic-ats': return renderClassicAts(ctx);
      case 'executive-serif': return renderExecutiveSerif(ctx);
      case 'minimalist-clean': return renderMinimalistClean(ctx);
      case 'tech-compact': return renderTechCompact(ctx);
      default: return renderModernSplit(ctx);
    }
  }

  /**
   * Automatically scales spacing, line-height, and font-size so any resume
   * fits cleanly onto ONE exact A4 page (794px x 1122px) while staying sharp,
   * readable, and ATS-friendly.
   */
  function autoFitOnePage(sheetEl, enabled) {
    const TARGET_H = 1122;
    if (!sheetEl) return { fitted: true, overflow: false, scale: 1, rawHeight: 0, finalHeight: 0 };

    // Reset previous auto-fit styles
    sheetEl.classList.remove('rc-autofit-compact', 'rc-autofit-tight', 'rc-autofit-locked');
    sheetEl.style.fontSize = '';
    sheetEl.style.lineHeight = '';
    sheetEl.style.height = '';
    sheetEl.style.minHeight = '';
    sheetEl.style.overflow = '';
    sheetEl.style.removeProperty('--rc-sec-gap');
    sheetEl.style.removeProperty('--rc-entry-gap');
    sheetEl.style.removeProperty('--rc-pad');

    const rawHeight = sheetEl.scrollHeight;
    if (enabled === false) {
      const pages = Math.max(1, Math.ceil(rawHeight / TARGET_H));
      const snappedH = pages * TARGET_H;
      sheetEl.style.minHeight = snappedH + 'px';
      return {
        fitted: pages === 1,
        overflow: pages > 1,
        pages: pages,
        scale: 1,
        rawHeight: rawHeight,
        finalHeight: snappedH
      };
    }

    if (rawHeight <= TARGET_H) {
      sheetEl.classList.add('rc-autofit-locked');
      return {
        fitted: true,
        overflow: false,
        pages: 1,
        scale: 1,
        rawHeight: rawHeight,
        finalHeight: sheetEl.scrollHeight
      };
    }

    const cs = global.getComputedStyle ? global.getComputedStyle(sheetEl) : null;
    const baseFont = cs ? (parseFloat(cs.fontSize) || 12) : 12;
    const baseLH = 1.46;

    // Stage 1: Gradually tighten vertical spacing & line-height first
    sheetEl.classList.add('rc-autofit-compact');
    const spacingSteps = [
      { sec: 12, entry: 8, pad: 24, lh: 1.38 },
      { sec: 9, entry: 6, pad: 20, lh: 1.32 },
      { sec: 7, entry: 5, pad: 17, lh: 1.27 }
    ];
    for (let i = 0; i < spacingSteps.length; i++) {
      const st = spacingSteps[i];
      sheetEl.style.setProperty('--rc-sec-gap', st.sec + 'px');
      sheetEl.style.setProperty('--rc-entry-gap', st.entry + 'px');
      sheetEl.style.setProperty('--rc-pad', st.pad + 'px');
      sheetEl.style.lineHeight = String(st.lh);
      if (sheetEl.scrollHeight <= TARGET_H) {
        sheetEl.classList.add('rc-autofit-locked');
        return {
          fitted: true,
          overflow: false,
          scale: 0.98 - i * 0.02,
          rawHeight: rawHeight,
          finalHeight: sheetEl.scrollHeight
        };
      }
    }

    // Stage 2: Smoothly step down font-size in 0.25px increments
    let curFont = baseFont;
    const minFont = 8.4;
    while (sheetEl.scrollHeight > TARGET_H && curFont > minFont) {
      curFont = Math.max(minFont, curFont - 0.25);
      sheetEl.style.fontSize = curFont.toFixed(2) + 'px';
      if (curFont <= baseFont * 0.85 && !sheetEl.classList.contains('rc-autofit-tight')) {
        sheetEl.classList.add('rc-autofit-tight');
      }
    }

    // Stage 3: Final micro-tightening if a very long resume is still just barely over
    if (sheetEl.scrollHeight > TARGET_H) {
      sheetEl.classList.add('rc-autofit-tight');
      sheetEl.style.setProperty('--rc-sec-gap', '5px');
      sheetEl.style.setProperty('--rc-entry-gap', '3.5px');
      sheetEl.style.setProperty('--rc-pad', '14px');
      sheetEl.style.lineHeight = '1.2';
      while (sheetEl.scrollHeight > TARGET_H && curFont > 7.6) {
        curFont = Math.max(7.6, curFont - 0.2);
        sheetEl.style.fontSize = curFont.toFixed(2) + 'px';
      }
    }

    const finalHeight = sheetEl.scrollHeight;
    const fitsNow = finalHeight <= TARGET_H;
    if (fitsNow) {
      sheetEl.classList.add('rc-autofit-locked');
    }
    return {
      fitted: fitsNow,
      overflow: !fitsNow,
      pages: Math.max(1, Math.ceil(finalHeight / TARGET_H)),
      scale: Math.max(0.6, Math.min(1, curFont / baseFont)),
      rawHeight: rawHeight,
      finalHeight: finalHeight,
      baseFont: baseFont,
      finalFont: curFont
    };
  }

  global.RC.templates = {
    LIST: TEMPLATES,
    getById: getTemplate,
    getOrderedSectionKeys: getOrderedSectionKeys,
    render: render,
    autoFitOnePage: autoFitOnePage
  };
})(window);
