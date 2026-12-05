export type LatLng = [number, number];

export type Route = {
  id: string;
  label: string;
  path: LatLng[];
  walkSeconds: number[];
  pointIds: string[];
};

export type WindPoint = {
  id: string;
  label: string;
  position: LatLng;
  samples: { measuredAt: string; meanMps: number; maxMps: number }[];
};

export type Scenario = {
  label: string;
  source: 'field' | 'demo';
  routes: Route[];
  points: WindPoint[];
};

export type RouteSummary = {
  routeId: string;
  walkSeconds: number | null;
  worstPointId: string | null;
  worstPointMps: number | null;
};

export type RankingResult = {
  summaries: RouteSummary[];
  fastestId: string | null;
  recommendedId: string | null;
  status: 'ranked' | 'insufficient-data';
};

export type RouteMapProps = {
  scenario: Scenario;
  recommendedRouteId: string | null;
  selectedPointId: string | null;
  onSelectPoint: (pointId: string) => void;
};
