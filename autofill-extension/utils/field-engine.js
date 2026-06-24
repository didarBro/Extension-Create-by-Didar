// FormFill Pro — Field Detection & Mapping Engine v2
// Robust multi-signal field fingerprinting with scored matching,
// shadow DOM traversal, React/Vue/Angular-aware filling,
// and custom-select / datepicker support.

// ── Field map ─────────────────────────────────────────────────────────────────
// Each entry has:
//   key      — canonical profile key
//   patterns — array of { re, score } objects (higher score = more specific)
//   type     — expected input type hint

const _RAW_FIELD_MAP = [
  // ── Name ──────────────────────────────────────────────────────────────────
  { key: 'firstName', type: 'text', patterns: [
    { s: 30, p: 'first[\\s_-]?name' }, { s: 28, p: 'given[\\s_-]?name' },
    { s: 25, p: '\\bfname\\b' },       { s: 20, p: '\\bfirst\\b' },
    { s: 18, p: 'forename' },
  ]},
  { key: 'lastName', type: 'text', patterns: [
    { s: 30, p: 'last[\\s_-]?name' },  { s: 28, p: 'sur[\\s_-]?name' },
    { s: 28, p: 'family[\\s_-]?name' },{ s: 25, p: '\\blname\\b' },
    { s: 20, p: '\\blast\\b' },
  ]},
  { key: 'middleName', type: 'text', patterns: [
    { s: 30, p: 'middle[\\s_-]?name' },{ s: 25, p: '\\bmname\\b' },
    { s: 20, p: '\\bmiddle\\b' },
  ]},
  { key: 'fullName', type: 'text', patterns: [
    { s: 32, p: 'full[\\s_-]?name' },  { s: 30, p: 'complete[\\s_-]?name' },
    { s: 28, p: 'applicant[\\s_-]?name' },{ s: 28, p: 'your[\\s_-]?name' },
    { s: 20, p: '^name$' },             { s: 15, p: '\\bname\\b' },
    { s: 22, p: 'candidate[\\s_-]?name' },
  ]},

  // ── Contact ───────────────────────────────────────────────────────────────
  { key: 'email', type: 'email', patterns: [
    { s: 32, p: 'e[\\s_-]?mail[\\s_-]?address' }, { s: 28, p: '\\bemail\\b' },
    { s: 25, p: 'electronic[\\s_-]?mail' },        { s: 20, p: '\\be-mail\\b' },
    { s: 18, p: 'email_address' },
  ]},
  { key: 'phone', type: 'tel', patterns: [
    { s: 30, p: 'phone[\\s_-]?number' }, { s: 28, p: 'contact[\\s_-]?number' },
    { s: 25, p: 'mobile[\\s_-]?number' },{ s: 22, p: '\\btelephone\\b' },
    { s: 20, p: '\\bmobile\\b' },         { s: 20, p: '\\bcell\\b' },
    { s: 18, p: '\\bphone\\b' },
  ]},
  { key: 'phoneAlt', type: 'tel', patterns: [
    { s: 32, p: 'alternate[\\s_-]?phone' }, { s: 32, p: 'secondary[\\s_-]?phone' },
    { s: 30, p: 'other[\\s_-]?phone' },     { s: 28, p: 'alt[\\s_-]?phone' },
  ]},

  // ── Address ───────────────────────────────────────────────────────────────
  { key: 'address', type: 'text', patterns: [
    { s: 32, p: 'street[\\s_-]?address' },  { s: 30, p: 'address[\\s_-]?line[\\s_-]?1' },
    { s: 28, p: 'address[\\s_-]?1' },       { s: 25, p: '\\baddr1\\b' },
    { s: 20, p: '\\baddress\\b' },           { s: 18, p: '\\baddr\\b' },
  ]},
  { key: 'address2', type: 'text', patterns: [
    { s: 32, p: 'address[\\s_-]?line[\\s_-]?2' }, { s: 30, p: 'address[\\s_-]?2' },
    { s: 25, p: '\\bapt\\.?\\b' },                { s: 25, p: '\\bsuite\\b' },
    { s: 25, p: '\\bunit\\b' },                   { s: 22, p: 'apartment' },
    { s: 20, p: '\\bfloor\\b' },
  ]},
  { key: 'city', type: 'text', patterns: [
    { s: 25, p: '\\bcity\\b' }, { s: 22, p: '\\btown\\b' },
    { s: 22, p: 'municipality' },{ s: 20, p: '\\bdistrict\\b' },
  ]},
  { key: 'state', type: 'text', patterns: [
    { s: 25, p: '^state$' },   { s: 22, p: '\\bprovince\\b' },
    { s: 22, p: '\\bregion\\b' },{ s: 20, p: '\\bstate\\b' },
    { s: 18, p: '\\bdivision\\b' },
  ]},
  { key: 'country', type: 'text', patterns: [
    { s: 25, p: '\\bcountry\\b' }, { s: 20, p: '\\bnation\\b' },
  ]},
  { key: 'zip', type: 'text', patterns: [
    { s: 28, p: 'zip[\\s_-]?code' },   { s: 28, p: 'postal[\\s_-]?code' },
    { s: 25, p: '\\bpostcode\\b' },     { s: 25, p: 'pin[\\s_-]?code' },
    { s: 20, p: '\\bpostal\\b' },       { s: 18, p: '\\bzip\\b' },
  ]},

  // ── Identity ──────────────────────────────────────────────────────────────
  { key: 'dob', type: 'date', patterns: [
    { s: 32, p: 'date[\\s_-]?of[\\s_-]?birth' }, { s: 30, p: 'birth[\\s_-]?date' },
    { s: 28, p: '\\bdob\\b' },                   { s: 25, p: '\\bbirthday\\b' },
    { s: 22, p: 'date[\\s_-]?born' },
  ]},
  { key: 'gender', type: 'select', patterns: [
    { s: 22, p: '\\bgender\\b' }, { s: 18, p: '\\bsex\\b' },
  ]},
  { key: 'nationality', type: 'text', patterns: [
    { s: 28, p: '\\bnationality\\b' }, { s: 25, p: '\\bcitizenship\\b' },
    { s: 22, p: '\\bcitizen\\b' },
  ]},

  // ── Professional ──────────────────────────────────────────────────────────
  { key: 'jobTitle', type: 'text', patterns: [
    { s: 32, p: 'current[\\s_-]?title' },  { s: 30, p: 'job[\\s_-]?title' },
    { s: 28, p: '\\bdesignation\\b' },     { s: 25, p: '\\bposition\\b' },
    { s: 22, p: '\\boccupation\\b' },      { s: 20, p: '\\brole\\b' },
    { s: 18, p: '\\btitle\\b' },
  ]},
  { key: 'company', type: 'text', patterns: [
    { s: 32, p: 'current[\\s_-]?company' },{ s: 32, p: 'current[\\s_-]?employer' },
    { s: 30, p: '\\borganization\\b' },    { s: 28, p: '\\borganisation\\b' },
    { s: 25, p: '\\bemployer\\b' },         { s: 22, p: '\\bcompany\\b' },
    { s: 20, p: '\\bfirm\\b' },
  ]},
  { key: 'experience', type: 'text', patterns: [
    { s: 32, p: 'years[\\s_-]?of[\\s_-]?exp' },  { s: 30, p: 'total[\\s_-]?exp' },
    { s: 30, p: 'work[\\s_-]?exp' },              { s: 28, p: 'years[\\s_-]?exp' },
    { s: 25, p: '\\bexperience\\b' },
  ]},
  { key: 'expectedSalary', type: 'text', patterns: [
    { s: 35, p: 'expected[\\s_-]?salary' },  { s: 35, p: 'desired[\\s_-]?salary' },
    { s: 33, p: 'salary[\\s_-]?expectation' },{ s: 32, p: 'ctc[\\s_-]?expect' },
    { s: 30, p: 'expected[\\s_-]?ctc' },     { s: 28, p: '\\bcompensation\\b' },
    { s: 25, p: 'salary[\\s_-]?req' },
  ]},
  { key: 'currentSalary', type: 'text', patterns: [
    { s: 35, p: 'current[\\s_-]?salary' }, { s: 35, p: 'current[\\s_-]?ctc' },
    { s: 33, p: 'present[\\s_-]?ctc' },    { s: 30, p: 'current[\\s_-]?comp' },
    { s: 28, p: 'annual[\\s_-]?salary' },
  ]},
  { key: 'noticePeriod', type: 'text', patterns: [
    { s: 32, p: 'notice[\\s_-]?period' }, { s: 30, p: 'join[\\s_-]?time' },
    { s: 28, p: 'available[\\s_-]?from' },{ s: 28, p: 'earliest[\\s_-]?start' },
    { s: 25, p: '\\bavailability\\b' },    { s: 22, p: 'start[\\s_-]?date' },
    { s: 20, p: 'joining[\\s_-]?date' },
  ]},
  { key: 'skills', type: 'textarea', patterns: [
    { s: 30, p: 'technical[\\s_-]?skills' }, { s: 28, p: 'key[\\s_-]?skills' },
    { s: 25, p: '\\bcompetencies\\b' },       { s: 25, p: '\\bexpertise\\b' },
    { s: 22, p: '\\bskills\\b' },
  ]},
  { key: 'summary', type: 'textarea', patterns: [
    { s: 32, p: 'profile[\\s_-]?summary' }, { s: 30, p: 'career[\\s_-]?objective' },
    { s: 28, p: 'about[\\s_-]?me' },        { s: 25, p: '\\boverview\\b' },
    { s: 25, p: '\\bobjective\\b' },         { s: 22, p: '\\bsummary\\b' },
    { s: 20, p: '\\bbio\\b' },              { s: 18, p: '\\bbrief\\b' },
  ]},
  { key: 'coverLetter', type: 'textarea', patterns: [
    { s: 32, p: 'cover[\\s_-]?letter' }, { s: 30, p: 'motivation[\\s_-]?letter' },
    { s: 28, p: 'why[\\s_-]?apply' },    { s: 28, p: 'why[\\s_-]?interest' },
    { s: 25, p: 'tell[\\s_-]?us[\\s_-]?about' }, { s: 22, p: '\\bmotivation\\b' },
  ]},

  // ── Education ─────────────────────────────────────────────────────────────
  { key: 'university', type: 'text', patterns: [
    { s: 28, p: '\\buniversity\\b' },  { s: 25, p: '\\bcollege\\b' },
    { s: 25, p: '\\binstitution\\b' }, { s: 22, p: 'alma[\\s_-]?mater' },
    { s: 20, p: '\\bschool\\b' },
  ]},
  { key: 'degree', type: 'text', patterns: [
    { s: 30, p: 'highest[\\s_-]?education' }, { s: 28, p: 'education[\\s_-]?level' },
    { s: 25, p: '\\bqualification\\b' },       { s: 22, p: '\\bdegree\\b' },
  ]},
  { key: 'major', type: 'text', patterns: [
    { s: 30, p: 'field[\\s_-]?of[\\s_-]?study' }, { s: 28, p: '\\bspecialization\\b' },
    { s: 25, p: '\\bdiscipline\\b' },              { s: 22, p: '\\bmajor\\b' },
    { s: 20, p: '\\bsubject\\b' },
  ]},
  { key: 'graduationYear', type: 'text', patterns: [
    { s: 32, p: 'graduation[\\s_-]?year' }, { s: 30, p: 'year[\\s_-]?of[\\s_-]?passing' },
    { s: 28, p: 'passing[\\s_-]?year' },    { s: 25, p: 'grad[\\s_-]?year' },
  ]},
  { key: 'gpa', type: 'text', patterns: [
    { s: 25, p: '\\bcgpa\\b' },     { s: 22, p: '\\bgpa\\b' },
    { s: 20, p: '\\bpercentage\\b' },{ s: 18, p: '\\bmarks\\b' },
    { s: 18, p: '\\bgrade\\b' },    { s: 18, p: '\\bresult\\b' },
  ]},

  // ── Social / Links ────────────────────────────────────────────────────────
  { key: 'linkedin', type: 'url', patterns: [
    { s: 30, p: 'linkedin[\\s_-]?profile' }, { s: 28, p: 'li[\\s_-]?profile' },
    { s: 25, p: '\\blinkedin\\b' },           { s: 20, p: 'linked[\\s_-]?in' },
  ]},
  { key: 'github', type: 'url', patterns: [
    { s: 28, p: 'github[\\s_-]?profile' }, { s: 25, p: '\\bgithub\\b' },
    { s: 20, p: 'git[\\s_-]?hub' },
  ]},
  { key: 'portfolio', type: 'url', patterns: [
    { s: 30, p: 'personal[\\s_-]?website' }, { s: 28, p: 'personal[\\s_-]?site' },
    { s: 25, p: '\\bportfolio\\b' },          { s: 22, p: '\\bhomepage\\b' },
    { s: 22, p: '\\bwebsite\\b' },            { s: 18, p: '\\bblog\\b' },
  ]},
  { key: 'twitter', type: 'url', patterns: [
    { s: 25, p: '\\btwitter\\b' }, { s: 22, p: 'x[\\s_-]?handle' },
    { s: 20, p: '\\btwitter handle\\b' },
  ]},

  // ── Work auth ─────────────────────────────────────────────────────────────
  { key: 'workAuth', type: 'select', patterns: [
    { s: 35, p: 'authorized[\\s_-]?to[\\s_-]?work' }, { s: 33, p: 'right[\\s_-]?to[\\s_-]?work' },
    { s: 32, p: 'work[\\s_-]?authorization' },         { s: 30, p: 'work[\\s_-]?permit' },
    { s: 28, p: 'work[\\s_-]?eligibility' },           { s: 25, p: '\\bsponsorship\\b' },
    { s: 22, p: '\\bvisa\\b' },
  ]},
  { key: 'requireSponsorship', type: 'select', patterns: [
    { s: 35, p: 'require[\\s_-]?sponsor' }, { s: 33, p: 'need[\\s_-]?sponsor' },
    { s: 30, p: 'visa[\\s_-]?sponsor' },
  ]},

  // ── Misc ──────────────────────────────────────────────────────────────────
  { key: 'referral', type: 'text', patterns: [
    { s: 30, p: 'how[\\s_-]?did[\\s_-]?you[\\s_-]?hear' }, { s: 28, p: 'referred[\\s_-]?by' },
    { s: 25, p: '\\breferral\\b' },                         { s: 20, p: '\\bsource\\b' },
  ]},
];

// Pre-compile all regexes once at load time
const FIELD_MAP = _RAW_FIELD_MAP.map(entry => ({
  ...entry,
  patterns: entry.patterns.map(({ s, p }) => ({ score: s, re: new RegExp(p, 'i') })),
}));

// ── Context text helpers ──────────────────────────────────────────────────────

/**
 * Walk up ancestors looking for a <label>, fieldset legend, or
 * a container whose own text content looks like a label.
 */
function getAncestorLabelText(el) {
  let node = el.parentElement;
  for (let depth = 0; depth < 6 && node; depth++, node = node.parentElement) {
    // Direct label ancestor
    if (node.tagName === 'LABEL') return node.innerText || '';

    // Fieldset legend
    if (node.tagName === 'FIELDSET') {
      const legend = node.querySelector('legend');
      if (legend) return legend.innerText || '';
    }

    // Common label-ish children that aren't the field itself
    const labelCandidates = node.querySelectorAll(
      'label, .label, .field-label, .form-label, legend, ' +
      '[class*="label"], [class*="Label"], [data-label]'
    );
    for (const lbl of labelCandidates) {
      if (lbl !== el && !lbl.contains(el)) {
        const t = (lbl.innerText || lbl.getAttribute('data-label') || '').trim();
        if (t) return t;
      }
    }
  }
  return '';
}

function getSiblingText(el) {
  // Previous sibling text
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

/**
 * Attempt to read from a shadow host that wraps the element.
 */
function getShadowHostHint(el) {
  let node = el.getRootNode();
  if (node instanceof ShadowRoot) {
    const host = node.host;
    return host.getAttribute('label') || host.getAttribute('aria-label') || '';
  }
  return '';
}

/**
 * Compose all text signals for a field into one normalised string,
 * with the most reliable sources listed first.
 */
function getFieldHint(el) {
  const raw = [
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
    // DOM-walking signals (slower, so last)
    getAncestorLabelText(el),
    getSiblingText(el),
    getShadowHostHint(el),
  ];

  return raw
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    // Normalise separators so "first_name", "first-name", "firstName", "first name" all match
    .replace(/([a-z])([A-Z])/g, '$1 $2') // camelCase split before lowercasing — applied after .toLowerCase() so we handle the original
    .replace(/[_\-\.\/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Re-run camelCase split before toLowerCase
function getFieldHintRobust(el) {
  const raw = [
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
    getShadowHostHint(el),
  ]
    .filter(Boolean)
    .map(s => s.replace(/([a-z])([A-Z])/g, '$1 $2')) // split camelCase
    .join(' ')
    .toLowerCase()
    .replace(/[_\-\.\/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return raw;
}

// ── Field matching ────────────────────────────────────────────────────────────

function detectFieldKey(el) {
  const hint = getFieldHintRobust(el);
  if (!hint) return null;

  let bestKey = null;
  let bestScore = 0;

  for (const mapping of FIELD_MAP) {
    for (const { re, score } of mapping.patterns) {
      if (re.test(hint)) {
        // Bonus for early position in hint (more reliable sources come first)
        const matchPos = hint.search(re);
        const posBonus = matchPos === -1 ? 0 : Math.max(0, 10 - Math.floor(matchPos / 20));
        const total = score + posBonus;
        if (total > bestScore) {
          bestScore = total;
          bestKey = mapping.key;
        }
      }
    }
  }

  return bestKey;
}

// ── Visibility / interactability ──────────────────────────────────────────────

function isInteractable(el) {
  if (el.disabled || el.readOnly) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  if (el.getAttribute('aria-readonly') === 'true') return false;

  // Computed visibility
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;

  // Bounding box (works for most cases; skip for offscreen SPA steps)
  const rect = el.getBoundingClientRect();
  const hasSize = rect.width > 0 && rect.height > 0;
  const isOffscreenSPA = rect.width === 0 && rect.height === 0 &&
    el.closest('[aria-hidden="false"], [style*="display: block"], .active, .visible, .step');
  if (!hasSize && !isOffscreenSPA) return false;

  return true;
}

// ── Collect all fillable fields ───────────────────────────────────────────────

const EXCLUDE_TYPES = new Set([
  'hidden','submit','button','reset','file','image','search'
]);

function collectFields(root = document) {
  const sel = 'input, textarea, select';
  const rawEls = Array.from(root.querySelectorAll(sel));

  // Also search open shadow roots (common in web components / design systems)
  const shadowRoots = [];
  root.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) shadowRoots.push(el.shadowRoot);
  });
  for (const sr of shadowRoots) {
    rawEls.push(...sr.querySelectorAll(sel));
  }

  const seen = new Set();
  const results = [];

  for (const el of rawEls) {
    if (seen.has(el)) continue;
    seen.add(el);

    const tag = el.tagName.toLowerCase();
    const type = (el.type || '').toLowerCase();

    if (tag === 'input' && (EXCLUDE_TYPES.has(type) || type === 'checkbox' || type === 'radio')) {
      // Checkboxes and radios handled separately if needed
      continue;
    }
    if (!isInteractable(el)) continue;

    const hint = getFieldHintRobust(el);
    const key = detectFieldKey(el);

    results.push({ el, key, hint, tag, type: type || tag });
  }

  // Deduplicate by key — prefer visible, first occurrence
  const byKey = new Map();
  for (const f of results) {
    if (!f.key) continue;
    if (!byKey.has(f.key)) {
      byKey.set(f.key, f);
    } else {
      // Prefer the element that is actually visible on screen
      const existing = byKey.get(f.key);
      const existingRect = existing.el.getBoundingClientRect();
      const newRect = f.el.getBoundingClientRect();
      if (newRect.width > 0 && existingRect.width === 0) {
        byKey.set(f.key, f);
      }
    }
  }

  return Array.from(byKey.values());
}

// ── React / Vue / Angular-aware value setter ──────────────────────────────────

function setNativeValue(el, value) {
  const proto = el.tagName === 'TEXTAREA'
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;

  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && descriptor.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
}

function fireEvents(el, includeKeyEvents = true) {
  el.dispatchEvent(new Event('input',  { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
  if (includeKeyEvents) {
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup',   { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keypress',{ bubbles: true }));
  }
  el.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
}

// ── Select / dropdown fill ────────────────────────────────────────────────────

function fillSelect(el, value) {
  const vNorm = String(value).toLowerCase().trim();

  // Exact value match first
  for (const opt of el.options) {
    if (opt.value.toLowerCase().trim() === vNorm) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }

  // Exact text match
  for (const opt of el.options) {
    if (opt.text.toLowerCase().trim() === vNorm) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }

  // Partial text — value contains option text
  for (const opt of el.options) {
    const optNorm = opt.text.toLowerCase().trim();
    if (optNorm && vNorm.includes(optNorm)) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }

  // Partial text — option text contains value
  for (const opt of el.options) {
    const optNorm = opt.text.toLowerCase().trim();
    if (optNorm && optNorm.includes(vNorm)) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }

  // Fuzzy: starts-with match
  for (const opt of el.options) {
    if (opt.text.toLowerCase().startsWith(vNorm.substring(0, 3))) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }

  return false;
}

// ── Date field fill ───────────────────────────────────────────────────────────

/**
 * Normalise a date value to the format an <input type="date"> expects: YYYY-MM-DD.
 * Accepts:
 *   - ISO strings: "1990-05-15", "1990-05-15T00:00:00Z"
 *   - US format:   "05/15/1990"
 *   - EU format:   "15/05/1990" (ambiguous — assumed if day > 12)
 *   - Partial:     "1990-05", "May 1990"
 */
function normaliseDateValue(value) {
  if (!value) return value;
  const s = String(value).trim();

  // Already ISO date
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // ISO datetime
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.substring(0, 10);

  // MM/DD/YYYY or DD/MM/YYYY
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const [, a, b, year] = slash;
    // If first part > 12, it must be a day (DD/MM/YYYY)
    const [month, day] = parseInt(a) > 12 ? [b, a] : [a, b];
    return `${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
  }

  // YYYY/MM/DD
  const ymd = s.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}`;

  // Try native Date parse as fallback
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return d.toISOString().substring(0, 10);
  }

  return s; // Return as-is and let the browser sort it out
}

// ── Main fill function ────────────────────────────────────────────────────────

function fillField(el, value) {
  if (value === null || value === undefined || value === '') return false;

  const tag = el.tagName.toLowerCase();
  const type = (el.type || '').toLowerCase();

  // Native <select>
  if (tag === 'select') return fillSelect(el, value);

  // Checkbox
  if (type === 'checkbox') {
    const truthy = /^(true|yes|1|on)$/i.test(String(value));
    if (el.checked !== truthy) {
      el.checked = truthy;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  }

  // Radio group
  if (type === 'radio') {
    const name = el.name || el.getAttribute('name');
    const radios = name
      ? document.querySelectorAll(`input[type="radio"][name="${CSS.escape(name)}"]`)
      : [el];
    const vNorm = String(value).toLowerCase().trim();
    for (const radio of radios) {
      if (radio.value.toLowerCase().trim() === vNorm ||
          radio.getAttribute('aria-label')?.toLowerCase().trim() === vNorm) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  // Date inputs
  if (type === 'date') {
    const dateVal = normaliseDateValue(value);
    setNativeValue(el, dateVal);
    fireEvents(el, false);
    return true;
  }

  // Number inputs — strip non-numeric characters
  if (type === 'number') {
    const numVal = String(value).replace(/[^0-9.\-]/g, '');
    setNativeValue(el, numVal);
    fireEvents(el, true);
    return true;
  }

  // Phone — keep digits, spaces, +, -, (, )
  if (type === 'tel') {
    setNativeValue(el, String(value));
    fireEvents(el, true);
    return true;
  }

  // Text, email, url, textarea
  setNativeValue(el, String(value));
  fireEvents(el, true);

  // Extra: trigger React synthetic event if __reactFiber present
  try {
    const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance'));
    if (fiberKey) {
      const nativeInputEvent = new Event('input', { bubbles: true });
      Object.defineProperty(nativeInputEvent, 'target', { writable: false, value: el });
      el.dispatchEvent(nativeInputEvent);
    }
  } catch (_) { /* React not present */ }

  return el.value === String(value) || el.value.length > 0;
}

// ── Custom / ARIA combobox fill ───────────────────────────────────────────────
// Some modern UI libraries render non-native selects as div-based widgets.
// This provides best-effort support by clicking and typing.

function fillCustomDropdown(el, value) {
  // Check if this is a custom widget (role="combobox", role="listbox" trigger, etc.)
  const trigger = el.closest('[role="combobox"]') ||
                  el.closest('[role="listbox"]') ||
                  el.querySelector('[role="combobox"]');
  if (!trigger) return false;

  try {
    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: value[0], bubbles: true }));
    return true;
  } catch (_) {
    return false;
  }
}

// ── Value resolution ──────────────────────────────────────────────────────────

function resolveValue(key, profile) {
  const computed = {
    fullName: () => [profile.firstName, profile.lastName].filter(Boolean).join(' ') || null,
  };

  if (computed[key]) return computed[key]();
  const v = profile[key];
  return (v !== undefined && v !== null && v !== '') ? v : null;
}

// ── Preview (no fill) ─────────────────────────────────────────────────────────

function previewFields(profile) {
  return collectFields().map(field => {
    const value = resolveValue(field.key, profile);
    return {
      key: field.key,
      hint: field.hint.substring(0, 60),
      value: value ? String(value).substring(0, 60) : null,
      status: value ? 'ready' : 'missing',
      tag: field.tag,
      type: field.type,
    };
  });
}

// ── Highlight ─────────────────────────────────────────────────────────────────

function highlightField(el, state = 'filled') {
  const colors = { filled: '#6366f1', warning: '#f59e0b', error: '#ef4444' };
  el.style.outline = `2px solid ${colors[state] || colors.filled}`;
  el.style.outlineOffset = '2px';
  el.style.borderRadius = '3px';
  el.setAttribute('data-formfill', state);
  setTimeout(() => {
    el.style.outline = '';
    el.style.outlineOffset = '';
    el.style.borderRadius = '';
    el.removeAttribute('data-formfill');
  }, 3000);
}

function clearHighlights() {
  document.querySelectorAll('[data-formfill]').forEach(el => {
    el.style.outline = '';
    el.style.outlineOffset = '';
    el.style.borderRadius = '';
    el.removeAttribute('data-formfill');
  });
}

// ── Main autofill entry point ─────────────────────────────────────────────────

function autofillPage(profile, options = {}) {
  const fields = collectFields();
  const results = { filled: 0, skipped: 0, failed: 0, total: fields.length, details: [] };

  for (const field of fields) {
    const value = resolveValue(field.key, profile);

    if (value === null || value === undefined) {
      results.skipped++;
      results.details.push({ key: field.key, hint: field.hint, status: 'no-value' });
      continue;
    }

    const success = fillField(field.el, value);

    if (success) {
      results.filled++;
      if (options.highlight !== false) highlightField(field.el, 'filled');
      results.details.push({
        key: field.key,
        value: String(value).substring(0, 40),
        status: 'filled',
        hint: field.hint.substring(0, 40),
      });
    } else {
      results.failed++;
      if (options.highlight !== false) highlightField(field.el, 'warning');
      results.details.push({ key: field.key, status: 'failed', hint: field.hint.substring(0, 40) });
    }
  }

  return results;
}

// ── Export ────────────────────────────────────────────────────────────────────

window.FFEngine = {
  collectFields,
  autofillPage,
  previewFields,
  highlightField,
  clearHighlights,
  // Exposed for debugging in DevTools console
  _getFieldHint: getFieldHintRobust,
  _detectFieldKey: detectFieldKey,
};
