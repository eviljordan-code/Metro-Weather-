import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import seasonalIntelligenceHandler from './api/seasonal-intelligence.ts';
import weatherAiHandler from './api/weather-ai.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface ParsedPlace {
  city: string;
  region: string;
  country: string;
  formattedAddress: string;
  source: 'google_v4' | 'google_legacy';
}

function pickComponent(
  components: Array<{ longText?: string; shortText?: string; long_name?: string; short_name?: string; types?: string[] }> | undefined,
  candidateTypes: string[],
  preferShort = false
): string {
  if (!components || !Array.isArray(components)) return '';
  for (const target of candidateTypes) {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(target));
    if (match) {
      if (preferShort) {
        return match.shortText || match.short_name || match.longText || match.long_name || '';
      }
      return match.longText || match.long_name || match.shortText || match.short_name || '';
    }
  }
  return '';
}

function extractPlaceFromComponents(
  components: Array<{ longText?: string; shortText?: string; long_name?: string; short_name?: string; types?: string[] }> | undefined,
  formattedAddress: string,
  source: 'google_v4' | 'google_legacy'
): ParsedPlace {
  const city =
    pickComponent(components, [
      'locality',
      'postal_town',
      'sublocality_level_1',
      'sublocality',
      'administrative_area_level_2',
      'administrative_area_level_3',
    ]) || '';

  const region = pickComponent(components, ['administrative_area_level_1'], false);
  const country = pickComponent(components, ['country'], false);

  return {
    city,
    region,
    country,
    formattedAddress,
    source,
  };
}

async function reverseGeocodeWithGoogle(lat: number, lng: number, apiKey: string) {
  // Attempt Geocoding API v4 first
  try {
    const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
    v4Url.searchParams.set('location.latitude', String(lat));
    v4Url.searchParams.set('location.longitude', String(lng));
    v4Url.searchParams.set('languageCode', 'en');

    const v4Res = await fetch(v4Url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'results.formattedAddress,results.addressComponents,results.types',
        'X-Goog-Maps-Solution-ID': SOLUTION_ID,
      },
    });

    if (v4Res.status === 429) {
      return { status: 429, body: { error: 'Quota exceeded for Geocoding API', quotaExceeded: true } };
    }

    if (v4Res.ok) {
      const data = await v4Res.json() as {
        results?: Array<{
          formattedAddress?: string;
          addressComponents?: Array<{ longText?: string; shortText?: string; types?: string[] }>;
          types?: string[];
        }>;
      };
      const results = data.results ?? [];
      if (results.length > 0) {
        // Prefer a locality result for clean city/region/country naming
        const best =
          results.find((r) => r.types?.includes('locality') || r.types?.includes('postal_town')) ||
          results[0];
        const parsed = extractPlaceFromComponents(
          best.addressComponents,
          best.formattedAddress || '',
          'google_v4'
        );
        // Backfill missing parts from broader results if needed
        if (!parsed.city || !parsed.region || !parsed.country) {
          for (const item of results) {
            const extra = extractPlaceFromComponents(item.addressComponents, item.formattedAddress || '', 'google_v4');
            if (!parsed.city && extra.city) parsed.city = extra.city;
            if (!parsed.region && extra.region) parsed.region = extra.region;
            if (!parsed.country && extra.country) parsed.country = extra.country;
            if (parsed.city && parsed.region && parsed.country) break;
          }
        }
        return { status: 200, body: parsed };
      }
      return { status: 404, body: { error: 'No address found for these coordinates.' } };
    }

    const errText = await v4Res.text();
    if (errText.includes('RESOURCE_EXHAUSTED') || errText.includes('OVER_QUERY_LIMIT')) {
      return { status: 429, body: { error: 'Quota exceeded for Geocoding API', quotaExceeded: true } };
    }
  } catch (err) {
    console.warn('Geocoding API v4 request failed, falling back to classic REST:', err);
  }

  // Fallback to classic Geocoding REST endpoint
  const legacyUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  legacyUrl.searchParams.set('latlng', `${lat},${lng}`);
  legacyUrl.searchParams.set('language', 'en');
  legacyUrl.searchParams.set('key', apiKey);

  const legacyRes = await fetch(legacyUrl.toString(), {
    headers: {
      'X-Goog-Maps-Solution-ID': SOLUTION_ID,
    },
  });

  if (legacyRes.status === 429) {
    return { status: 429, body: { error: 'Quota exceeded for Geocoding API', quotaExceeded: true } };
  }

  const data = await legacyRes.json() as {
    status?: string;
    error_message?: string;
    results?: Array<{
      formatted_address?: string;
      address_components?: Array<{ long_name?: string; short_name?: string; types?: string[] }>;
      types?: string[];
    }>;
  };

  if (data.status === 'OVER_QUERY_LIMIT' || data.status === 'OVER_DAILY_LIMIT') {
    return { status: 429, body: { error: 'Quota exceeded for Geocoding API', quotaExceeded: true } };
  }

  if (data.status === 'ZERO_RESULTS') {
    return { status: 404, body: { error: 'No address found for these coordinates.' } };
  }

  if (data.status !== 'OK' || !data.results?.length) {
    return {
      status: legacyRes.ok ? 502 : legacyRes.status,
      body: {
        error: data.error_message || `Geocoding failed (${data.status || legacyRes.status}).`,
        code: data.status || 'GEOCODING_ERROR',
      },
    };
  }

  const best =
    data.results.find((r) => r.types?.includes('locality') || r.types?.includes('postal_town')) ||
    data.results[0];
  const parsed = extractPlaceFromComponents(
    best.address_components,
    best.formatted_address || '',
    'google_legacy'
  );

  if (!parsed.city || !parsed.region || !parsed.country) {
    for (const item of data.results) {
      const extra = extractPlaceFromComponents(item.address_components, item.formatted_address || '', 'google_legacy');
      if (!parsed.city && extra.city) parsed.city = extra.city;
      if (!parsed.region && extra.region) parsed.region = extra.region;
      if (!parsed.country && extra.country) parsed.country = extra.country;
      if (parsed.city && parsed.region && parsed.country) break;
    }
  }

  return { status: 200, body: parsed };
}

const DEFAULT_SITE_ORIGIN = 'https://ais-pre-2hph7w5bx5shxpnmtbw4dp-327283447939.europe-west2.run.app';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveSiteOrigin(req?: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // ignore invalid APP_URL and fall back
    }
  }
  if (req) {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    if (rawHost && /^[a-zA-Z0-9.:-]+$/.test(rawHost) && (rawProto === 'https' || rawProto === 'http')) {
      return `${rawProto}://${rawHost}`;
    }
  }
  return DEFAULT_SITE_ORIGIN;
}

function applySeoToHtml(html: string, origin: string): string {
  let output = html.replaceAll(DEFAULT_SITE_ORIGIN, origin);
  const verificationToken = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  if (verificationToken && !output.includes('name="google-site-verification"')) {
    const tag = `    <meta name="google-site-verification" content="${escapeHtmlAttr(verificationToken)}" />\n`;
    output = output.replace('</head>', `${tag}  </head>`);
  }
  return output;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Prevent private API proxy endpoints from being indexed
  app.use('/api', (_req: Request, res: Response, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Serve service worker with no-cache so browser updates are detected immediately
  app.use('/sw.js', (_req: Request, res: Response, next) => {
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    next();
  });

  // Dynamic robots.txt aligned to the active deployment origin
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        [
          '# Robots.txt for Metro Weather',
          'User-agent: *',
          'Allow: /',
          'Disallow: /api/',
          '',
          `Sitemap: ${origin}/sitemap.xml`,
          '',
        ].join('\n')
      );
  });

  // Dynamic sitemap.xml aligned to the active deployment origin
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolveSiteOrigin(req);
    const urls = [
      { path: '/', priority: '1.0', freq: 'daily' },
      { path: '/forecast', priority: '0.8', freq: 'daily' },
      { path: '/weather-details', priority: '0.8', freq: 'daily' },
      { path: '/seasonal-intelligence', priority: '0.8', freq: 'daily' },
      { path: '/weather-map', priority: '0.7', freq: 'weekly' },
      { path: '/metro-ai', priority: '0.8', freq: 'weekly' },
      { path: '/settings', priority: '0.5', freq: 'monthly' },
    ];
    const entries = urls.map(
      (u) =>
        [
          '  <url>',
          `    <loc>${escapeHtmlAttr(`${origin}${u.path}`)}</loc>`,
          `    <changefreq>${u.freq}</changefreq>`,
          `    <priority>${u.priority}</priority>`,
          '  </url>',
        ].join('\n')
    );
    res
      .status(200)
      .type('application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries,
          '</urlset>',
          '',
        ].join('\n')
      );
  });

  app.post('/api/weather-ai', async (req: Request, res: Response) => {
    await weatherAiHandler(req, res);
  });

  app.all('/api/seasonal-intelligence', async (req: Request, res: Response) => {
    await seasonalIntelligenceHandler(req, res);
  });

  app.get('/api/reverse-geocode', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
      return;
    }

    const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY') {
      res.status(503).json({
        error: 'Google Maps API key is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const result = await reverseGeocodeWithGoogle(lat, lng, apiKey);
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('Reverse geocoding proxy error:', err);
      res.status(502).json({ error: 'Unable to reach Google Geocoding service.' });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(url, template);
        const html = applySeoToHtml(transformed, resolveSiteOrigin(req));
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`) || filePath.endsWith('og-metro-weather.jpg')) {
            res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        const rawHtml = fs.readFileSync(indexHtml, 'utf-8');
        const html = applySeoToHtml(rawHtml, resolveSiteOrigin(req));
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Metro Weather server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
