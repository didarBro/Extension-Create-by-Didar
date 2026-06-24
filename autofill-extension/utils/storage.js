// FormFill Pro — Storage & Profile Management

const STORAGE_KEY = 'formfill_data';

const DEFAULT_DATA = {
  profiles: [],
  activeProfileId: null,
  settings: {
    autoDetect: true,
    showPreview: true,
    highlightFields: true,
    trackApplications: true,
    keyboardShortcut: true,
    passphrase: null
  },
  applications: [],
  qaBank: []
};

// ── Storage helpers ────────────────────────────────────────────────────────────

async function getData() {
  return new Promise(resolve => {
    chrome.storage.local.get(STORAGE_KEY, result => {
      const data = result[STORAGE_KEY];
      if (!data) {
        resolve(structuredClone(DEFAULT_DATA));
      } else {
        resolve({ ...structuredClone(DEFAULT_DATA), ...data });
      }
    });
  });
}

async function setData(data) {
  return new Promise(resolve => {
    chrome.storage.local.set({ [STORAGE_KEY]: data }, resolve);
  });
}

// ── Profile CRUD ───────────────────────────────────────────────────────────────

async function getProfiles() {
  const data = await getData();
  return data.profiles || [];
}

async function getActiveProfile() {
  const data = await getData();
  if (!data.activeProfileId || !data.profiles.length) return null;
  return data.profiles.find(p => p.id === data.activeProfileId) || data.profiles[0];
}

async function createProfile(profileData) {
  const data = await getData();
  const profile = {
    id: 'profile_' + Date.now(),
    createdAt: new Date().toISOString(),
    ...profileData
  };
  data.profiles.push(profile);
  if (data.profiles.length === 1) data.activeProfileId = profile.id;
  await setData(data);
  return profile;
}

async function updateProfile(id, updates) {
  const data = await getData();
  const idx = data.profiles.findIndex(p => p.id === id);
  if (idx === -1) throw new Error('Profile not found');
  data.profiles[idx] = { ...data.profiles[idx], ...updates, id };
  await setData(data);
  return data.profiles[idx];
}

async function deleteProfile(id) {
  const data = await getData();
  data.profiles = data.profiles.filter(p => p.id !== id);
  if (data.activeProfileId === id) {
    data.activeProfileId = data.profiles[0]?.id || null;
  }
  await setData(data);
}

async function cloneProfile(id) {
  const data = await getData();
  const original = data.profiles.find(p => p.id === id);
  if (!original) throw new Error('Profile not found');
  const clone = {
    ...structuredClone(original),
    id: 'profile_' + Date.now(),
    name: original.name + ' (Copy)',
    createdAt: new Date().toISOString()
  };
  data.profiles.push(clone);
  await setData(data);
  return clone;
}

async function setActiveProfile(id) {
  const data = await getData();
  data.activeProfileId = id;
  await setData(data);
}

// ── Settings ───────────────────────────────────────────────────────────────────

async function getSettings() {
  const data = await getData();
  return data.settings;
}

async function updateSettings(updates) {
  const data = await getData();
  data.settings = { ...data.settings, ...updates };
  await setData(data);
}

// ── Application tracker ────────────────────────────────────────────────────────

async function logApplication(entry) {
  const data = await getData();
  data.applications = data.applications || [];
  data.applications.unshift({
    id: 'app_' + Date.now(),
    date: new Date().toISOString(),
    status: 'Applied',
    ...entry
  });
  await setData(data);
}

async function getApplications() {
  const data = await getData();
  return data.applications || [];
}

async function updateApplicationStatus(id, status) {
  const data = await getData();
  const idx = data.applications.findIndex(a => a.id === id);
  if (idx !== -1) {
    data.applications[idx].status = status;
    await setData(data);
  }
}

// ── Q&A Bank ───────────────────────────────────────────────────────────────────

async function getQABank() {
  const data = await getData();
  return data.qaBank || [];
}

async function saveQAItem(item) {
  const data = await getData();
  data.qaBank = data.qaBank || [];
  const idx = data.qaBank.findIndex(q => q.id === item.id);
  if (idx !== -1) {
    data.qaBank[idx] = item;
  } else {
    data.qaBank.push({ id: 'qa_' + Date.now(), ...item });
  }
  await setData(data);
}

async function deleteQAItem(id) {
  const data = await getData();
  data.qaBank = (data.qaBank || []).filter(q => q.id !== id);
  await setData(data);
}

// ── Export / Import ────────────────────────────────────────────────────────────

async function exportData() {
  const data = await getData();
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString(), version: '1.0' }, null, 2);
}

async function importData(jsonString) {
  const imported = JSON.parse(jsonString);
  const { exportedAt, version, ...rest } = imported;
  await setData({ ...structuredClone(DEFAULT_DATA), ...rest });
}

// Expose globally (used in popup, options, content)
window.FFStorage = {
  getData, setData,
  getProfiles, getActiveProfile, createProfile, updateProfile, deleteProfile, cloneProfile, setActiveProfile,
  getSettings, updateSettings,
  logApplication, getApplications, updateApplicationStatus,
  getQABank, saveQAItem, deleteQAItem,
  exportData, importData
};
