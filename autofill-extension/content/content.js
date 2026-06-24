// FormFill Pro — Content Script v2
// Robust field detection with multi-signal fingerprinting,
// React/Vue/Angular-aware filling, shadow DOM support.

(function() {
  'use strict';
  if (window.__formfill_loaded) return;
  window.__formfill_loaded = true;

  // ── Field map (pre-compiled patterns) ──────────────────────────────────────
  // Pattern score: higher = more specific. Winning match = highest total score
  // including a positional bonus based on where in the hint string it matched.

  const _RAW = [
    { key: 'firstName', patterns: [
      { s:30, p:'first[\\s_-]?name' }, { s:28, p:'given[\\s_-]?name' },
      { s:25, p:'\\bfname\\b' },       { s:20, p:'\\bfirst\\b' },
      { s:18, p:'forename' },
    ]},
    { key: 'lastName', patterns: [
      { s:30, p:'last[\\s_-]?name' },  { s:28, p:'sur[\\s_-]?name' },
      { s:28, p:'family[\\s_-]?name' },{ s:25, p:'\\blname\\b' },
      { s:20, p:'\\blast\\b' },
    ]},
    { key: 'middleName', patterns: [
      { s:30, p:'middle[\\s_-]?name' },{ s:25, p:'\\bmname\\b' },
      { s:20, p:'\\bmiddle\\b' },
    ]},
    { key: 'fullName', patterns: [
      { s:32, p:'full[\\s_-]?name' },           { s:30, p:'complete[\\s_-]?name' },
      { s:28, p:'applicant[\\s_-]?name' },       { s:28, p:'your[\\s_-]?name' },
      { s:22, p:'candidate[\\s_-]?name' },       { s:20, p:'^name$' },
      { s:15, p:'\\bname\\b' },
    ]},
    { key: 'email', patterns: [
      { s:32, p:'e[\\s_-]?mail[\\s_-]?address' }, { s:28, p:'\\bemail\\b' },
      { s:25, p:'electronic[\\s_-]?mail' },        { s:20, p:'\\be-mail\\b' },
    ]},
    { key: 'phone', patterns: [
      { s:30, p:'phone[\\s_-]?number' }, { s:28, p:'contact[\\s_-]?number' },
      { s:25, p:'mobile[\\s_-]?number' },{ s:22, p:'\\btelephone\\b' },
      { s:20, p:'\\bmobile\\b' },         { s:20, p:'\\bcell\\b' },
      { s:18, p:'\\bphone\\b' },
    ]},
    { key: 'phoneAlt', patterns: [
      { s:32, p:'alternate[\\s_-]?phone' }, { s:32, p:'secondary[\\s_-]?phone' },
      { s:30, p:'other[\\s_-]?phone' },     { s:28, p:'alt[\\s_-]?phone' },
    ]},
    { key: 'address', patterns: [
      { s:32, p:'street[\\s_-]?address' }, { s:30, p:'address[\\s_-]?line[\\s_-]?1' },
      { s:28, p:'address[\\s_-]?1' },      { s:25, p:'\\baddr1\\b' },
      { s:20, p:'\\baddress\\b' },          { s:18, p:'\\baddr\\b' },
    ]},
    { key: 'address2', patterns: [
      { s:32, p:'address[\\s_-]?line[\\s_-]?2' }, { s:30, p:'address[\\s_-]?2' },
      { s:25, p:'\\bapt\\.?\\b' },                { s:25, p:'\\bsuite\\b' },
      { s:25, p:'\\bunit\\b' },                   { s:22, p:'apartment' },
    ]},
    { key: 'city', patterns: [
      { s:25, p:'\\bcity\\b' },  { s:22, p:'\\btown\\b' },
      { s:22, p:'municipality' },{ s:20, p:'\\bdistrict\\b' },
    ]},
    { key: 'state', patterns: [
      { s:25, p:'^state$' },    { s:22, p:'\\bprovince\\b' },
      { s:22, p:'\\bregion\\b' },{ s:20, p:'\\bstate\\b' },
    ]},
    { key: 'country', patterns: [
      { s:25, p:'\\bcountry\\b' },{ s:20, p:'\\bnation\\b' },
    ]},
    { key: 'zip', patterns: [
      { s:28, p:'zip[\\s_-]?code' }, { s:28, p:'postal[\\s_-]?code' },
      { s:25, p:'\\bpostcode\\b' },   { s:25, p:'pin[\\s_-]?code' },
      { s:20, p:'\\bpostal\\b' },     { s:18, p:'\\bzip\\b' },
    ]},
    { key: 'dob', patterns: [
      { s:32, p:'date[\\s_-]?of[\\s_-]?birth' }, { s:30, p:'birth[\\s_-]?date' },
      { s:28, p:'\\bdob\\b' },                   { s:25, p:'\\bbirthday\\b' },
      { s:22, p:'date[\\s_-]?born' },
    ]},
    { key: 'gender', patterns: [
      { s:22, p:'\\bgender\\b' }, { s:18, p:'\\bsex\\b' },
    ]},
    { key: 'nationality', patterns: [
      { s:28, p:'\\bnationality\\b' }, { s:25, p:'\\bcitizenship\\b' },
      { s:22, p:'\\bcitizen\\b' },
    ]},
    { key: 'jobTitle', patterns: [
      { s:32, p:'current[\\s_-]?title' },{ s:30, p:'job[\\s_-]?title' },
      { s:28, p:'\\bdesignation\\b' },   { s:25, p:'\\bposition\\b' },
      { s:22, p:'\\boccupation\\b' },    { s:20, p:'\\brole\\b' },
      { s:18, p:'\\btitle\\b' },
    ]},
    { key: 'company', patterns: [
      { s:32, p:'current[\\s_-]?company' },{ s:32, p:'current[\\s_-]?employer' },
      { s:30, p:'\\borganization\\b' },    { s:28, p:'\\borganisation\\b' },
      { s:25, p:'\\bemployer\\b' },         { s:22, p:'\\bcompany\\b' },
      { s:20, p:'\\bfirm\\b' },
    ]},
    { key: 'experience', patterns: [
      { s:32, p:'years[\\s_-]?of[\\s_-]?exp' }, { s:30, p:'total[\\s_-]?exp' },
      { s:30, p:'work[\\s_-]?exp' },             { s:28, p:'years[\\s_-]?exp' },
      { s:25, p:'\\bexperience\\b' },
    ]},
    { key: 'expectedSalary', patterns: [
      { s:35, p:'expected[\\s_-]?salary' },  { s:35, p:'desired[\\s_-]?salary' },
      { s:33, p:'salary[\\s_-]?expectation' },{ s:32, p:'ctc[\\s_-]?expect' },
      { s:30, p:'expected[\\s_-]?ctc' },     { s:28, p:'\\bcompensation\\b' },
    ]},
    { key: 'currentSalary', patterns: [
      { s:35, p:'current[\\s_-]?salary' }, { s:35, p:'current[\\s_-]?ctc' },
      { s:33, p:'present[\\s_-]?ctc' },    { s:30, p:'current[\\s_-]?comp' },
    ]},
    { key: 'noticePeriod', patterns: [
      { s:32, p:'notice[\\s_-]?period' }, { s:30, p:'join[\\s_-]?time' },
      { s:28, p:'available[\\s_-]?from' },{ s:28, p:'earliest[\\s_-]?start' },
      { s:25, p:'\\bavailability\\b' },    { s:22, p:'joining[\\s_-]?date' },
      { s:20, p:'start[\\s_-]?date' },
    ]},
    { key: 'skills', patterns: [
      { s:30, p:'technical[\\s_-]?skills' }, { s:28, p:'key[\\s_-]?skills' },
      { s:25, p:'\\bcompetencies\\b' },       { s:25, p:'\\bexpertise\\b' },
      { s:22, p:'\\bskills\\b' },
    ]},
    { key: 'summary', patterns: [
      { s:32, p:'profile[\\s_-]?summary' }, { s:30, p:'career[\\s_-]?objective' },
      { s:28, p:'about[\\s_-]?me' },        { s:25, p:'\\boverview\\b' },
      { s:25, p:'\\bobjective\\b' },         { s:22, p:'\\bsummary\\b' },
      { s:20, p:'\\bbio\\b' },
    ]},
    { key: 'coverLetter', patterns: [
      { s:32, p:'cover[\\s_-]?letter' }, { s:30, p:'motivation[\\s_-]?letter' },
      { s:28, p:'why[\\s_-]?apply' },    { s:28, p:'why[\\s_-]?interest' },
      { s:25, p:'tell[\\s_-]?us[\\s_-]?about' }, { s:22, p:'\\bmotivation\\b' },
    ]},
    { key: 'university', patterns: [
      { s:28, p:'\\buniversity\\b' },{ s:25, p:'\\bcollege\\b' },
      { s:25, p:'\\binstitution\\b' },{ s:22, p:'alma[\\s_-]?mater' },
      { s:20, p:'\\bschool\\b' },
    ]},
    { key: 'degree', patterns: [
      { s:30, p:'highest[\\s_-]?education' }, { s:28, p:'education[\\s_-]?level' },
      { s:25, p:'\\bqualification\\b' },       { s:22, p:'\\bdegree\\b' },
    ]},
    { key: 'major', patterns: [
      { s:30, p:'field[\\s_-]?of[\\s_-]?study' }, { s:28, p:'\\bspecialization\\b' },
      { s:25, p:'\\bdiscipline\\b' },              { s:22, p:'\\bmajor\\b' },
      { s:20, p:'\\bsubject\\b' },
    ]},
    { key: 'graduationYear', patterns: [
      { s:32, p:'graduation[\\s_-]?year' }, { s:30, p:'year[\\s_-]?of[\\s_-]?passing' },
      { s:28, p:'passing[\\s_-]?year' },    { s:25, p:'grad[\\s_-]?year' },
    ]},
    { key: 'gpa', patterns: [
      { s:25, p:'\\bcgpa\\b' }, { s:22, p:'\\bgpa\\b' },
      { s:20, p:'\\bpercentage\\b' }, { s:18, p:'\\bmarks\\b' },
      { s:18, p:'\\bgrade\\b' },
    ]},
    { key: 'linkedin', patterns: [
      { s:30, p:'linkedin[\\s_-]?profile' }, { s:25, p:'\\blinkedin\\b' },
      { s:20, p:'linked[\\s_-]?in' },
    ]},
    { key: 'github', patterns: [
      { s:28, p:'github[\\s_-]?profile' }, { s:25, p:'\\bgithub\\b' },
      { s:20, p:'git[\\s_-]?hub' },
    ]},
    { key: 'portfolio', patterns: [
      { s:30, p:'personal[\\s_-]?website' }, { s:28, p:'personal[\\s_-]?site' },
      { s:25, p:'\\bportfolio\\b' },          { s:22, p:'\\bhomepage\\b' },
      { s:22, p:'\\bwebsite\\b' },
    ]},
    { key: 'twitter', patterns: [
      { s:25, p:'\\btwitter\\b' }, { s:22, p:'x[\\s_-]?handle' },
    ]},
    { key: 'workAuth', patterns: [
      { s:35, p:'authorized[\\s_-]?to[\\s_-]?work' }, { s:33, p:'right[\\s_-]?to[\\s_-]?work' },
      { s:32, p:'work[\\s_-]?authorization' },         { s:30, p:'work[\\s_-]?permit' },
      { s:25, p:'\\bsponsorship\\b' },                 { s:22, p:'\\bvisa\\b' },
    ]},
    { key: 'requireSponsorship', patterns: [
      { s:35, p:'require[\\s_-]?sponsor' }, { s:33, p:'need[\\s_-]?sponsor' },
      { s:30, p:'visa[\\s_-]?sponsor' },
    ]},
    { key: 'referral', patterns: [
      { s:30, p:'how[\\s_-]?did[\\s_-]?you[\\s_-]?hear' }, { s:28, p:'referred[\\s_-]?by' },
      { s:25, p:'\\breferral\\b' },                         { s:20, p:'\\bsource\\b' },
    ]},
  ];

  const FIELD_MAP = _RAW.map(e => ({
    key: e.key,
    patterns: e.patterns.map(({ s, p }) => ({ score: s, re: new RegExp(p, 'i') })),
  }));

  // ── Text signals ────────────────────────────────────────────────────────────

  function getAncestorLabelText(el) {
    let node = el.parentElement;
    for (let d = 0; d < 6 && node; d++, node = node.parentElement) {
      if (node.tagName === 'LABEL') return node.innerText || '';
      if (node.tagName === 'FIELDSET') {
        const lg = node.querySelector('legend');
        if (lg) return lg.innerText || '';
      }
      const candidates = node.querySelectorAll(
        'label,.label,.field-label,.form-label,legend,[class*="label"],[class*="Label"],[data-label]'
      );
      for (const c of candidates) {
        if (c !== el && !c.contains(el)) {
          const t = (c.innerText || c.getAttribute('data-label') || '').trim();
          if (t) return t;
        }
      }
    }
    return '';
  }

  function getSiblingText(el) {
    let prev = el.previousElementSibling;
    while (prev) {
      if (!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(prev.tagName)) {
        const t = (prev.innerText || '').trim();
        if (t) return t.substring(0, 80);
      }
      prev = prev.previousElementSibling;
    }
    return '';
  }

  function getFieldHint(el) {
    const parts = [
      el.getAttribute('autocomplete') || '',
      el.getAttribute('name') || '',
      el.getAttribute('id') || '',
      el.getAttribute('placeholder') || '',
      el.getAttribute('aria-label') || '',
      el.getAttribute('aria-labelledby')
        ? (document.getElementById(el.getAttribute('aria-labelledby'))?.innerText || '') : '',
      el.getAttribute('data-field') || '',
      el.getAttribute('data-label') || '',
      el.getAttribute('data-name') || '',
      el.getAttribute('title') || '',
      el.getAttribute('data-placeholder') || '',
      getAncestorLabelText(el),
      getSiblingText(el),
    ];

    return parts
      .filter(Boolean)
      .map(s => s.replace(/([a-z])([A-Z])/g, '$1 $2')) // split camelCase
      .join(' ')
      .toLowerCase()
      .replace(/[_\-\.\/\\]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ── Field key detection ─────────────────────────────────────────────────────

  function detectFieldKey(el) {
    const hint = getFieldHint(el);
    if (!hint) return null;

    let bestKey = null, bestScore = 0;
    for (const mapping of FIELD_MAP) {
      for (const { re, score } of mapping.patterns) {
        if (re.test(hint)) {
          const matchPos = hint.search(re);
          const posBonus = matchPos >= 0 ? Math.max(0, 10 - Math.floor(matchPos / 20)) : 0;
          const total = score + posBonus;
          if (total > bestScore) { bestScore = total; bestKey = mapping.key; }
        }
      }
    }
    return bestKey;
  }

  // ── Interactability ─────────────────────────────────────────────────────────

  const SKIP_TYPES = new Set(['hidden','submit','button','reset','file','image','search']);

  function isInteractable(el) {
    if (el.disabled) return false;
    if (el.readOnly) return false;
    if (el.getAttribute('aria-disabled') === 'true') return false;
    const s = window.getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    // Allow offscreen elements (SPA multi-step forms)
    if (r.width === 0 && r.height === 0) {
      const isHiddenInDom = el.offsetParent === null && !el.closest('[style*="position:fixed"],[style*="position: fixed"]');
      return !isHiddenInDom;
    }
    return true;
  }

  // ── Collect fields ──────────────────────────────────────────────────────────

  function collectFields() {
    const sel = 'input, textarea, select';
    const all = Array.from(document.querySelectorAll(sel));

    // Shadow DOM support
    document.querySelectorAll('*').forEach(el => {
      if (el.shadowRoot) all.push(...el.shadowRoot.querySelectorAll(sel));
    });

    const seen = new Set();
    const byKey = new Map();

    for (const el of all) {
      if (seen.has(el)) continue;
      seen.add(el);

      const tag = el.tagName.toLowerCase();
      const type = (el.type || '').toLowerCase();
      if (tag === 'input' && (SKIP_TYPES.has(type) || type === 'checkbox' || type === 'radio')) continue;
      if (!isInteractable(el)) continue;

      const hint = getFieldHint(el);
      const key = detectFieldKey(el);
      if (!key) continue;

      const entry = { el, key, hint, tag, type: type || tag };

      if (!byKey.has(key)) {
        byKey.set(key, entry);
      } else {
        // Prefer element with visible bounding box
        const existing = byKey.get(key);
        const er = existing.el.getBoundingClientRect();
        const nr = el.getBoundingClientRect();
        if (nr.width > 0 && er.width === 0) byKey.set(key, entry);
      }
    }

    return Array.from(byKey.values());
  }

  // ── Native value setter (React/Vue/Angular-safe) ────────────────────────────

  function setNativeValue(el, val) {
    const proto = el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, val);
    else el.value = val;
  }

  function fireEvents(el) {
    ['input','change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true, cancelable: true })));
    ['keydown','keyup','keypress'].forEach(t => el.dispatchEvent(new KeyboardEvent(t, { bubbles: true })));
    el.dispatchEvent(new FocusEvent('blur', { bubbles: true }));

    // React synthetic event shim
    try {
      const rk = Object.keys(el).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance'));
      if (rk) el.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {}
  }

  // ── Select fill ─────────────────────────────────────────────────────────────

  function fillSelect(el, value) {
    const vn = String(value).toLowerCase().trim();
    const strategies = [
      opt => opt.value.toLowerCase().trim() === vn,
      opt => opt.text.toLowerCase().trim() === vn,
      opt => vn.includes(opt.text.toLowerCase().trim()) && opt.text.trim().length > 0,
      opt => opt.text.toLowerCase().trim().includes(vn),
      opt => opt.text.toLowerCase().startsWith(vn.substring(0, 3)),
    ];
    for (const fn of strategies) {
      for (const opt of el.options) {
        if (fn(opt)) {
          el.value = opt.value;
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
      }
    }
    return false;
  }

  // ── Date normalisation ──────────────────────────────────────────────────────

  function normaliseDate(v) {
    const s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.substring(0, 10);
    const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slash) {
      const [, a, b, y] = slash;
      const [m, d] = parseInt(a) > 12 ? [b, a] : [a, b];
      return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toISOString().substring(0, 10);
  }

  // ── Fill a single field ─────────────────────────────────────────────────────

  function fillField(el, value) {
    if (value === null || value === undefined || value === '') return false;
    const tag = el.tagName.toLowerCase();
    const type = (el.type || '').toLowerCase();

    if (tag === 'select') return fillSelect(el, value);

    if (type === 'checkbox') {
      const truthy = /^(true|yes|1|on)$/i.test(String(value));
      if (el.checked !== truthy) {
        el.checked = truthy;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return true;
    }

    if (type === 'radio') {
      const name = el.name;
      const group = name ? document.querySelectorAll(`input[type="radio"][name="${CSS.escape(name)}"]`) : [el];
      const vn = String(value).toLowerCase().trim();
      for (const r of group) {
        if (r.value.toLowerCase().trim() === vn ||
            (r.getAttribute('aria-label') || '').toLowerCase().trim() === vn) {
          r.checked = true;
          r.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
      }
      return false;
    }

    if (type === 'date') {
      setNativeValue(el, normaliseDate(value));
      fireEvents(el);
      return true;
    }

    if (type === 'number') {
      setNativeValue(el, String(value).replace(/[^0-9.\-]/g, ''));
      fireEvents(el);
      return true;
    }

    setNativeValue(el, String(value));
    fireEvents(el);
    return el.value === String(value) || el.value.length > 0;
  }

  // ── Value resolution ────────────────────────────────────────────────────────

  function resolveValue(key, profile) {
    if (key === 'fullName') {
      return [profile.firstName, profile.lastName].filter(Boolean).join(' ') || null;
    }
    const v = profile[key];
    return (v !== undefined && v !== null && v !== '') ? v : null;
  }

  // ── Highlight ───────────────────────────────────────────────────────────────

  function highlight(el) {
    el.style.outline = '2px solid #6366f1';
    el.style.outlineOffset = '2px';
    el.setAttribute('data-formfill', '1');
    setTimeout(() => {
      el.style.outline = '';
      el.style.outlineOffset = '';
      el.removeAttribute('data-formfill');
    }, 3000);
  }

  // ── Core fill ───────────────────────────────────────────────────────────────

  function doFill(profile) {
    const fields = collectFields();
    let filled = 0;
    const details = [];

    for (const f of fields) {
      const value = resolveValue(f.key, profile);
      if (value === null) {
        details.push({ key: f.key, status: 'no-value' });
        continue;
      }
      const ok = fillField(f.el, value);
      if (ok) { filled++; highlight(f.el); }
      details.push({ key: f.key, status: ok ? 'filled' : 'failed', hint: f.hint.substring(0, 40) });
    }

    showToast(
      filled > 0 ? `✓ Filled ${filled} field${filled !== 1 ? 's' : ''}` : 'No matching fields found',
      filled > 0 ? 'success' : 'warning'
    );
    return { filled, total: fields.length, details };
  }

  function doPreview(profile) {
    return collectFields().map(f => ({
      key: f.key,
      hint: f.hint.substring(0, 50),
      value: resolveValue(f.key, profile),
    }));
  }

  // ── Toast ───────────────────────────────────────────────────────────────────

  function showToast(msg, type = 'info') {
    let t = document.getElementById('__ff_toast');
    if (!t) {
      t = document.createElement('div');
      t.id = '__ff_toast';
      t.style.cssText = [
        'position:fixed','bottom:24px','left:50%',
        'transform:translateX(-50%) translateY(80px)',
        'background:#1a1d27','border:1px solid #2e3348','color:#e8eaf6',
        'padding:10px 20px','border-radius:12px','font-size:13px','font-weight:500',
        'box-shadow:0 4px 24px rgba(0,0,0,0.5)','transition:transform 0.25s ease',
        'z-index:2147483647','white-space:nowrap','font-family:-apple-system,sans-serif',
      ].join(';');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.borderColor = type === 'success' ? '#10b981' : type === 'warning' ? '#f59e0b' : '#2e3348';
    t.style.color     = type === 'success' ? '#10b981' : type === 'warning' ? '#f59e0b' : '#e8eaf6';
    setTimeout(() => { t.style.transform = 'translateX(-50%) translateY(0)'; }, 10);
    setTimeout(() => { t.style.transform = 'translateX(-50%) translateY(80px)'; }, 3200);
  }

  // ── Message listener ────────────────────────────────────────────────────────

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    const profile = msg.profile;
    switch (msg.action) {
      case 'trigger_autofill':
      case 'fill':
        if (!profile) { sendResponse({ error: 'No profile' }); return; }
        sendResponse(doFill(profile));
        break;
      case 'preview':
        sendResponse({ fields: doPreview(profile || {}) });
        break;
      case 'ping':
        sendResponse({ ok: true, fields: collectFields().length });
        break;
    }
  });

  // ── SPA re-fill (MutationObserver) ─────────────────────────────────────────

  let _spaTimer = null;
  new MutationObserver(() => {
    clearTimeout(_spaTimer);
    _spaTimer = setTimeout(() => {
      chrome.storage.local.get('__ff_spa_refill', r => {
        if (r.__ff_spa_refill) doFill(r.__ff_spa_refill.profile);
      });
    }, 900);
  }).observe(document.body, { childList: true, subtree: true });

})();
