// STUB: Role 3 replaces this file
import type { Scenario, WindPoint } from '../types';
import type { RankingWithEligibility } from './contracts';

function median(values: number[]) {
  const sorted = values.filter(value => Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function summarizePoint(point: WindPoint) {
  return median(point.samples.map(sample => sample.meanMps));
}

export function rankRoutes(scenario: Scenario, maxExtraSeconds: number): RankingWithEligibility {
  const points = new Map(scenario.points.map(point => [point.id, point]));
  const measuredCounts: number[] = [];
  const summaries = scenario.routes.map(route => {
    const measured = route.pointIds.flatMap(id => {
      const point = points.get(id);
      const wind = point ? summarizePoint(point) : null;
      return wind === null ? [] : [{ id, wind }];
    });
    measuredCounts.push(measured.length);
    const worst = measured.sort((a, b) => b.wind - a.wind)[0];
    return {
      routeId: route.id,
      walkSeconds: median(route.walkSeconds),
      worstPointId: worst?.id ?? null,
      worstPointMps: worst?.wind ?? null,
    };
  });
  const timed = summaries.filter(row => row.walkSeconds !== null)
    .sort((a, b) => a.walkSeconds! - b.walkSeconds!);
  const fastest = timed[0];
  const eligible = timed.filter(row => row.walkSeconds! - fastest.walkSeconds! <= maxExtraSeconds);
  const insufficientReason = !fastest || timed.length !== summaries.length ? 'no-walk-time'
    : measuredCounts.includes(0) ? 'no-wind-samples'
    : new Set(measuredCounts).size > 1 ? 'unequal-point-counts' : null;
  const best = insufficientReason ? null : [...eligible]
    .sort((a, b) => a.worstPointMps! - b.worstPointMps! || a.walkSeconds! - b.walkSeconds!)[0];
  return {
    summaries,
    fastestId: fastest?.routeId ?? null,
    recommendedId: best?.routeId ?? null,
    status: insufficientReason ? 'insufficient-data' : 'ranked',
    eligibleIds: eligible.map(row => row.routeId),
    insufficientReason,
  };
}
