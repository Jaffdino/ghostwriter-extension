# 👻 GhostWriter — AI Text Humanizer

> A Chrome/Edge browser extension that erases AI writing fingerprints — powered by Claude claude-opus-4-5.

---

## What It Does

GhostWriter rewrites AI-generated text to sound authentically human. It targets the specific statistical patterns that AI detectors (Turnitin AI, GPTZero, Originality.ai, Writer.com) look for, including:

- Overused AI vocabulary ("delve", "navigate", "pivotal", "transformative", etc.)
- Copula avoidance ("serves as", "stands as") → replaced with simple "is/are"
- Em dash overuse
- Rule-of-three patterns
- Superficial "-ing" endings ("highlighting...", "underscoring...")
- Inflated significance phrasing
- Chatbot artifacts ("Great question!", "Let's dive in")
- Excessively even sentence rhythm

The result reads like it was written by a real person — with natural imperfection, genuine voice, and varied rhythm.

---

## Features

| Feature | Description |
|---|---|
| 🖥 **Popup Mode** | Paste text → choose strength → get humanized output instantly |
| 🖱 **Right-click Menu** | Select text on any page → right-click → Humanize |
| 🔥 **3 Strength Levels** | Mild / Moderate / Aggressive — from light vocab fix to full rewrite |
| 📊 **AI Score Meter** | Live pattern detection score before and after |
| 📋 **Copy / Replace** | Copy output or inject directly into any text field on the page |
| 🌊 **Streaming Output** | See the humanized text appear word by word |
| 🔐 **Secure API Storage** | Key stored in Chrome's encrypted sync storage |

---

## Installation (Developer Mode)

> No Chrome Web Store required. Load directly from the source.

### Step 1 — Get an Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com/settings/keys)
2. Create a new API key
3. Copy it (you'll need it in Step 4)

### Step 2 — Download the Extension

```bash
git clone https://github.com/ghostwriter-ext/ghostwriter.git
cd ghostwriter
```

Or [download the ZIP](https://github.com/ghostwriter-ext/ghostwriter/archive/refs/heads/main.zip) and extract it.

### Step 3 — Load in Chrome / Edge

**Chrome:**
1. Open Chrome → address bar → type `chrome://extensions/`
2. Toggle **Developer mode** ON (top-right switch)
3. Click **"Load unpacked"**
4. Navigate to and select the `ghostwriter-extension/` folder
5. Click **Select Folder**

**Edge:**
1. Open Edge → `edge://extensions/`
2. Toggle **Developer mode** ON
3. Click **"Load unpacked"**
4. Select the `ghostwriter-extension/` folder

You should see the 👻 icon appear in your browser toolbar.

### Step 4 — Add Your API Key

1. Click the 👻 GhostWriter icon in your toolbar
2. Click the ⚙ gear icon (Settings)
3. Paste your Anthropic API key
4. Click **Save Key**

You're ready to use GhostWriter.

---

## Usage

### Method 1: Popup

1. Click the 👻 icon in your browser toolbar
2. Paste your AI-generated text into the text area
3. Choose a strength level:
   - **🌿 Mild** — Light vocabulary and formatting fixes
   - **🔧 Moderate** — Full rewrite with natural voice (recommended)
   - **🔥 Aggressive** — Deep transformation with personality injection
4. Click **⚡ Humanize Text**
5. Output streams in below. Click **Copy** or **Swap** to move it back to input.

### Method 2: Right-Click on Any Page

1. Select any text on any web page
2. Right-click → **GhostWriter: Humanize selected text**
3. Choose strength from submenu
4. A loading overlay appears while processing
5. Result modal pops up with copy and replace options

### Method 3: Replace In Page

Works on:
- Any `<textarea>` field (standard forms)
- Any `contenteditable` div (Turnitin submission, Google Docs, etc.)
- Text editors inside iframes (where cross-origin permits)

---

## Testing With Turnitin

GhostWriter's content script is designed to work on Turnitin's paper submission page. Here's how:

1. Open Turnitin's submission text editor
2. Paste your AI-generated text into the submission box
3. Select the text → right-click → **GhostWriter: Humanize**
4. In the result modal, click **"Replace on Page"**
5. The humanized text is injected back into the Turnitin editor

> **Note:** Turnitin's AI detector looks for statistical regularities in text, not just specific words. GhostWriter uses `claude-opus-4-5` with an aggressive multi-pass rewriting system specifically designed to break these regularities.

---

## Architecture

```
ghostwriter-extension/
├── manifest.json           # MV3 extension manifest
├── background/
│   └── background.js       # Service worker: context menu, routing
├── content/
│   └── content.js          # Injected into all pages: overlay, result modal
├── popup/
│   ├── popup.html          # Extension popup UI
│   └── popup.js            # Popup logic + streaming API
├── options/
│   ├── options.html        # Full settings page
│   └── options.js          # Settings logic
├── lib/
│   └── humanizer.js        # Core humanization engine + pattern detector
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── docs/
    └── ARCHITECTURE.md
```

### Tech Stack

| Component | Tech |
|---|---|
| Extension Platform | Chrome/Edge Manifest V3 |
| AI Model | Claude claude-opus-4-5 (Anthropic) |
| API | Anthropic Messages API with streaming |
| Storage | `chrome.storage.sync` (encrypted, synced) |
| Communication | Chrome Message Passing |

---

## Humanization System Prompt

GhostWriter uses a 2000-token system prompt that encodes 29+ AI writing anti-patterns derived from [Wikipedia's "Signs of AI writing"](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) guide. The three strength levels progressively escalate the transformation:

- **Mild**: Pattern removal only. Structure preserved.
- **Moderate**: Pattern removal + sentence restructuring + voice injection.
- **Aggressive**: Full sentence-level rewrite. Personality, imperfection, opinions added.

---

## Privacy & Security

- Your API key is stored in `chrome.storage.sync` — encrypted by Chrome, never accessible to websites.
- Text you submit is sent only to Anthropic's API (`api.anthropic.com`). No other server receives your data.
- GhostWriter has no backend. It is 100% client-side.
- The extension requests `<all_urls>` permission only to inject the content script for the right-click feature and page-level text replacement.

---

## Development

### Local Development

```bash
# Clone the repo
git clone https://github.com/ghostwriter-ext/ghostwriter.git
cd ghostwriter

# No build step required — pure vanilla JS
# Just load the ghostwriter-extension/ folder as an unpacked extension
```

### Regenerate Icons

```bash
pip install Pillow
python3 scripts/generate_icons.py
```

### Project Scripts

```bash
# Validate manifest
python3 scripts/validate.py

# Package for distribution
python3 scripts/package.py
```

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit changes: `git commit -m 'feat: describe your change'`
4. Push: `git push origin feat/your-feature`
5. Open a Pull Request

---

## License

MIT License. See [LICENSE](./LICENSE) for details.

---

## Credits

- Humanization patterns from [Wikipedia:Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- Powered by [Anthropic Claude](https://anthropic.com)
- Built with zero external dependencies

---

*"Write like a human. Think like a machine."*
