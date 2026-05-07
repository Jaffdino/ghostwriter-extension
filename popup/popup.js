// popup/popup.js
// GhostWriter Popup Logic

'use strict';

// ── State ──────────────────────────────────────────────────────────────────
let selectedStrength = 'moderate';
let isProcessing = false;
let scoreDebounce = null;

// ── DOM Refs ───────────────────────────────────────────────────────────────
const inputText   = document.getElementById('input-text');
const inputWC     = document.getElementById('input-wc');
const runBtn      = document.getElementById('run-btn');
const outputWrap  = document.getElementById('output-wrap');
const outputText  = document.getElementById('output-text');
const copyBtn     = document.getElementById('copy-btn');
const swapBtn     = document.getElementById('swap-btn');
const scoreFill   = document.getElementById('score-fill');
const scoreNum    = document.getElementById('score-num');
const apiBanner   = document.getElementById('api-banner');
const apiBannerBtn = document.getElementById('api-banner-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const settingsClose = document.getElementById('settings-close');
const apiKeyInput = document.getElementById('api-key-input');
const saveKeyBtn  = document.getElementById('save-key-btn');
const saveStatus  = document.getElementById('save-status');

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (!apiKey) {
    apiBanner.classList.remove('hidden');
  } else {
    apiBanner.classList.add('hidden');
    apiKeyInput.value = '••••••••••••••••••••';
  }

  // Check for pending text from context menu action
  const { pendingText } = await chrome.storage.local.get('pendingText');
  if (pendingText) {
    inputText.value = pendingText;
    await chrome.storage.local.remove('pendingText');
    updateWordCount();
    updateScore(pendingText);
  }
}

// ── Strength Buttons ───────────────────────────────────────────────────────
document.querySelectorAll('.strength-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.strength-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedStrength = btn.dataset.strength;
  });
});

// ── Word Count ─────────────────────────────────────────────────────────────
function updateWordCount() {
  const text = inputText.value.trim();
  const words = text ? text.split(/\s+/).filter(w => w.length > 0).length : 0;
  inputWC.textContent = words + (words === 1 ? ' word' : ' words');
}

function updateScore(text) {
  if (!text || text.trim().length < 20) {
    scoreFill.style.width = '0%';
    scoreNum.textContent = '—';
    scoreNum.style.color = 'var(--muted)';
    return;
  }

  // Simple client-side pattern detection
  const patterns = [
    /\bdelve\b/gi, /\bnavigate\b/gi, /\blandscape\b/gi,
    /\bcrucial\b/gi, /\bpivotal\b/gi, /\bvital\b/gi,
    /\btransformative\b/gi, /\bgroundbreaking\b/gi,
    /\bcomprehensive\b/gi, /\bmultifaceted\b/gi,
    /\bnuanced\b/gi, /\btestament\b/gi, /\bfoster\b/gi,
    /\butilize\b/gi, /\bparamount\b/gi,
    /\bunderscore\b/gi, /\bembark\b/gi,
    /serves as\b/gi, /stands as\b/gi,
    /in conclusion\b/gi, /to summarize\b/gi,
    /at its core\b/gi, /\bultimately\b/gi,
    /it is worth noting\b/gi, /—/g,
    /\bseamless\b/gi, /\bintuitive\b/gi, /\brobust\b/gi,
    /let's dive\b/gi, /let's explore\b/gi,
    /\bleverage\b/gi, /\binnovative\b/gi
  ];

  let hits = 0;
  for (const p of patterns) {
    const matches = text.match(p);
    if (matches) hits += matches.length;
  }

  const words = text.split(/\s+/).filter(w => w.length > 0).length;
  const density = words > 0 ? (hits / words) * 100 : 0;
  const score = Math.min(100, Math.round(density * 15));

  scoreFill.style.width = score + '%';
  scoreNum.textContent = score + '%';

  if (score < 20) {
    scoreFill.style.background = 'var(--accent)';
    scoreNum.style.color = 'var(--accent)';
  } else if (score < 55) {
    scoreFill.style.background = 'var(--warn)';
    scoreNum.style.color = 'var(--warn)';
  } else {
    scoreFill.style.background = 'var(--danger)';
    scoreNum.style.color = 'var(--danger)';
  }
}

inputText.addEventListener('input', () => {
  updateWordCount();
  clearTimeout(scoreDebounce);
  scoreDebounce = setTimeout(() => updateScore(inputText.value), 600);
});

// ── Main Humanize Action ───────────────────────────────────────────────────
runBtn.addEventListener('click', async () => {
  if (isProcessing) return;

  const text = inputText.value.trim();
  if (!text) {
    inputText.focus();
    inputText.style.borderColor = 'var(--danger)';
    setTimeout(() => { inputText.style.borderColor = ''; }, 1500);
    return;
  }

  if (text.split(/\s+/).length < 5) {
    showError('Please enter at least a few sentences to humanize.');
    return;
  }

  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (!apiKey) {
    apiBanner.classList.remove('hidden');
    showSettings();
    return;
  }

  setLoading(true);

  try {
    const result = await callHumanizeAPI(text, apiKey, selectedStrength);
    showOutput(result);
    updateScore(result); // Update score with humanized text
  } catch (err) {
    showError('Error: ' + err.message);
  } finally {
    setLoading(false);
  }
});

async function callHumanizeAPI(text, apiKey, strength) {
  const strengthAddendum = {
    mild: '\n\nSTRENGTH: MILD — Fix obvious AI vocabulary and formatting issues. Keep the structure close to the original.',
    moderate: '\n\nSTRENGTH: MODERATE — Significant rewrite. Fix all AI patterns, restructure sentences, add natural voice.',
    aggressive: '\n\nSTRENGTH: AGGRESSIVE — Full transformation. Rewrite deeply. Add personality, imperfection, opinions. Maximum human authenticity.'
  };

  const systemPrompt = getSystemPrompt() + strengthAddendum[strength];

  // Stream the response
  outputText.textContent = '';
  outputText.classList.add('streaming');
  outputWrap.classList.add('visible');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-opus-4-5',
      max_tokens: 4096,
      system: systemPrompt,
      stream: true,
      messages: [{ role: 'user', content: text }]
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || `HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (data === '[DONE]') continue;

      try {
        const parsed = JSON.parse(data);
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          fullText += parsed.delta.text;
          outputText.textContent = fullText;
          // Auto-scroll
          outputText.scrollTop = outputText.scrollHeight;
        }
      } catch (e) {
        // Skip partial JSON
      }
    }
  }

  outputText.classList.remove('streaming');
  return fullText;
}

function showOutput(result) {
  outputWrap.classList.add('visible');
  outputText.textContent = result;
  outputText.classList.remove('streaming');
  outputText.scrollTop = 0;
}

function setLoading(loading) {
  isProcessing = loading;
  runBtn.disabled = loading;
  if (loading) {
    runBtn.textContent = '⏳ Processing…';
    runBtn.classList.add('loading');
    outputText.textContent = '';
    outputWrap.classList.add('visible');
    outputText.classList.add('streaming');
  } else {
    runBtn.textContent = '⚡ Humanize Text';
    runBtn.classList.remove('loading');
    outputText.classList.remove('streaming');
  }
}

function showError(msg) {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
    background: #1a0000; border: 1px solid #ff444444; color: #ff6666;
    font-family: 'Courier New', monospace; font-size: 11px;
    padding: 10px 16px; border-radius: 8px; z-index: 999;
    max-width: 380px; text-align: center;
    animation: fadeIn 0.2s ease;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ── Copy & Swap ────────────────────────────────────────────────────────────
copyBtn.addEventListener('click', async () => {
  const text = outputText.textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = '✓ Copied';
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    copyBtn.textContent = '✓ Copied';
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
  }
});

swapBtn.addEventListener('click', () => {
  const outputContent = outputText.textContent;
  if (!outputContent) return;
  inputText.value = outputContent;
  updateWordCount();
  updateScore(outputContent);
  outputText.textContent = '';
  outputWrap.classList.remove('visible');
});

// ── Settings ───────────────────────────────────────────────────────────────
function showSettings() {
  settingsPanel.classList.add('open');
}

settingsBtn.addEventListener('click', showSettings);
apiBannerBtn.addEventListener('click', showSettings);
settingsClose.addEventListener('click', () => settingsPanel.classList.remove('open'));

saveKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key || key.includes('•')) {
    saveStatus.textContent = 'Enter a valid API key.';
    saveStatus.className = 'status-msg err';
    return;
  }

  if (!key.startsWith('sk-ant-')) {
    saveStatus.textContent = 'Key should start with sk-ant-';
    saveStatus.className = 'status-msg err';
    return;
  }

  await chrome.storage.sync.set({ apiKey: key });
  saveStatus.textContent = '✓ API key saved!';
  saveStatus.className = 'status-msg ok';
  apiBanner.classList.add('hidden');

  setTimeout(() => {
    saveStatus.textContent = '';
    settingsPanel.classList.remove('open');
  }, 1500);
});

// ── System Prompt ──────────────────────────────────────────────────────────
function getSystemPrompt() {
  return `You are a professional writing editor with deep expertise in making AI-generated text sound authentically human. You have memorized every AI writing pattern that AI detectors like Turnitin, GPTZero, and Originality.ai look for.

Your task: transform the input text so it sounds like it was written by a real, thoughtful human — with natural imperfection, genuine voice, and varied rhythm. You must erase all traces of AI generation.

PATTERNS YOU MUST ELIMINATE:

Language & Vocabulary
- AI vocabulary words: "delve", "navigate", "landscape", "realm", "crucial", "pivotal", "vital", "transformative", "groundbreaking", "innovative", "comprehensive", "multifaceted", "nuanced", "testament", "beacon", "foster", "leverage", "utilize", "facilitate", "paramount", "elevate", "underscore", "spearhead", "embark", "elucidate"
- Copula avoidance: "serves as", "stands as", "functions as", "acts as" → replace with simple "is/are/was"
- Vague agency: "it is worth noting", "it is important to note", "it should be mentioned"
- Excessive hedging: "could potentially", "might possibly", "it could be argued"

Structure & Formatting
- Remove ALL em dashes (—) — replace with commas or periods
- No "In conclusion", "To summarize", "In essence", "At its core", "Ultimately"
- No "Let's dive in", "Let's explore", "Here's what you need to know"
- No rule-of-three patterns repeated artificially
- No parallel repetition: "The X is Y. The A is B. The C is D."
- No "Not just X; it's Y" negative parallelism

Inflated Significance
- No "marks a pivotal moment", "sets the stage for", "reflects broader trends"
- No significance-inflation phrases that puff up mundane facts

Superficial -ing Endings
- Remove tacked-on phrases: "highlighting...", "underscoring...", "showcasing...", "contributing to..."

Chatbot Artifacts
- No "Great question!", "Certainly!", "Absolutely!", "Of course!"
- No "I hope this helps!", "Let me know if you need anything else!"

WHAT TO ADD:
- Write with opinions. Real humans react to information.
- Acknowledge uncertainty honestly
- Use "I" when natural
- Mix sentence lengths aggressively. Short punchy ones. Then longer flowing ones.
- Start sentences with conjunctions sometimes. "But that's the thing." "And yet."
- Use contractions: "it's", "don't", "that's", "can't"
- Allow tangents and asides — real writers go on detours
- Replace vague claims with concrete details

CRITICAL: Return ONLY the humanized text. No explanation. No preamble. No "Here is the rewritten version:". Just the text.`;
}

// ── Run ────────────────────────────────────────────────────────────────────
init();
