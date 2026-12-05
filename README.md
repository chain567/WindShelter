# WindShelter

WindShelter compares two walks from Clark Hall at 55 Clark Street to NYU Tandon at 6 MetroTech Center. Choose a route to see its mapped distance, estimated walking time, and time-weighted average wind speed. The map highlights the chosen route and wind alerts.

## Run locally

Use Node.js 24 LTS and npm. The app runs in the browser and loads its route data from the repository. The Leaflet street map requests tiles from OpenStreetMap over the internet. Setup requires no API key or environment file.

```sh
git clone https://github.com/chain567/WindShelter.git
cd WindShelter
npm ci
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>. Use Ctrl+C to stop the server.

## Try the demo

The page opens with distance-based walking times and simulated wind speeds. Compare both route cards, then select a route by its name or by tapping the map.

| Route | Mapped distance | Estimated walk | Simulated average wind | Highest segment mean |
| --- | ---: | ---: | ---: | --- |
| Via Tillary Street | 845 m | 10 min 26 sec | 5.32 m/s | 8.6 m/s over 223 m |
| Via Pierrepont Street | 1,012 m | 12 min 31 sec | 3.37 m/s | 4.2 m/s over 180 m |

The demo highlights segments with a mean wind speed of at least 7 m/s. Select a segment to inspect its estimate. Switch to **Field survey** to see field data, with pending estimates shown for missing measurements.

**Plan** accepts Clark Hall and NYU Tandon by name or address in either direction. **Route Insights** compares the two walks, shows wind against elapsed walking time, and lists missing field observations. Select a segment in the profile to locate it on the map. Swipe left or right on phones outside the map and form controls, or use the page navigation.

## Run the tests

Run both commands from the repository root. Vitest checks the scenario data. The Node test runner separately checks ranking, including the budget boundary, time-weighted averages, ties, missing values, and windy-segment alerts.

```sh
npm test
node --test tests/segment-ranking.node.mts
```

## Build and preview

```sh
npm run build
npm run preview
```

The build type-checks the app and writes the static site to `dist/`. Open the URL printed by the preview server to inspect the production build.

## Source guide

- [App.tsx](src/App.tsx) connects the route selection, wind level, and selected map segment.
- [Segment scenarios](src/segments/scenarios.ts) define the routes and observations. [Clark commute notes](docs/clark-commute.md) record the map and data sources.
- [Route ranking](src/segments/rankRoutes.ts) calculates walking times, average wind speeds, and segment alerts.
- [RouteMap.tsx](src/components/RouteMap.tsx) draws the routes and shows segment details.
