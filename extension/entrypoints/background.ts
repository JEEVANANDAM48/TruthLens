const TRUTHLENS_WEB_BASE =
  import.meta.env.WXT_TRUTHLENS_APP_URL || 'http://127.0.0.1:5173';

export default defineBackground(() => {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
      id: 'truthlens-check-selection',
      title: 'Verify selected text in TruthLens',
      contexts: ['selection'],
    });

    chrome.contextMenus.create({
      id: 'truthlens-check-link',
      title: 'Verify link URL in TruthLens',
      contexts: ['link'],
    });
  });

  chrome.contextMenus.onClicked.addListener(async (info) => {
    if (info.menuItemId === 'truthlens-check-selection' && info.selectionText) {
      const trimmed = info.selectionText.trim().slice(0, 1500);
      await chrome.storage.local.set({
        pendingSubmission: {
          category: 'text',
          value: trimmed,
          capturedAt: new Date().toISOString(),
        },
      });
      await chrome.tabs.create({
        url: `${TRUTHLENS_WEB_BASE}/app/analyze`,
      });
    }

    if (info.menuItemId === 'truthlens-check-link' && info.linkUrl) {
      await chrome.storage.local.set({
        pendingSubmission: {
          category: 'url',
          value: info.linkUrl,
          capturedAt: new Date().toISOString(),
        },
      });
      await chrome.tabs.create({
        url: `${TRUTHLENS_WEB_BASE}/app/analyze`,
      });
    }
  });
});
