import { Gauge } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { WeatherDetails } from '../components/WeatherDetails';
import { AtmosphereSection } from '../components/sections/AtmosphereSection';
import { HumiditySection } from '../components/sections/HumiditySection';
import { PrecipitationSection } from '../components/sections/PrecipitationSection';
import { SunTimesSection } from '../components/sections/SunTimesSection';
import { UvSection } from '../components/sections/UvSection';
import { VisibilitySection } from '../components/sections/VisibilitySection';
import { WindSection } from '../components/sections/WindSection';
import type {
  DailyItem,
  HourlyItem,
  SelectedLocation,
  TempUnit,
  WeatherForecastResponse,
} from '../types/weather';

interface WeatherDetailsPageProps {
  location: SelectedLocation;
  forecast: WeatherForecastResponse;
  hourlyItems: HourlyItem[];
  dailyItems: DailyItem[];
  currentVisibilityMeters: number | null;
  currentUvIndex: number | null;
  currentPressureHpa: number | null;
  currentDewPointC: number | null;
  unit: TempUnit;
  now: Date;
  onBackHome: () => void;
}

export function WeatherDetailsPage({
  location,
  forecast,
  hourlyItems,
  dailyItems,
  currentVisibilityMeters,
  currentUvIndex,
  currentPressureHpa,
  currentDewPointC,
  unit,
  now,
  onBackHome,
}: WeatherDetailsPageProps) {
  return (
    <div className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Weather Details"
        subtitle={`In-depth humidity, wind, pressure, visibility, UV & sun breakdown for ${location.name}`}
        icon={<Gauge className="w-5 h-5" />}
        onBackHome={onBackHome}
      />

      <Reveal variant="fade-up">
        <WeatherDetails
          forecast={forecast}
          today={dailyItems[0]}
          currentVisibilityMeters={currentVisibilityMeters}
        />
      </Reveal>

      <HumiditySection
        forecast={forecast}
        hourlyItems={hourlyItems}
        currentDewPointC={currentDewPointC}
        unit={unit}
      />

      <WindSection
        forecast={forecast}
        hourlyItems={hourlyItems}
        today={dailyItems[0]}
      />

      <VisibilitySection
        forecast={forecast}
        hourlyItems={hourlyItems}
        currentVisibilityMeters={currentVisibilityMeters}
      />

      <UvSection
        hourlyItems={hourlyItems}
        currentUvIndex={currentUvIndex}
        today={dailyItems[0]}
      />

      <PrecipitationSection
        forecast={forecast}
        hourlyItems={hourlyItems}
        dailyItems={dailyItems}
      />

      <SunTimesSection
        forecast={forecast}
        today={dailyItems[0]}
        tomorrow={dailyItems[1]}
        currentUvIndex={currentUvIndex}
        now={now}
      />

      <AtmosphereSection
        forecast={forecast}
        hourlyItems={hourlyItems}
        currentPressureHpa={currentPressureHpa}
        currentDewPointC={currentDewPointC}
        unit={unit}
      />
    </div>
  );
}
