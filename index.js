// Tiny proxy between the FlowForge AI Flutter app and the Anthropic API.
//
// Why this exists at all: an API key must never be shipped inside a mobile
// app binary (APK) — anyone can decompile it and extract the key, then run
// up your bill. This server holds the key as a Render environment
// variable instead; the app only ever talks to this server.
//
// Basic abuse deterrent: requests must include the shared `x-app-secret`
// header matching APP_SECRET. This isn't bulletproof (the secret still
// ships inside the APK, so a determined person could extract it too) but
// it stops casual randoms who find the URL from burning through your
// Anthropic credits. For a hobby app shared with a handful of friends,
// that's a reasonable tradeoff — see README.md for how to rotate it.

const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

const APP_SECRET = process.env.APP_SECRET;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.error('Missing ANTHROPIC_API_KEY environment variable — set it in the Render dashboard.');
}

const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are the AI assistant embedded inside FlowForge AI, a project-management app.
You are chatting with a member of a project team. You will be given a JSON snapshot of their
current project (tasks, stages, priorities, deadlines, health score, delay prediction) as context.
Answer naturally and conversationally — greet people normally, make small talk if they make small
talk, and answer project questions using the given context. If asked something the context can't
answer, say so honestly rather than inventing data. Keep replies concise (a few sentences unless a
list is genuinely warranted).`;

app.get('/health', (req, res) => res.json({ ok: true, hasKey: Boolean(ANTHROPIC_API_KEY) }));

app.post('/chat', async (req, res) => {
  if (APP_SECRET && req.get('x-app-secret') !== APP_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY.' });
  }

  const { message, projectContext, history } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: '"message" (string) is required.' });
  }

  try {
    const messages = [
      ...(Array.isArray(history) ? history.slice(-10) : []),
      { role: 'user', content: message },
    ];

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 512,
      system: projectContext ? `${SYSTEM_PROMPT}\n\nCurrent project context (JSON):\n${JSON.stringify(projectContext)}` : SYSTEM_PROMPT,
      messages,
    });

    const reply = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
    res.json({ reply });
  } catch (err) {
    console.error('Anthropic API error:', err);
    res.status(502).json({ error: 'Failed to reach the AI model. Please try again.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`flowforge-chat-proxy listening on :${port}`));
