// background/background.js
// Service worker for GhostWriter extension

importScripts('../lib/humanizer.js');

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'ghostwriter-humanize',
    title: 'GhostWriter: Humanize selected text',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ghostwriter-mild',
    title: '↳ Mild (light touch)',
    parentId: 'ghostwriter-humanize',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ghostwriter-moderate',
    title: '↳ Moderate (recommended)',
    parentId: 'ghostwriter-humanize',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ghostwriter-aggressive',
    title: '↳ Aggressive (deep rewrite)',
    parentId: 'ghostwriter-humanize',
    contexts: ['selection']
  });

  console.log('GhostWriter: Context menus created');
});

// Context menu click handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const strengthMap = {
    'ghostwriter-mild': 'mild',
    'ghostwriter-moderate': 'moderate',
    'ghostwriter-aggressive': 'aggressive'
  };

  const strength = strengthMap[info.menuItemId];
  if (!strength) return;

  const selectedText = info.selectionText;
  if (!selectedText || selectedText.trim().length < 10) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'GW_SHOW_TOAST',
      message: 'Please select more text to humanize.',
      variant: 'error'
    });
    return;
  }

  // Notify content script to show loading overlay
  chrome.tabs.sendMessage(tab.id, {
    type: 'GW_PROCESSING_START',
    strength
  });

  try {
    const { apiKey } = await chrome.storage.sync.get('apiKey');
    if (!apiKey) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'GW_SHOW_TOAST',
        message: 'No API key set. Click the GhostWriter icon to add your key.',
        variant: 'error'
      });
      return;
    }

    const result = await humanizeText(selectedText, apiKey, strength);

    // Send result back to content script
    chrome.tabs.sendMessage(tab.id, {
      type: 'GW_PROCESSING_DONE',
      original: selectedText,
      result,
      strength
    });

  } catch (err) {
    console.error('GhostWriter error:', err);
    chrome.tabs.sendMessage(tab.id, {
      type: 'GW_SHOW_TOAST',
      message: `Error: ${err.message}`,
      variant: 'error'
    });
  }
});

// Message handler for popup and content script communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GW_HUMANIZE') {
    handleHumanizeRequest(message).then(sendResponse).catch(err => {
      sendResponse({ success: false, error: err.message });
    });
    return true; // Keep channel open for async
  }

  if (message.type === 'GW_DETECT') {
    const score = detectAIScore(message.text);
    sendResponse({ score });
    return false;
  }
});

async function handleHumanizeRequest(message) {
  const { text, strength } = message;
  
  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (!apiKey) {
    throw new Error('No API key configured. Go to GhostWriter settings to add your Anthropic API key.');
  }

  const result = await humanizeText(text, apiKey, strength);
  return { success: true, result };
}
