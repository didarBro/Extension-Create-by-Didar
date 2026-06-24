// OneClick Apply — Popup Logic

let activeProfile = null;
let allProfiles = [];
let pageFieldCount = 0;
let showingPreview = false;

async function init() {
  const data = await FFStorage.getData();
  allProfiles = data.profiles || [];
  activeProfile = allProfiles.find(p => p.id === data.activeProfileId) || allProfiles[0] || null;

  const appCount = (data.applications || []).length;
  document.getElementById('appCount').textContent = appCount;

  if (!activeProfile || allProfiles.length === 0) {
    document.getElementById('emptyState').style.display = 'block';
    document.getElementById('mainContent').style.display = 'none';
    return;
  }

  renderActiveProfile(activeProfile);
  renderProfileDropdown(allProfiles, data.activeProfileId);
  await pingPage();
}

function renderActiveProfile(p) {
  const initials = getInitials(p.firstName, p.lastName);
  document.getElementById('profileAvatar').textContent = initials;
  document.getElementById('profileName').textContent = [p.firstName, p.lastName].filter(Boolean).join(' ') || p.name || 'Unnamed';
  document.getElementById('profileMeta').textContent = [p.jobTitle, p.company].filter(Boolean).join(' · ') || 'No title set';
}

function getInitials(first, last) {
  return [(first || '')[0], (last || '')[0]].filter(Boolean).join('').toUpperCase() || '?';
}

function renderProfileDropdown(profiles, activeId) {
  const list = document.getElementById('profileList');
  list.innerHTML = '';
  profiles.forEach(p => {
    const el = document.createElement('div');
    el.className = 'profile-item' + (p.id === activeId ? ' active' : '');
    const initials = getInitials(p.firstName, p.lastName);
    el.innerHTML = `
      <div class="profile-item-avatar">${initials}</div>
      <div class="profile-info">
        <div class="profile-name">${[p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unnamed'}</div>
        <div class="profile-meta">${p.jobTitle || 'No title'}</div>
      </div>
      <span class="profile-item-check">✓</span>
    `;
    el.addEventListener('click', async () => {
      await FFStorage.setActiveProfile(p.id);
      activeProfile = p;
      renderActiveProfile(p);
      document.getElementById('profileDropdown').classList.remove('open');
      document.querySelectorAll('.profile-item').forEach(i => i.classList.remove('active'));
      el.classList.add('active');
      await pingPage();
    });
    list.appendChild(el);
  });
}

async function pingPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) { setStatus(false); return; }

    chrome.tabs.sendMessage(tab.id, { action: 'ping' }, response => {
      if (chrome.runtime.lastError || !response) {
        setStatus(false);
        document.getElementById('fieldCount').textContent = '—';
        document.getElementById('fillableCount').textContent = '—';
        return;
      }
      const total = response.fields || 0;
      pageFieldCount = total;
      document.getElementById('fieldCount').textContent = total;
      document.getElementById('fillableCount').textContent = total;
      setStatus(true, total);

      if (total === 0) {
        document.getElementById('fillBtnSub').textContent = 'No form fields detected on this page';
        document.getElementById('fillBtn').disabled = true;
      } else {
        document.getElementById('fillBtnSub').textContent = `${total} fields detected · Alt+F shortcut`;
        document.getElementById('fillBtn').disabled = false;
      }
    });
  } catch (e) {
    setStatus(false);
  }
}

function setStatus(active, fieldCount) {
  const dot = document.getElementById('statusDot');
  const label = document.getElementById('statusLabel');
  if (active) {
    dot.className = 'status-dot';
    label.textContent = fieldCount > 0 ? `${fieldCount} fields on this page` : 'No form found';
  } else {
    dot.className = 'status-dot inactive';
    label.textContent = 'Cannot access this page';
  }
}

async function triggerPreview() {
  if (!activeProfile) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  chrome.tabs.sendMessage(tab.id, { action: 'preview', profile: activeProfile }, response => {
    if (!response?.fields?.length) {
      triggerFill();
      return;
    }
    const fields = response.fields;
    const list = document.getElementById('previewList');
    list.innerHTML = '';
    fields.forEach(f => {
      const div = document.createElement('div');
      div.className = 'preview-item';
      const ready = f.value !== null && f.value !== undefined && f.value !== '';
      div.innerHTML = `
        <div class="preview-dot ${ready ? 'ready' : 'missing'}"></div>
        <div class="preview-key">${f.key}</div>
        <div class="preview-val ${ready ? '' : 'empty'}">${ready ? String(f.value).substring(0, 50) : 'Not set'}</div>
      `;
      list.appendChild(div);
    });
    document.getElementById('previewPanel').classList.add('visible');
    document.getElementById('fillSection').style.display = 'none';
    showingPreview = true;
  });
}

async function triggerFill() {
  if (!activeProfile) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  const btn = document.getElementById('fillBtn');
  btn.disabled = true;
  document.getElementById('fillBtnIcon').innerHTML = '<div class="spinner"></div>';
  document.getElementById('fillBtnText').textContent = 'Filling…';

  chrome.tabs.sendMessage(tab.id, { action: 'fill', profile: activeProfile }, async response => {
    btn.disabled = false;
    document.getElementById('fillBtnIcon').textContent = '⚡';
    document.getElementById('fillBtnText').textContent = 'Fill this form';
    hidePreview();

    if (response?.filled > 0) {
      const settings = await FFStorage.getSettings();
      if (settings.trackApplications) {
        // Try to log application
        const url = tab.url;
        const title = tab.title;
        await FFStorage.logApplication({ url, company: title, profileId: activeProfile.id, profileName: [activeProfile.firstName, activeProfile.lastName].filter(Boolean).join(' ') });
        const appCount = (await FFStorage.getApplications()).length;
        document.getElementById('appCount').textContent = appCount;
      }
    }
  });
}

function hidePreview() {
  document.getElementById('previewPanel').classList.remove('visible');
  document.getElementById('fillSection').style.display = 'block';
  showingPreview = false;
}

// ── Event Listeners ───────────────────────────────────────────────────────────

document.getElementById('profileSelector').addEventListener('click', () => {
  document.getElementById('profileDropdown').classList.toggle('open');
});
document.getElementById('closeDropdown').addEventListener('click', () => {
  document.getElementById('profileDropdown').classList.remove('open');
});
document.getElementById('addProfileBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
document.getElementById('settingsBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
document.getElementById('optionsBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
document.getElementById('historyBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html?tab=history') });
  window.close();
});
document.getElementById('createFirstProfile')?.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html?tab=setup') });
  window.close();
});

document.getElementById('fillBtn').addEventListener('click', async () => {
  const settings = await FFStorage.getSettings();
  if (settings.showPreview) {
    triggerPreview();
  } else {
    triggerFill();
  }
});
document.getElementById('confirmFill').addEventListener('click', triggerFill);
document.getElementById('cancelPreview').addEventListener('click', hidePreview);

// Init
init();
