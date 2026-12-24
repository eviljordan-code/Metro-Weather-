import { SeasonalTtlCache } from '../src/seasonal-intelligence/seasonal-cache.ts';
import { classifySeasonalConditions } from '../src/seasonal-intelligence/seasonal-classifier.ts';
import {
  fetchDustAerosolSnapshot,
  fetchSeasonalWeatherSnapshot,
  normalizeOpenMeteoForecast,
  validateCoordinates,
} from '../src/seasonal-intelligence/seasonal-data-service.ts';
import type { SeasonalAnalysisResult } from '../src/seasonal-intelligence/seasonal-types.ts';

interface VercelReq {
  method?: string;
  query?: Record<string, unknown>;
  body?: unknown;
}

interface VercelRes {
  status(code: number): { json(payload: unknown): void };
}

const analysisCache = new SeasonalTtlCache<SeasonalAnalysisResult>(20 * 60 * 1000, 120);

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

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use GET or POST.' });
    return;
  }

  let latRaw: unknown;
  let lngRaw: unknown;
  let forceRefresh = false;
  let suppliedForecast: unknown = null;

  if (req.method === 'GET') {
    latRaw = req.query?.lat ?? req.query?.latitude;
    lngRaw = req.query?.lng ?? req.query?.longitude;
    forceRefresh = req.query?.refresh === 'true' || req.query?.refresh === '1';
  } else {
    const body = parseBody(req.body);
    if (!body) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    latRaw = body.latitude ?? body.lat;
    lngRaw = body.longitude ?? body.lng;
    forceRefresh = body.forceRefresh === true;
    suppliedForecast = body.forecast ?? null;
  }

  const coords = validateCoordinates(latRaw, lngRaw);
  if (!coords) {
    res.status(400).json({ error: 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.' });
    return;
  }

  const cacheKey = SeasonalTtlCache.coordKey(coords.lat, coords.lng, 'analysis');
  if (!forceRefresh && req.method === 'GET') {
    const cached = analysisCache.get(cacheKey);
    if (cached) {
      res.status(200).json({ result: cached, cached: true });
      return;
    }
  }

  try {
    let weatherSnapshot = suppliedForecast ? normalizeOpenMeteoForecast(suppliedForecast) : null;

    if (weatherSnapshot) {
      // Ensure client-supplied coordinates match the forecast snapshot within a reasonable tolerance
      if (
        Math.abs(weatherSnapshot.latitude - coords.lat) > 1 ||
        Math.abs(weatherSnapshot.longitude - coords.lng) > 1
      ) {
        weatherSnapshot = null;
      }
    }

    const [resolvedWeather, dustSnapshot] = await Promise.all([
      weatherSnapshot
        ? Promise.resolve(weatherSnapshot)
        : fetchSeasonalWeatherSnapshot(coords.lat, coords.lng),
      fetchDustAerosolSnapshot(coords.lat, coords.lng, { forceRefresh }),
    ]);

    const result = classifySeasonalConditions(resolvedWeather, dustSnapshot);
    analysisCache.set(cacheKey, result);

    res.status(200).json({ result, cached: false });
  } catch (err) {
    console.error('Seasonal intelligence API error:', err);
    res.status(502).json({
      error: 'Unable to evaluate seasonal intelligence right now. Please try again shortly.',
    });
  }
}
