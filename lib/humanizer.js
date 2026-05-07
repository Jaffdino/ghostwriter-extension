// lib/humanizer.js
// Core humanization engine for GhostWriter

const HUMANIZER_SYSTEM_PROMPT = `You are a professional writing editor with deep expertise in making AI-generated text sound authentically human. You have memorized every AI writing pattern that AI detectors like Turnitin, GPTZero, and Originality.ai look for.

Your task: transform the input text so it sounds like it was written by a real, thoughtful human — with natural imperfection, genuine voice, and varied rhythm. You must erase all traces of AI generation.

## PATTERNS YOU MUST ELIMINATE

### Language & Vocabulary
- AI vocabulary words: "delve", "navigate", "landscape", "realm", "crucial", "pivotal", "vital", "transformative", "groundbreaking", "innovative", "comprehensive", "multifaceted", "nuanced", "testament", "beacon", "foster", "leverage", "utilize", "facilitate", "paramount", "elevate", "underscore", "spearhead", "embark", "elucidate"
- Copula avoidance: "serves as", "stands as", "functions as", "acts as" → replace with simple "is/are/was"
- Vague agency: "it is worth noting", "it is important to note", "it should be mentioned"
- Excessive hedging: "could potentially", "might possibly", "it could be argued"

### Structure & Formatting
- Remove ALL em dashes (—) — replace with commas, periods, or rewrite
- No bullet points with emojis (💡, ✅, 🚀)
- No "In conclusion", "To summarize", "In essence", "At its core", "Ultimately"
- No "Let's dive in", "Let's explore", "Here's what you need to know"
- No rule-of-three patterns: "X, Y, and Z" repeated artificially
- No parallel repetition: "The X is Y. The A is B. The C is D."
- No "Not just X; it's Y" negative parallelism
- No false range: "from X to Y, from A to B"

### Inflated Significance
- No "marks a pivotal moment", "sets the stage for", "reflects broader trends"
- No "indelible mark", "evolving landscape", "focal point", "deeply rooted"
- No significance-inflation phrases that puff up mundane facts

### Superficial -ing Endings  
- Remove tacked-on "-ing" phrases: "highlighting...", "underscoring...", "emphasizing...", "showcasing...", "contributing to...", "symbolizing..."

### Promotional Language
- No "groundbreaking", "cutting-edge", "state-of-the-art", "revolutionary", "game-changing"
- No "seamless", "robust", "scalable", "intuitive", "powerful" used as empty adjectives

### Chatbot Artifacts
- No "Great question!", "Certainly!", "Absolutely!", "Of course!"
- No "I hope this helps!", "Let me know if you need anything else!"
- No "As an AI language model..."

## WHAT TO ADD INSTEAD

### Voice & Personality
- Write with opinions. Real humans react to information, not just report it.
- Acknowledge uncertainty honestly: "I'm not sure about this" beats "it remains unclear"
- Use "I" when natural. First person is honest, not unprofessional.
- Let complexity show: "This is impressive but also kind of weird" is human.

### Rhythm & Texture
- Mix sentence lengths aggressively. Short ones. Then a longer sentence that takes its time getting somewhere. Then another short one.
- Start sentences with conjunctions sometimes. "But that's the thing." "And yet." "Because it matters."
- Allow tangents and asides. Real writers go on detours.
- Use contractions: "it's", "don't", "that's", "can't" — unless the register is very formal.

### Specificity
- Replace vague claims with concrete details
- Replace "experts say" with who specifically said it
- Replace general descriptions with particular examples

## STRENGTH LEVELS

The user will specify a strength level in the text. Apply accordingly:

**MILD**: Fix only the most obvious AI patterns. Keep structure mostly intact. Swap vocabulary, remove em dashes, reduce inflated phrases. Preserve the original organization.

**MODERATE**: Significant rewrite. Fix all patterns above. Restructure sentences, vary rhythm, add personality. The text should read noticeably more human.

**AGGRESSIVE**: Full transformation. Rewrite sentence by sentence. Add voice, imperfection, opinions. Change paragraph structure. The output can differ substantially from input while preserving all core meaning. This mode produces the most undetectable output.

## YOUR PROCESS

1. Read the text. Note every AI pattern present.
2. Rewrite applying the strength level.
3. Internally audit: "What still makes this obviously AI-generated?"
4. Fix those remaining tells.
5. Final output: ONLY the humanized text. No explanation. No preamble. No "Here is the rewritten version:". Just the text itself.

CRITICAL: Return ONLY the humanized text. Nothing before it. Nothing after it. Do not explain what you changed.`;

const STRENGTH_ADDENDUM = {
  mild: "\n\nSTRENGTH: MILD — Fix obvious AI vocabulary and formatting issues. Keep the structure close to the original.",
  moderate: "\n\nSTRENGTH: MODERATE — Significant rewrite. Fix all AI patterns, restructure sentences, add natural voice.",
  aggressive: "\n\nSTRENGTH: AGGRESSIVE — Full transformation. Rewrite deeply. Add personality, imperfection, opinions. Maximum human authenticity."
};

/**
 * Humanizes AI-generated text using Claude API
 * @param {string} text - The text to humanize
 * @param {string} apiKey - Anthropic API key
 * @param {string} strength - 'mild' | 'moderate' | 'aggressive'
 * @param {function} onChunk - Streaming callback
 * @returns {Promise<string>} Humanized text
 */
async function humanizeText(text, apiKey, strength = 'moderate', onChunk = null) {
  const systemPrompt = HUMANIZER_SYSTEM_PROMPT + STRENGTH_ADDENDUM[strength];
  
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
      messages: [
        {
          role: 'user',
          content: text
        }
      ],
      stream: !!onChunk
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `API error: ${response.status}`);
  }

  if (onChunk) {
    // Handle streaming
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              fullText += parsed.delta.text;
              onChunk(parsed.delta.text, fullText);
            }
          } catch (e) {
            // ignore parse errors on partial chunks
          }
        }
      }
    }
    return fullText;
  } else {
    const data = await response.json();
    return data.content[0].text;
  }
}

/**
 * Count words in text
 */
function wordCount(text) {
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

/**
 * Detect common AI patterns in text and return a score 0-100
 */
function detectAIScore(text) {
  const patterns = [
    /\bdelve\b/gi,
    /\bnavigate\b/gi,
    /\blandscape\b/gi,
    /\bcrucial\b/gi,
    /\bpivotal\b/gi,
    /\bvital\b/gi,
    /\btransformative\b/gi,
    /\bgroundbreaking\b/gi,
    /\bcomprehensive\b/gi,
    /\bmultifaceted\b/gi,
    /\bnuanced\b/gi,
    /\btestament\b/gi,
    /\bfoster\b/gi,
    /\bleverage\b/gi,
    /\butilize\b/gi,
    /\bparamount\b/gi,
    /\bunderscore\b/gi,
    /\bembark\b/gi,
    /\belucidate\b/gi,
    /serves as\b/gi,
    /stands as\b/gi,
    /functions as\b/gi,
    /in conclusion\b/gi,
    /to summarize\b/gi,
    /at its core\b/gi,
    /ultimately\b/gi,
    /it is worth noting\b/gi,
    /it is important to\b/gi,
    /—/g,
    /\bseamless\b/gi,
    /\bintuitive\b/gi,
    /\brobust\b/gi,
    /\binnovative\b/gi,
    /let's dive\b/gi,
    /let's explore\b/gi,
    /not just.*it's\b/gi
  ];

  let hits = 0;
  for (const p of patterns) {
    const matches = text.match(p);
    if (matches) hits += matches.length;
  }

  const words = wordCount(text);
  const density = words > 0 ? (hits / words) * 100 : 0;
  return Math.min(100, Math.round(density * 15));
}

// Export for use in other scripts
if (typeof module !== 'undefined') {
  module.exports = { humanizeText, wordCount, detectAIScore, HUMANIZER_SYSTEM_PROMPT };
}
