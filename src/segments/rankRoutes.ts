import type { Scenario, Route, RouteSummary, RankingResult, Segment } from './types'

export const WIND_ALERT_MPS = 7

export function summarizeRoute(route: Route): RouteSummary {
  let seconds = 0
  let weightedWind = 0
  let completeTime = route.segments.length > 0
  let completeWind = true
  const windySegmentIds: string[] = []
  let peakWindSegment: Segment | null = null

  for (const segment of route.segments) {
    const { id, walkSeconds, meanWindMps } = segment
    const validTime = walkSeconds !== null && Number.isFinite(walkSeconds) && walkSeconds > 0
    const validWind = meanWindMps !== null && Number.isFinite(meanWindMps) && meanWindMps >= 0
    if (validTime) seconds += walkSeconds
    else completeTime = false
    if (!validWind) completeWind = false
    if (validTime && validWind) weightedWind += walkSeconds * meanWindMps
    if (validWind && meanWindMps > (peakWindSegment?.meanWindMps ?? -Infinity)) peakWindSegment = segment
    if (validWind && meanWindMps >= WIND_ALERT_MPS) windySegmentIds.push(id)
  }

  return {
    routeId: route.id,
    totalSeconds: completeTime ? seconds : null,
    averageWindMps: completeTime && completeWind ? weightedWind / seconds : null,
    peakWindSegment: completeWind ? peakWindSegment : null,
    windySegmentIds,
  }
}

export function rankRoutes(scenario: Scenario, maxExtraSeconds: number): RankingResult {
  const summaries = scenario.routes.map(summarizeRoute)
  const timed = summaries.filter((r): r is RouteSummary & { totalSeconds: number } =>
    r.totalSeconds !== null
  ).sort((a, b) => a.totalSeconds - b.totalSeconds)
  const fastest = timed[0]
  const result: RankingResult = {
    summaries, fastestId: fastest?.routeId ?? null, recommendedId: null, status: 'insufficient-data',
  }
  if (!fastest || summaries.length !== 2 || timed.length !== 2 ||
      timed.some(r => r.averageWindMps === null)) return result

  const budget = Number.isFinite(maxExtraSeconds) ? Math.max(0, maxExtraSeconds) : 0
  const eligible = timed.filter(r => r.totalSeconds <= fastest.totalSeconds + budget)
  // Timed routes are already ordered fastest first, including when wind scores tie.
  const best = eligible.reduce((a, b) => b.averageWindMps! < a.averageWindMps! ? b : a)
  return { ...result, recommendedId: best.routeId, status: 'ranked' }
}
