# GhostWriter Architecture

## Data Flow

```
User selects text
       │
       ▼
  Right-click menu
  (content.js detects)
       │
       ▼
background.js receives
  context menu event
       │
       ├── Retrieves API key from chrome.storage.sync
       │
       ▼
  Sends text to Anthropic API
  (api.anthropic.com/v1/messages)
  with humanizer system prompt
       │
       ▼
  Claude claude-opus-4-5 processes
  (streaming response)
       │
       ▼
background.js receives response
       │
       ▼
Sends to content.js via
  chrome.tabs.sendMessage
       │
       ▼
content.js shows result modal
       │
       ├── User clicks "Copy" → clipboard
       └── User clicks "Replace" → DOM injection
```

## Message Protocol

| Message Type | From | To | Payload |
|---|---|---|---|
| `GW_PROCESSING_START` | background | content | `{ strength }` |
| `GW_PROCESSING_DONE` | background | content | `{ original, result, strength }` |
| `GW_SHOW_TOAST` | background | content | `{ message, variant }` |
| `GW_HUMANIZE` | popup | background | `{ text, strength }` |
| `GW_DETECT` | popup/content | background | `{ text }` |

## API Key Storage

Keys are stored via `chrome.storage.sync`:
- Encrypted by Chrome at rest
- Synced across Chrome devices (if signed in)
- Never accessible from web content scripts via CSP
- Only readable by extension scripts

## Content Script Injection

The content script runs at `document_idle` on all URLs. It:
1. Injects CSS for the overlay and modals (on demand)
2. Listens for messages from background.js
3. Attempts DOM text replacement in priority order:
   - `document.activeElement` (textarea/input)
   - `[contenteditable]` elements on main document
   - `iframe` content documents (same-origin only)
