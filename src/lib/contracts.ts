import type { RankingResult, Scenario } from '../types';

export const SLIDER_MAX_EXTRA_SECONDS = 120;
export const DEFAULT_EXTRA_SECONDS = 60;
export const ROUTE_COLORS: Readonly<Record<string, string>> = { A: '#0072B2', B: '#D55E00' };
export const LABELS = { field: 'Field measurements', demo: 'Simulated demo' } as const;

export function formatWind(value: number) {
  return `${value.toFixed(1)} m/s`;
}

export type Conditions = {
  measuredAt: string | null;
  station: string | null;
  windFrom: string | null;
  windDegrees: number | null;
  windMps: number | null;
  note: string | null;
};

export type ScenarioWithConditions = Scenario & { conditions: Conditions };
export type InsufficientReason = 'no-walk-time' | 'no-wind-samples' | 'unequal-point-counts';
export type RankingWithEligibility = RankingResult & {
  eligibleIds: string[];
  insufficientReason: InsufficientReason | null;
};
