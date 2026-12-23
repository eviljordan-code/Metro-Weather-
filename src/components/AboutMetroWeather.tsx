import { CalendarDays, Clock, MapPin, Search, Sparkles, Sun } from 'lucide-react';
import { Reveal } from './Reveal';

const GUIDE_ITEMS = [
  {
    icon: MapPin,
    title: 'Check current weather near you',
    body: 'Allow browser location access to load local weather conditions for your exact coordinates. Metro Weather displays live temperature, feels-like readings, humidity, wind speed and direction, visibility, UV index, rainfall chance, sunrise, and sunset—without exposing or indexing your private GPS coordinates.',
  },
  {
    icon: Clock,
    title: 'View hourly weather forecasts',
    body: 'Scroll the 24-hour forecast strip for hour-by-hour weather updates, including expected temperature shifts, sky conditions, wind speeds, and precipitation probability so you can time commutes, errands, or outdoor plans confidently.',
  },
  {
    icon: CalendarDays,
    title: 'Plan ahead with the 7-day forecast',
    body: 'Review the weekly 7-day weather forecast to compare daily highs and lows, rain chances, peak UV levels, and wind trends across the week ahead. Switch between Celsius (°C) and Fahrenheit (°F) anytime from the header.',
  },
  {
    icon: Sparkles,
    title: 'Intelligent insights with Metro AI',
    body: 'Metro AI acts as your built-in AI weather assistant, turning real-time forecast data into plain-language summaries. Explore morning-to-evening outlooks, cautious weather possibilities, practical recommendations, and direct answers to follow-up questions.',
  },
  {
    icon: Search,
    title: 'Search cities worldwide',
    body: 'Looking beyond your area? Use the search bar at the top of Metro Weather to look up cities, towns, and regions globally. Selecting any result updates the live weather forecast, interactive map, atmospheric analysis, and Metro AI view instantly.',
  },
  {
    icon: Sun,
    title: 'Detailed atmospheric weather analysis',
    body: 'Open the navigation menu to jump directly to deeper reports on humidity and dew point, wind gusts and compass direction, visibility clarity, UV exposure bands, rain and precipitation volume, daylight duration, and barometric pressure.',
  },
];

export function AboutMetroWeather() {
  return (
    <section
      id="about-metro-weather"
      aria-labelledby="about-metro-weather-heading"
      className="pt-4 scroll-mt-8"
    >
      <Reveal variant="fade-up">
        <div className="w-full min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-8">
          <div className="max-w-5xl">
            <h2
              id="about-metro-weather-heading"
              className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
            >
              About Metro Weather
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Metro Weather is a fast, modern web app built to deliver a live weather forecast you can read at a glance. Whether you are checking the weather forecast today, monitoring local weather conditions before stepping outside, or comparing a 7-day weather forecast for upcoming travel, every reading comes directly from live meteorological data—paired with an interactive map and clear weather analysis.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {GUIDE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 p-5"
                >
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 mb-3">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.body}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
