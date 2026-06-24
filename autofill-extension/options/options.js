// OneClick Apply — Options Page Logic

const PROFILE_FIELDS = [
  'firstName','lastName','email','phone','dob','gender','nationality',
  'address','address2','city','state','country','zip',
  'jobTitle','company','experience','noticePeriod','expectedSalary','currentSalary',
  'skills','summary','coverLetter',
  'university','degree','major','graduationYear','gpa',
  'linkedin','github','portfolio','twitter',
  'workAuth','requireSponsorship'
];

let currentEditId = null;
let currentTab = 'profiles';
let qaEditId = null;

// ── Tab routing ───────────────────────────────────────────────────────────────

function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  document.getElementById('tab-' + tabId)?.classList.add('active');
  document.querySelector(`[data-tab="${tabId}"]`)?.classList.add('active');
  currentTab = tabId;

  if (tabId === 'profiles') loadProfileGrid();
  if (tabId === 'history') loadHistory();
  if (tabId === 'settings') loadSettings();
  if (tabId === 'qa-bank') loadQABank();
}

document.querySelectorAll('.nav-item[data-tab]').forEach(item => {
  item.addEventListener('click', () => switchTab(item.dataset.tab));
});

// ── Profile Grid ──────────────────────────────────────────────────────────────

async function loadProfileGrid() {
  const data = await FFStorage.getData();
  const profiles = data.profiles || [];
  const grid = document.getElementById('profileGrid');
  grid.innerHTML = '';

  if (profiles.length === 0) {
    grid.innerHTML = '<div class="empty-box" style="grid-column:1/-1"><div class="e-icon">👤</div><p>No profiles yet. Create one to get started.</p></div>';
    return;
  }

  profiles.forEach(p => {
    const initials = [(p.firstName||'')[0],(p.lastName||'')[0]].filter(Boolean).join('').toUpperCase() || '?';
    const isActive = p.id === data.activeProfileId;
    const name = [p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unnamed';
    const tags = [p.jobTitle, p.experience ? p.experience + ' yrs exp' : ''].filter(Boolean);

    const card = document.createElement('div');
    card.className = 'profile-card' + (isActive ? ' selected' : '');
    card.innerHTML = `
      ${isActive ? '<span class="active-badge">Active</span>' : ''}
      <div class="pc-header">
        <div class="pc-avatar">${initials}</div>
        <div>
          <div class="pc-name">${name}</div>
          <div class="pc-title">${p.company || 'No company'}</div>
        </div>
      </div>
      <div class="pc-tags">
        ${tags.map(t => `<span class="badge badge-accent">${t}</span>`).join('')}
        ${p.email ? `<span class="badge" style="background:var(--color-surface-2);color:var(--color-text-secondary)">${p.email}</span>` : ''}
      </div>
      <div class="pc-actions">
        <button class="btn btn-secondary btn-sm edit-btn" data-id="${p.id}">Edit</button>
        <button class="btn btn-ghost btn-sm clone-btn" data-id="${p.id}">Clone</button>
        ${!isActive ? `<button class="btn btn-ghost btn-sm activate-btn" data-id="${p.id}">Set Active</button>` : ''}
      </div>
    `;
    grid.appendChild(card);
  });

  grid.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); openEditProfile(btn.dataset.id); });
  });
  grid.querySelectorAll('.clone-btn').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      await FFStorage.cloneProfile(btn.dataset.id);
      loadProfileGrid();
      showToast('Profile cloned');
    });
  });
  grid.querySelectorAll('.activate-btn').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      await FFStorage.setActiveProfile(btn.dataset.id);
      loadProfileGrid();
      showToast('Active profile updated');
    });
  });
}

async function openEditProfile(id) {
  currentEditId = id || null;
  clearProfileForm();

  if (id) {
    const profiles = await FFStorage.getProfiles();
    const p = profiles.find(p => p.id === id);
    if (p) populateProfileForm(p);
    document.getElementById('editProfileTitle').textContent = 'Edit Profile';
    document.getElementById('editingBadge').style.display = 'inline-flex';
    document.getElementById('deleteProfileBtn').style.display = 'inline-flex';
  } else {
    document.getElementById('editProfileTitle').textContent = 'New Profile';
    document.getElementById('editingBadge').style.display = 'none';
    document.getElementById('deleteProfileBtn').style.display = 'none';
  }

  switchTab('edit-profile');
}

function clearProfileForm() {
  document.getElementById('editProfileId').value = '';
  PROFILE_FIELDS.forEach(key => {
    const el = document.getElementById('f-' + key);
    if (el) el.value = '';
  });
}

function populateProfileForm(p) {
  document.getElementById('editProfileId').value = p.id;
  PROFILE_FIELDS.forEach(key => {
    const el = document.getElementById('f-' + key);
    if (el && p[key] !== undefined) el.value = p[key];
  });
}

function readProfileForm() {
  const profile = {};
  PROFILE_FIELDS.forEach(key => {
    const el = document.getElementById('f-' + key);
    if (el) profile[key] = el.value.trim();
  });
  return profile;
}

document.getElementById('profileForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = readProfileForm();
  const id = currentEditId;

  if (id) {
    await FFStorage.updateProfile(id, data);
    showToast('Profile updated ✓', 'success');
  } else {
    await FFStorage.createProfile(data);
    showToast('Profile created ✓', 'success');
  }

  switchTab('profiles');
});

document.getElementById('cancelEditBtn').addEventListener('click', () => switchTab('profiles'));

document.getElementById('deleteProfileBtn').addEventListener('click', async () => {
  if (!currentEditId) return;
  if (!confirm('Delete this profile? This cannot be undone.')) return;
  await FFStorage.deleteProfile(currentEditId);
  showToast('Profile deleted');
  switchTab('profiles');
});

document.getElementById('newProfileBtn').addEventListener('click', () => openEditProfile(null));

// ── Settings ──────────────────────────────────────────────────────────────────

async function loadSettings() {
  const settings = await FFStorage.getSettings();
  document.querySelectorAll('.toggle[data-key]').forEach(toggle => {
    const key = toggle.dataset.key;
    if (settings[key]) toggle.classList.add('on');
    else toggle.classList.remove('on');
  });
}

document.querySelectorAll('.toggle[data-key]').forEach(toggle => {
  toggle.addEventListener('click', async () => {
    toggle.classList.toggle('on');
    const key = toggle.dataset.key;
    const value = toggle.classList.contains('on');
    await FFStorage.updateSettings({ [key]: value });
  });
});

// ── Q&A Bank ──────────────────────────────────────────────────────────────────

async function loadQABank() {
  const items = await FFStorage.getQABank();
  const list = document.getElementById('qaList');
  list.innerHTML = '';

  if (items.length === 0) {
    list.innerHTML = '<div class="empty-box"><div class="e-icon">💬</div><p>No saved Q&A yet. Add answers to common questions for auto-fill.</p></div>';
    return;
  }

  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'qa-item';
    div.innerHTML = `
      <div class="qa-q">${item.question}</div>
      <div class="qa-a">${item.answer.substring(0, 200)}${item.answer.length > 200 ? '…' : ''}</div>
      <div class="qa-actions">
        <button class="btn btn-secondary btn-sm qa-edit" data-id="${item.id}">Edit</button>
        <button class="btn btn-danger btn-sm qa-delete" data-id="${item.id}">Delete</button>
      </div>
    `;
    list.appendChild(div);
  });

  list.querySelectorAll('.qa-edit').forEach(btn => {
    btn.addEventListener('click', async () => {
      const items = await FFStorage.getQABank();
      const item = items.find(i => i.id === btn.dataset.id);
      if (item) {
        qaEditId = item.id;
        document.getElementById('qa-question').value = item.question;
        document.getElementById('qa-answer').value = item.answer;
        document.getElementById('qaForm').style.display = 'block';
        document.getElementById('qaForm').scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  list.querySelectorAll('.qa-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this Q&A?')) return;
      await FFStorage.deleteQAItem(btn.dataset.id);
      loadQABank();
    });
  });
}

document.getElementById('addQABtn').addEventListener('click', () => {
  qaEditId = null;
  document.getElementById('qa-question').value = '';
  document.getElementById('qa-answer').value = '';
  document.getElementById('qaForm').style.display = 'block';
  document.getElementById('qaForm').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('saveQABtn').addEventListener('click', async () => {
  const question = document.getElementById('qa-question').value.trim();
  const answer = document.getElementById('qa-answer').value.trim();
  if (!question || !answer) { showToast('Please fill both fields', 'error'); return; }
  await FFStorage.saveQAItem({ id: qaEditId, question, answer });
  document.getElementById('qaForm').style.display = 'none';
  loadQABank();
  showToast('Saved ✓', 'success');
});

document.getElementById('cancelQABtn').addEventListener('click', () => {
  document.getElementById('qaForm').style.display = 'none';
});

// ── History ───────────────────────────────────────────────────────────────────

async function loadHistory(filter = '') {
  let apps = await FFStorage.getApplications();
  if (filter) {
    const f = filter.toLowerCase();
    apps = apps.filter(a => (a.company || '').toLowerCase().includes(f) || (a.url || '').toLowerCase().includes(f));
  }

  const tbody = document.getElementById('historyTableBody');
  const empty = document.getElementById('historyEmpty');
  tbody.innerHTML = '';

  if (apps.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  apps.forEach(app => {
    const tr = document.createElement('tr');
    const date = new Date(app.date).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
    const domain = app.url ? new URL(app.url).hostname.replace('www.','') : '—';
    tr.innerHTML = `
      <td>
        <div style="font-weight:500;font-size:13px">${(app.company || app.url || 'Unknown').substring(0,50)}</div>
        <div style="font-size:11px;color:var(--color-text-muted)">${domain}</div>
      </td>
      <td style="color:var(--color-text-secondary);font-size:12px">${app.profileName || '—'}</td>
      <td style="color:var(--color-text-secondary);font-size:12px">${date}</td>
      <td>
        <select class="status-select" data-id="${app.id}">
          <option ${app.status==='Applied'?'selected':''}>Applied</option>
          <option ${app.status==='Interview'?'selected':''}>Interview</option>
          <option ${app.status==='Offer'?'selected':''}>Offer</option>
          <option ${app.status==='Rejected'?'selected':''}>Rejected</option>
          <option ${app.status==='Ghosted'?'selected':''}>Ghosted</option>
        </select>
      </td>
      <td>
        ${app.url ? `<a href="${app.url}" target="_blank" style="font-size:12px;color:var(--color-accent)">↗</a>` : ''}
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.status-select').forEach(sel => {
    sel.addEventListener('change', async () => {
      await FFStorage.updateApplicationStatus(sel.dataset.id, sel.value);
    });
  });
}

document.getElementById('historySearch').addEventListener('input', e => loadHistory(e.target.value));

document.getElementById('exportCSVBtn').addEventListener('click', async () => {
  const apps = await FFStorage.getApplications();
  const headers = ['Company', 'URL', 'Profile', 'Date', 'Status'];
  const rows = apps.map(a => [
    (a.company || '').replace(/,/g, ';'),
    a.url || '',
    (a.profileName || '').replace(/,/g, ';'),
    new Date(a.date).toLocaleDateString(),
    a.status || ''
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'formfill-applications.csv'; a.click();
});

// ── Data & Privacy ────────────────────────────────────────────────────────────

document.getElementById('exportDataBtn').addEventListener('click', async () => {
  const json = await FFStorage.exportData();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'formfill-backup.json'; a.click();
  showToast('Data exported ✓', 'success');
});

document.getElementById('importDataBtn').addEventListener('click', () => {
  document.getElementById('importFile').click();
});
document.getElementById('importFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  try {
    await FFStorage.importData(text);
    showToast('Data imported ✓', 'success');
    loadProfileGrid();
  } catch (err) {
    showToast('Import failed — invalid file', 'error');
  }
  e.target.value = '';
});

document.getElementById('clearAllDataBtn').addEventListener('click', async () => {
  if (!confirm('This will permanently delete ALL profiles, history, and settings. Are you sure?')) return;
  if (!confirm('Last warning — this cannot be undone.')) return;
  await chrome.storage.local.remove('formfill_data');
  showToast('All data cleared');
  loadProfileGrid();
});

// ── Toast ─────────────────────────────────────────────────────────────────────

function showToast(msg, type = 'info') {
  let toast = document.getElementById('__options_toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = '__options_toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = 'toast' + (type !== 'info' ? ' ' + type : '');
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── URL tab routing ───────────────────────────────────────────────────────────

const urlParams = new URLSearchParams(window.location.search);
const initTab = urlParams.get('tab');

// ── Init ──────────────────────────────────────────────────────────────────────

async function init() {
  if (initTab === 'setup') {
    openEditProfile(null);
  } else if (initTab && document.getElementById('tab-' + initTab)) {
    switchTab(initTab);
  } else {
    switchTab('profiles');
  }
}

init();
