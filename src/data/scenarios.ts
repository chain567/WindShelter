import type { LatLng, Scenario as SharedScenario } from '../types';

// The detailed segment brief and the current point-based baseline can load these fixtures.
type Segment = {
  id: string;
  label: string;
  path: LatLng[];
  walkSeconds: number | null;
  meanWindMps: number | null;
};

type SegmentScenario = {
  label: string;
  source: SharedScenario['source'];
  routes: { id: string; label: string; segments: Segment[] }[];
};

type Scenario = SharedScenario['routes'][number] extends { segments: unknown[] }
  ? SharedScenario
  : SegmentScenario;

const demoRoutes = [
  {
    id: 'A',
    label: 'Willoughby Street',
    segments: [
      {
        id: 'A1',
        label: 'Jay Street approach',
        path: [
          [40.69315300, -73.98738322], [40.69307210, -73.98738650], [40.69231280, -73.98741970],
          [40.69231120, -73.98739370], [40.69230280, -73.98729240], [40.69229470, -73.98719240],
          [40.69229630, -73.98717230], [40.69228944, -73.98694875],
        ],
        walkSeconds: 100,
        meanWindMps: 4,
      },
      {
        id: 'A2',
        label: 'Willoughby Street to Bridge Street',
        path: [
          [40.69228944, -73.98694875], [40.69228700, -73.98686940], [40.69227090, -73.98634550],
          [40.69227030, -73.98632770], [40.69226780, -73.98626930], [40.69226530, -73.98621000],
          [40.69226500, -73.98618490], [40.69224950, -73.98612320], [40.69223330, -73.98536620],
          [40.69223270, -73.98534130], [40.69222930, -73.98527380], [40.69222610, -73.98521260],
          [40.69222540, -73.98519260], [40.69231500, -73.98519049], [40.69231500, -73.98517200],
        ],
        walkSeconds: 120,
        meanWindMps: 4,
      },
    ],
  },
  {
    id: 'B',
    label: 'MetroTech Commons',
    segments: [
      {
        id: 'B1',
        label: 'Jay Street into Myrtle Promenade',
        path: [
          [40.69315300, -73.98738322], [40.69334830, -73.98737530], [40.69353100, -73.98736500],
          [40.69361000, -73.98736040], [40.69360900, -73.98733220], [40.69360710, -73.98730740],
          [40.69360440, -73.98727150], [40.69360070, -73.98722400], [40.69359820, -73.98719110],
          [40.69359570, -73.98715780], [40.69359380, -73.98713310], [40.69359500, -73.98710400],
          [40.69362730, -73.98707510], [40.69370870, -73.98706810], [40.69367630, -73.98619770],
          [40.69367580, -73.98618430], [40.69367431, -73.98609277],
        ],
        walkSeconds: 110,
        meanWindMps: 2,
      },
      {
        id: 'B2',
        label: 'MetroTech Commons near Lawrence Street',
        path: [
          [40.69367431, -73.98609277], [40.69366547, -73.98554849],
        ],
        walkSeconds: 30,
        meanWindMps: 8,
      },
      {
        id: 'B3',
        label: 'MetroTech Commons to the Bridge Street entrance',
        path: [
          [40.69366547, -73.98554849], [40.69365990, -73.98520570], [40.69310830, -73.98522780],
          [40.69310670, -73.98514910], [40.69309910, -73.98514940], [40.69304870, -73.98515780],
          [40.69301620, -73.98516330], [40.69294250, -73.98517570], [40.69231500, -73.98519049],
          [40.69231500, -73.98517200],
        ],
        walkSeconds: 122,
        meanWindMps: 2,
      },
    ],
  },
] satisfies SegmentScenario['routes'];

export const demoScenario = {
  label: 'Simulated demo',
  source: 'demo',
  routes: demoRoutes,
} satisfies Scenario;

export const fieldScenario = {
  label: 'Field survey — segment observations pending',
  source: 'field',
  routes: demoRoutes.map(({ id, label, segments }) => ({
    id,
    label,
    segments: segments.map(({ id, label, path }) => ({
      id,
      label,
      path: path.map(([lat, lng]): LatLng => [lat, lng]),
      walkSeconds: null,
      meanWindMps: null,
    })),
  })),
} satisfies Scenario;
