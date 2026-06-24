// OneClick Apply — Background Service Worker

chrome.runtime.onInstalled.addListener(details => {
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html?tab=setup') });
  }
});

// Keyboard shortcut handler
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'trigger-autofill') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { action: 'trigger_autofill' });
    }
  }
});

// Message router
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'get_tab_info') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      sendResponse({ tab: tabs[0] });
    });
    return true;
  }

  if (message.action === 'log_application') {
    // Relay to storage (content scripts can't use storage directly in some configs)
    chrome.storage.local.get('formfill_data', result => {
      const data = result.formfill_data || {};
      data.applications = data.applications || [];
      data.applications.unshift({ id: 'app_' + Date.now(), date: new Date().toISOString(), status: 'Applied', ...message.entry });
      chrome.storage.local.set({ formfill_data: data }, () => sendResponse({ ok: true }));
    });
    return true;
  }

  if (message.action === 'open_options') {
    chrome.runtime.openOptionsPage();
  }
});
