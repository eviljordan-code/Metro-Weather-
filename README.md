# Metro Weather — Live Weather Forecast & Map

Metro Weather is a responsive weather forecasting web application powered by the **Open-Meteo Weather & Geocoding APIs** and **Google Maps Platform**. It detects your exact browser coordinates with permission, reverse-geocodes your city name, displays real-time weather conditions, a 24-hour hourly strip, a 7-day forecast, and an interactive Google Map.

## Google Cloud Setup

Open-Meteo's standard non-commercial forecast and geocoding endpoints do not require an API key. Google Maps and reverse geocoding require a Google Maps Platform API key:

1. Open the [Google Cloud Console](https://console.cloud.google.com/google/maps-apis/?utm_campaign=gmp_mcp_codeassist_v1_aistudio).
2. Create or select a project.
3. Enable both APIs:
   - **Maps JavaScript API**
   - **Geocoding API**
4. Create an API key under **Credentials**.
5. Restrict the API key:
   - Under **Application restrictions**, choose **Websites (HTTP referrers)** and add your development and production URLs (e.g., `http://localhost:3000/*`, `https://your-app.vercel.app/*`).
   - Under **API restrictions**, restrict the key to **Maps JavaScript API** and **Geocoding API**.
   - Reference: [Restricting API keys](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys)

## Environment Variables

Copy `.env.example` to `.env` for local development:

```bash
VITE_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Never commit real API keys to source control. `GEMINI_API_KEY` is used only on the server side inside `/api/weather-ai` and is never exposed to the browser bundle.

## Local Development

```bash
npm install
npm run dev
```

The Express dev server runs on `http://localhost:3000`, serves the Vite app, proxies reverse-geocoding requests through `/api/reverse-geocode`, and serves Metro AI analysis through `/api/weather-ai`.

## Deploying to Vercel

Metro Weather includes `vercel.json` and standalone serverless functions at `api/reverse-geocode.ts` and `api/weather-ai.ts`.

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Vercel automatically detects Vite (`vite build` → `dist/`) and deploys both API routes under `api/`.
4. Go to **Project Settings → Environment Variables** and add:
   - `VITE_GOOGLE_MAPS_API_KEY`: your restricted Google Maps Platform API key
   - `GEMINI_API_KEY`: your Google Gemini API key for Metro AI
   - Environments: Production, Preview, Development
5. Deploy. HTTPS is enabled automatically on Vercel, which is required for browser Geolocation API access.

## SEO & Google Search Console

Metro Weather ships with full metadata (`index.html`), Open Graph / Twitter Cards (`public/og-metro-weather.jpg`, `1200×630`), Schema.org JSON-LD (`WebSite` and `SoftwareApplication`), `robots.txt`, and `sitemap.xml`.

When deployed to a custom domain:

1. Set `APP_URL` (e.g., `https://your-domain.com`) in your server environment so `server.ts` dynamically serves matching canonical URLs, Open Graph URLs, `robots.txt`, and `sitemap.xml`. If deploying purely as static files on Vercel, update the domain URL in `index.html`, `public/robots.txt`, and `public/sitemap.xml`.
2. Open [Google Search Console](https://search.google.com/search-console) and add your production domain property.
3. Verify ownership using either a DNS TXT record (recommended for domain properties) or the HTML tag method:
   - Copy only the verification token value from Google's `<meta name="google-site-verification" content="TOKEN" />` tag.
   - Set `GOOGLE_SITE_VERIFICATION=TOKEN` in your server environment (or paste the meta tag directly into `index.html` `<head>`).
4. Once verified, open **Sitemaps** in Google Search Console, enter `sitemap.xml`, and click **Submit**.
5. Use **URL Inspection** to confirm Googlebot can render the homepage and see Metro Weather's headings, descriptions, and structured data without errors.

