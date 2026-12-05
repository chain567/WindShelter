export type LatLng = [number, number]

export type Segment = {
  id: string
  label: string
  path: LatLng[]
  walkSeconds: number | null
  meanWindMps: number | null
}

export type Route = { id: string; label: string; segments: Segment[] }
export type Scenario = { label: string; source: 'demo' | 'field'; routes: Route[] }

export type RouteSummary = {
  routeId: string
  totalSeconds: number | null
  averageWindMps: number | null
  peakWindSegment: Segment | null
  windySegmentIds: string[]
}

export type RankingResult = {
  summaries: RouteSummary[]
  fastestId: string | null
  recommendedId: string | null
  status: 'ranked' | 'insufficient-data'
}
