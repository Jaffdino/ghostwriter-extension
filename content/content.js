// content/content.js
// Content script for GhostWriter — injects into all web pages

(function () {
  'use strict';

  // ── Overlay & Toast UI ──────────────────────────────────────────────────

  function injectStyles() {
    if (document.getElementById('gw-styles')) return;
    const style = document.createElement('style');
    style.id = 'gw-styles';
    style.textContent = `
      #gw-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.65);
        backdrop-filter: blur(4px);
        z-index: 2147483646;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Courier New', monospace;
        animation: gwFadeIn 0.2s ease;
      }

      #gw-overlay-box {
        background: #0d0d0d;
        border: 1px solid #333;
        border-radius: 12px;
        padding: 32px 40px;
        max-width: 420px;
        width: 90%;
        text-align: center;
        box-shadow: 0 0 60px rgba(0,255,150,0.12), 0 24px 48px rgba(0,0,0,0.6);
      }

      #gw-overlay-icon {
        font-size: 36px;
        display: block;
        margin-bottom: 16px;
        animation: gwPulse 1.5s ease-in-out infinite;
      }

      #gw-overlay-title {
        color: #00ff96;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.15em;
        text-transform: uppercase;
        margin-bottom: 8px;
      }

      #gw-overlay-sub {
        color: #666;
        font-size: 12px;
        line-height: 1.6;
      }

      #gw-overlay-bar {
        margin-top: 20px;
        height: 3px;
        background: #1a1a1a;
        border-radius: 2px;
        overflow: hidden;
      }

      #gw-overlay-progress {
        height: 100%;
        background: linear-gradient(90deg, #00ff96, #00d4ff);
        border-radius: 2px;
        width: 0%;
        animation: gwProgress 3s ease-in-out forwards;
      }

      /* Result modal */
      #gw-result-modal {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.75);
        backdrop-filter: blur(6px);
        z-index: 2147483646;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: gwFadeIn 0.25s ease;
        font-family: 'Courier New', monospace;
      }

      #gw-result-box {
        background: #0d0d0d;
        border: 1px solid #222;
        border-radius: 14px;
        padding: 28px;
        max-width: 680px;
        width: 92%;
        max-height: 85vh;
        display: flex;
        flex-direction: column;
        box-shadow: 0 0 80px rgba(0,255,150,0.08), 0 32px 64px rgba(0,0,0,0.7);
      }

      #gw-result-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }

      #gw-result-title {
        color: #00ff96;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      #gw-result-close {
        background: none;
        border: 1px solid #333;
        color: #666;
        font-size: 18px;
        cursor: pointer;
        border-radius: 6px;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
      }

      #gw-result-close:hover {
        border-color: #ff4444;
        color: #ff4444;
      }

      #gw-tabs {
        display: flex;
        gap: 4px;
        margin-bottom: 14px;
      }

      .gw-tab {
        background: none;
        border: 1px solid #222;
        color: #555;
        font-family: 'Courier New', monospace;
        font-size: 11px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        padding: 6px 14px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.15s;
      }

      .gw-tab.active {
        background: #00ff9620;
        border-color: #00ff96;
        color: #00ff96;
      }

      #gw-text-display {
        flex: 1;
        overflow-y: auto;
        background: #111;
        border: 1px solid #222;
        border-radius: 8px;
        padding: 16px;
        color: #ccc;
        font-size: 13px;
        line-height: 1.7;
        white-space: pre-wrap;
        font-family: Georgia, serif;
        max-height: 320px;
      }

      #gw-text-display::-webkit-scrollbar {
        width: 6px;
      }

      #gw-text-display::-webkit-scrollbar-thumb {
        background: #333;
        border-radius: 3px;
      }

      #gw-result-actions {
        display: flex;
        gap: 10px;
        margin-top: 16px;
      }

      .gw-btn {
        flex: 1;
        padding: 11px;
        border-radius: 8px;
        border: none;
        font-family: 'Courier New', monospace;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        cursor: pointer;
        transition: all 0.15s;
      }

      .gw-btn-primary {
        background: #00ff96;
        color: #000;
      }

      .gw-btn-primary:hover {
        background: #00e088;
        transform: translateY(-1px);
      }

      .gw-btn-secondary {
        background: #1a1a1a;
        color: #999;
        border: 1px solid #333;
      }

      .gw-btn-secondary:hover {
        border-color: #555;
        color: #ccc;
      }

      .gw-btn-replace {
        background: #0055ff20;
        color: #4488ff;
        border: 1px solid #4488ff44;
      }

      .gw-btn-replace:hover {
        background: #4488ff20;
        border-color: #4488ff;
      }

      /* Toast */
      .gw-toast {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 2147483647;
        background: #111;
        border: 1px solid #333;
        border-radius: 10px;
        padding: 14px 18px;
        font-family: 'Courier New', monospace;
        font-size: 12px;
        color: #ccc;
        box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        animation: gwSlideIn 0.3s ease, gwFadeOut 0.3s ease 2.7s forwards;
        max-width: 320px;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .gw-toast.success { border-left: 3px solid #00ff96; }
      .gw-toast.error { border-left: 3px solid #ff4444; }
      .gw-toast.info { border-left: 3px solid #4488ff; }

      @keyframes gwFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes gwFadeOut {
        from { opacity: 1; }
        to { opacity: 0; pointer-events: none; }
      }

      @keyframes gwSlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }

      @keyframes gwPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.7; transform: scale(0.95); }
      }

      @keyframes gwProgress {
        0% { width: 0%; }
        30% { width: 45%; }
        60% { width: 70%; }
        90% { width: 90%; }
        100% { width: 100%; }
      }

      #gw-score-bar {
        margin-top: 12px;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 11px;
        color: #555;
      }

      #gw-score-track {
        flex: 1;
        height: 4px;
        background: #1a1a1a;
        border-radius: 2px;
        overflow: hidden;
      }

      #gw-score-fill {
        height: 100%;
        border-radius: 2px;
        transition: width 0.8s ease;
      }
    `;
    document.head.appendChild(style);
  }

  function showToast(message, variant = 'info') {
    const existing = document.querySelector('.gw-toast');
    if (existing) existing.remove();

    const icons = { success: '✓', error: '✗', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `gw-toast ${variant}`;
    toast.innerHTML = `<span>${icons[variant]}</span><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function showOverlay(strength) {
    removeOverlay();
    const strengthLabels = { mild: 'Light Touch', moderate: 'Deep Rewrite', aggressive: 'Full Transformation' };
    const overlay = document.createElement('div');
    overlay.id = 'gw-overlay';
    overlay.innerHTML = `
      <div id="gw-overlay-box">
        <span id="gw-overlay-icon">👻</span>
        <div id="gw-overlay-title">GhostWriter Processing</div>
        <div id="gw-overlay-sub">Erasing AI fingerprints — ${strengthLabels[strength] || 'Moderate'} mode<br>This may take 10–20 seconds</div>
        <div id="gw-overlay-bar">
          <div id="gw-overlay-progress"></div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  function removeOverlay() {
    const overlay = document.getElementById('gw-overlay');
    if (overlay) overlay.remove();
  }

  // ── Result Modal ─────────────────────────────────────────────────────────

  let currentOriginal = '';
  let currentResult = '';
  let currentTab = 'result';

  function showResultModal(original, result, strength) {
    currentOriginal = original;
    currentResult = result;
    currentTab = 'result';

    document.getElementById('gw-result-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'gw-result-modal';
    modal.innerHTML = `
      <div id="gw-result-box">
        <div id="gw-result-header">
          <div id="gw-result-title">👻 GhostWriter — Done</div>
          <button id="gw-result-close">✕</button>
        </div>
        <div id="gw-tabs">
          <button class="gw-tab active" data-tab="result">Humanized</button>
          <button class="gw-tab" data-tab="original">Original</button>
        </div>
        <div id="gw-text-display">${escapeHtml(result)}</div>
        <div id="gw-score-bar">
          <span>AI Score:</span>
          <div id="gw-score-track"><div id="gw-score-fill"></div></div>
          <span id="gw-score-num">—</span>
        </div>
        <div id="gw-result-actions">
          <button class="gw-btn gw-btn-primary" id="gw-btn-copy">Copy Text</button>
          <button class="gw-btn gw-btn-replace" id="gw-btn-replace">Replace on Page</button>
          <button class="gw-btn gw-btn-secondary" id="gw-btn-close2">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Score display
    chrome.runtime.sendMessage({ type: 'GW_DETECT', text: result }, (res) => {
      if (res) {
        const score = res.score;
        const fill = document.getElementById('gw-score-fill');
        const num = document.getElementById('gw-score-num');
        if (fill && num) {
          fill.style.width = score + '%';
          fill.style.background = score < 20 ? '#00ff96' : score < 50 ? '#ffaa00' : '#ff4444';
          num.textContent = score + '%';
          num.style.color = score < 20 ? '#00ff96' : score < 50 ? '#ffaa00' : '#ff4444';
        }
      }
    });

    // Tab switching
    modal.querySelectorAll('.gw-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        modal.querySelectorAll('.gw-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentTab = tab.dataset.tab;
        const display = document.getElementById('gw-text-display');
        display.textContent = currentTab === 'result' ? currentResult : currentOriginal;
      });
    });

    document.getElementById('gw-result-close').addEventListener('click', () => modal.remove());
    document.getElementById('gw-btn-close2').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

    document.getElementById('gw-btn-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentResult);
        showToast('Humanized text copied!', 'success');
      } catch {
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = currentResult;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Text copied!', 'success');
      }
    });

    document.getElementById('gw-btn-replace').addEventListener('click', () => {
      const replaced = tryReplaceInActiveField(currentOriginal, currentResult);
      if (replaced) {
        showToast('Text replaced on page!', 'success');
        modal.remove();
      } else {
        showToast('Could not auto-replace. Use Copy instead.', 'info');
      }
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(text));
    return div.innerHTML;
  }

  // ── Text Field Detection & Replacement ──────────────────────────────────
  // Handles Turnitin and other web editors

  function tryReplaceInActiveField(original, replacement) {
    const active = document.activeElement;

    // Standard textarea / input
    if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      const val = active.value;
      const idx = val.indexOf(original);
      if (idx !== -1) {
        active.value = val.slice(0, idx) + replacement + val.slice(idx + original.length);
        active.dispatchEvent(new Event('input', { bubbles: true }));
        active.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }

    // contenteditable (Turnitin, Google Docs, etc.)
    const editables = document.querySelectorAll('[contenteditable="true"], [contenteditable=""]');
    for (const el of editables) {
      if (el.textContent.includes(original)) {
        const html = el.innerHTML;
        el.innerHTML = html.replace(original, replacement);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
    }

    // iframes (Turnitin's editor lives in an iframe)
    try {
      for (const iframe of document.querySelectorAll('iframe')) {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) continue;
        const editables2 = doc.querySelectorAll('[contenteditable="true"], textarea');
        for (const el of editables2) {
          const content = el.value || el.textContent;
          if (content.includes(original)) {
            if (el.tagName === 'TEXTAREA') {
              el.value = el.value.replace(original, replacement);
            } else {
              el.textContent = content.replace(original, replacement);
            }
            el.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          }
        }
      }
    } catch (e) {
      // cross-origin iframe, skip
    }

    return false;
  }

  // ── Message Listener ─────────────────────────────────────────────────────

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    injectStyles();

    switch (message.type) {
      case 'GW_PROCESSING_START':
        showOverlay(message.strength);
        break;

      case 'GW_PROCESSING_DONE':
        removeOverlay();
        showResultModal(message.original, message.result, message.strength);
        break;

      case 'GW_SHOW_TOAST':
        removeOverlay();
        showToast(message.message, message.variant || 'info');
        break;
    }
  });

  // Inject styles on load
  injectStyles();
})();
