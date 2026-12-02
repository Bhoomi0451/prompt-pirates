const ApiError = require('../utils/ApiError');

class AIServiceUnavailableError extends ApiError {
  constructor(message = 'AI interview service is currently unavailable. Please retry shortly.') {
    super(503, message, { code: 'AI_SERVICE_UNAVAILABLE' });
  }
}

function isGroqConfigured() {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key.trim() && !key.includes('your_groq_api_key'));
}

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  // Strip optional markdown code fences
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('LLM response did not contain valid JSON');
  }
}

async function callGroqJSON({ systemPrompt, userPrompt, temperature = 0.25, timeoutMs = 20000 }) {
  if (!isGroqConfigured()) {
    throw new AIServiceUnavailableError(
      'AI service is not configured (GROQ_API_KEY missing in backend .env). Your answers are preserved—configure GROQ_API_KEY and retry.'
    );
  }

  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const payload = {
      model,
      temperature,
      messages: [
        { role: 'system', content: `${systemPrompt}\nRespond with valid raw JSON only—no markdown fences or extra prose.` },
        { role: 'user', content: userPrompt },
      ],
    };

    let response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (response.status === 429) {
      const retrySec = Math.min(5, Math.max(2, Number(response.headers.get('retry-after')) || 3));
      await new Promise((r) => setTimeout(r, retrySec * 1000));
      response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new AIServiceUnavailableError(
        `Groq API error (${response.status}): ${errText.slice(0, 180) || response.statusText}`
      );
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new AIServiceUnavailableError('Groq API returned an empty response.');
    }

    return extractJsonObject(content);
  } catch (err) {
    if (err instanceof AIServiceUnavailableError) throw err;
    if (err.name === 'AbortError') {
      throw new AIServiceUnavailableError('AI service request timed out. Please retry.');
    }
    throw new AIServiceUnavailableError(`AI service unreachable: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }
}

async function generateJSON(options) {
  const provider = (process.env.LLM_PROVIDER || 'groq').toLowerCase();
  if (provider === 'groq') {
    return callGroqJSON(options);
  }
  throw new AIServiceUnavailableError(`Unsupported LLM provider: ${provider}`);
}

module.exports = {
  generateJSON,
  isGroqConfigured,
  AIServiceUnavailableError,
};
