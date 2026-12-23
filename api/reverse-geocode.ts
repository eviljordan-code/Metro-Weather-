const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface AddressComponent {
  longText?: string;
  shortText?: string;
  long_name?: string;
  short_name?: string;
  types?: string[];
}

function pickComponent(components: AddressComponent[] | undefined, types: string[]): string {
  if (!components || !Array.isArray(components)) return '';
  for (const target of types) {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(target));
    if (match) {
      return match.longText || match.long_name || match.shortText || match.short_name || '';
    }
  }
  return '';
}

function extractPlace(components: AddressComponent[] | undefined, formattedAddress: string) {
  return {
    city: pickComponent(components, [
      'locality',
      'postal_town',
      'sublocality_level_1',
      'sublocality',
      'administrative_area_level_2',
      'administrative_area_level_3',
    ]),
    region: pickComponent(components, ['administrative_area_level_1']),
    country: pickComponent(components, ['country']),
    formattedAddress,
  };
}

interface VercelReq {
  query: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status(code: number): { json(payload: unknown): void };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  const latRaw = Array.isArray(req.query.lat) ? req.query.lat[0] : req.query.lat;
  const lngRaw = Array.isArray(req.query.lng) ? req.query.lng[0] : req.query.lng;
  const lat = Number(latRaw);
  const lng = Number(lngRaw);

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY') {
    res.status(503).json({
      error: 'Google Maps API key is not configured.',
      code: 'MISSING_API_KEY',
    });
    return;
  }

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
      res.status(429).json({ error: 'Quota exceeded for Geocoding API', quotaExceeded: true });
      return;
    }

    if (v4Res.ok) {
      const data = await v4Res.json() as {
        results?: Array<{ formattedAddress?: string; addressComponents?: AddressComponent[]; types?: string[] }>;
      };
      const results = data.results ?? [];
      if (results.length > 0) {
        const best =
          results.find((r) => r.types?.includes('locality') || r.types?.includes('postal_town')) ||
          results[0];
        const parsed = extractPlace(best.addressComponents, best.formattedAddress || '');
        for (const item of results) {
          if (parsed.city && parsed.region && parsed.country) break;
          const extra = extractPlace(item.addressComponents, item.formattedAddress || '');
          if (!parsed.city && extra.city) parsed.city = extra.city;
          if (!parsed.region && extra.region) parsed.region = extra.region;
          if (!parsed.country && extra.country) parsed.country = extra.country;
        }
        res.status(200).json({ ...parsed, source: 'google_v4' });
        return;
      }
    }

    const legacyUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    legacyUrl.searchParams.set('latlng', `${lat},${lng}`);
    legacyUrl.searchParams.set('language', 'en');
    legacyUrl.searchParams.set('key', apiKey);

    const legacyRes = await fetch(legacyUrl.toString(), {
      headers: { 'X-Goog-Maps-Solution-ID': SOLUTION_ID },
    });

    if (legacyRes.status === 429) {
      res.status(429).json({ error: 'Quota exceeded for Geocoding API', quotaExceeded: true });
      return;
    }

    const legacyData = await legacyRes.json() as {
      status?: string;
      error_message?: string;
      results?: Array<{ formatted_address?: string; address_components?: AddressComponent[]; types?: string[] }>;
    };

    if (legacyData.status === 'OVER_QUERY_LIMIT' || legacyData.status === 'OVER_DAILY_LIMIT') {
      res.status(429).json({ error: 'Quota exceeded for Geocoding API', quotaExceeded: true });
      return;
    }

    if (legacyData.status === 'ZERO_RESULTS') {
      res.status(404).json({ error: 'No address found for these coordinates.' });
      return;
    }

    if (legacyData.status !== 'OK' || !legacyData.results?.length) {
      res.status(502).json({
        error: legacyData.error_message || `Geocoding failed (${legacyData.status || legacyRes.status}).`,
      });
      return;
    }

    const best =
      legacyData.results.find((r) => r.types?.includes('locality') || r.types?.includes('postal_town')) ||
      legacyData.results[0];
    const parsed = extractPlace(best.address_components, best.formatted_address || '');
    for (const item of legacyData.results) {
      if (parsed.city && parsed.region && parsed.country) break;
      const extra = extractPlace(item.address_components, item.formatted_address || '');
      if (!parsed.city && extra.city) parsed.city = extra.city;
      if (!parsed.region && extra.region) parsed.region = extra.region;
      if (!parsed.country && extra.country) parsed.country = extra.country;
    }

    res.status(200).json({ ...parsed, source: 'google_legacy' });
  } catch {
    res.status(502).json({ error: 'Unable to reach Google Geocoding service.' });
  }
}
