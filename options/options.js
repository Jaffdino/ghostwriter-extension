// options/options.js

async function init() {
  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (apiKey) {
    document.getElementById('api-key').placeholder = '••••••••••••••• (key saved)';
  }
}

document.getElementById('save-btn').addEventListener('click', async () => {
  const key = document.getElementById('api-key').value.trim();
  const status = document.getElementById('status');

  if (!key) {
    status.textContent = 'Please enter your API key.';
    status.className = 'status err';
    return;
  }

  if (!key.startsWith('sk-ant-')) {
    status.textContent = 'Invalid key format. Should start with sk-ant-';
    status.className = 'status err';
    return;
  }

  await chrome.storage.sync.set({ apiKey: key });
  status.textContent = '✓ API key saved successfully.';
  status.className = 'status ok';
  document.getElementById('api-key').value = '';
  document.getElementById('api-key').placeholder = '••••••••••••••• (key saved)';
});

document.getElementById('clear-btn').addEventListener('click', async () => {
  if (confirm('Clear all GhostWriter data? This will remove your API key.')) {
    await chrome.storage.sync.clear();
    await chrome.storage.local.clear();
    document.getElementById('status').textContent = 'Data cleared.';
    document.getElementById('status').className = 'status ok';
    document.getElementById('api-key').placeholder = 'sk-ant-api03-…';
  }
});

init();
