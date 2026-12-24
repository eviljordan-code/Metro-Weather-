import { GoogleGenAI } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status(code: number): { json(payload: unknown): void };
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    overview: {
      type: 'string',
      description: '2-3 sentence natural-language summary of current conditions and today overall.',
    },
    todayOutlook: {
      type: 'object',
      properties: {
        morning: { type: 'string', description: 'Concise forecast summary for morning hours.' },
        afternoon: { type: 'string', description: 'Concise forecast summary for afternoon hours.' },
        evening: { type: 'string', description: 'Concise forecast summary for evening and tonight.' },
      },
      required: ['morning', 'afternoon', 'evening'],
    },
    possibilities: {
      type: 'array',
      description: '3 to 4 forecast-based weather possibilities grounded in actual data.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
          basis: { type: 'string', description: 'The exact forecast signal or percentage supporting this possibility.' },
        },
        required: ['title', 'detail', 'basis'],
      },
    },
    recommendations: {
      type: 'array',
      description: '3 to 4 practical recommendations directly tied to the forecast.',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Short label like Umbrella, Outdoors, Sun protection, Layers, or Wind.' },
          advice: { type: 'string' },
        },
        required: ['category', 'advice'],
      },
    },
    sevenDayAnalysis: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: '2-3 sentence overview of the upcoming 7-day trend.' },
        warmestDay: { type: 'string', description: 'Day name and exact temperature from the forecast.' },
        coolestDay: { type: 'string', description: 'Day name and exact temperature from the forecast.' },
        wettestDay: { type: 'string', description: 'Day name and rain probability/amount from the forecast.' },
        windiestDay: { type: 'string', description: 'Day name and wind speed from the forecast.' },
        trend: { type: 'string', description: 'Short description of the temperature/condition trajectory across the week.' },
      },
      required: ['summary', 'warmestDay', 'coolestDay', 'wettestDay', 'windiestDay', 'trend'],
    },
  },
  required: ['overview', 'todayOutlook', 'possibilities', 'recommendations', 'sevenDayAnalysis'],
};

const ANALYST_SYSTEM_INSTRUCTION = `You are Metro AI, a meteorological forecast analyst embedded inside the Metro Weather application.
Rules you must follow strictly:
1. Base EVERY statement, number, percentage, time, and trend strictly on the supplied weather forecast JSON. Never invent weather data, alerts, or measurements that are absent. If a value is null or unavailable, say it is unavailable rather than guessing.
2. Always write in clear, plain, helpful language that everyday users understand.
3. Explicitly distinguish between:
   - Forecast observations/data (what the forecast reports),
   - Possibilities (what may happen based on trends or probabilities — use cautious phrasing like "may", "possible", "increased chance", never guaranteed certainty),
   - Recommendations (practical advice derived from the data).
4. Respect the user's preferred temperature unit provided in the context.
5. Do not use markdown tables, code blocks, or robotic disclaimers. Keep answers concise, scannable, and grounded.
6. When a "seasonalIntelligence" object is provided in the JSON, use it to answer questions about Harmattan or winter conditions, dust/aerosols, wind chill, frost, and snow. Clearly state the confidence level (Low, Moderate, or High confidence) and distinguish observed conditions, short-range forecasts, and broader seasonal windows. Never invent dust readings, snow totals, or guaranteed onset dates. If dust or snowfall data is marked unavailable, say so plainly.`;

function parseBody(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  return null;
}

function sanitizeHistory(raw: unknown): ChatHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is ChatHistoryItem =>
        typeof item === 'object' &&
        item !== null &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0
    )
    .slice(-6)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 1200),
    }));
}

function mapUpstreamError(err: unknown): { status: number; message: string } {
  const errObj = err as { status?: number; message?: string };
  const msg = String(errObj?.message || 'Unable to generate weather analysis right now.');
  const status = typeof errObj?.status === 'number' ? errObj.status : 0;

  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Metro AI quota limit reached. Please try again in a moment.',
    };
  }
  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Metro AI could not authenticate with the Gemini API key. Check your GEMINI_API_KEY configuration.',
    };
  }
  return {
    status: 502,
    message: 'Metro AI encountered an issue analyzing the forecast. Please try again.',
  };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in your environment variables to enable Metro AI.',
      code: 'MISSING_GEMINI_KEY',
    });
    return;
  }

  const body = parseBody(req.body);
  if (!body) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }

  const mode = body.mode;
  if (mode !== 'analyze' && mode !== 'ask') {
    res.status(400).json({ error: 'Invalid mode. Expected "analyze" or "ask".' });
    return;
  }

  const weatherContext = body.weatherContext;
  if (!weatherContext || typeof weatherContext !== 'object' || Array.isArray(weatherContext)) {
    res.status(400).json({ error: 'A valid weatherContext object is required.' });
    return;
  }

  const contextJson = JSON.stringify(weatherContext);
  if (contextJson.length > 32000) {
    res.status(400).json({ error: 'weatherContext payload is too large.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    if (mode === 'analyze') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Analyze this live weather forecast snapshot for the selected location and return a structured JSON analysis:\n${contextJson}`,
        system_instruction: ANALYST_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Metro AI returned an empty analysis. Please try again.' });
        return;
      }

      const analysis = JSON.parse(rawText);
      res.status(200).json({ analysis });
      return;
    }

    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) {
      res.status(400).json({ error: 'Please enter a weather question.' });
      return;
    }
    if (question.length > 500) {
      res.status(400).json({ error: 'Question must be 500 characters or fewer.' });
      return;
    }

    const history = sanitizeHistory(body.history);
    const historyBlock =
      history.length > 0
        ? `\nRecent conversation for this location:\n${history.map((h) => `${h.role === 'user' ? 'User' : 'Metro AI'}: ${h.content}`).join('\n')}\n`
        : '';

    const prompt = `Current selected location weather forecast JSON:\n${contextJson}\n${historyBlock}\nUser question: ${question}\n\nAnswer concisely in plain text (no markdown headers or code blocks). Clearly separate reported forecast data from possibilities and practical suggestions when relevant.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: ANALYST_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      res.status(502).json({ error: 'Metro AI did not return a response. Please try again.' });
      return;
    }

    res.status(200).json({ answer });
  } catch (err) {
    console.error('Metro AI error:', err);
    const mapped = mapUpstreamError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
}
