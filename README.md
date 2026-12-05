# WindShelter

WindShelter compares two walks from 370 Jay Street to the Jay St–MetroTech subway entrance at Bridge and Willoughby. Choose either route to see its estimated walking time and time-weighted average wind level. The map highlights the chosen route and any windy segments.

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

The page opens with simulated walking times and wind speeds. Compare both route cards, then select a route by its name or by tapping the map. Walking-time differences compare baseline durations. Wind-related delay is unknown.

| Route | Estimated walk | Estimated average wind | Windy segment |
| --- | ---: | --- | --- |
| Willoughby Street | 3 min 40 sec | Light wind · 4.00 m/s | None |
| MetroTech Commons | 4 min 22 sec | Light wind · 2.69 m/s | B2, 30 s at 8 m/s |

The prototype labels 0 m/s as no wind, values above 0 and below 7 m/s as light wind, and values at or above 7 m/s as strong wind. Select a segment to inspect its estimate. Switch to **Field survey** to see field data, with pending estimates shown for missing measurements.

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
- [Segment scenarios](src/segments/scenarios.ts) define the routes and observations. [Field notes](docs/field-notes.md) record the mapped endpoints and survey procedure.
- [Route ranking](src/segments/rankRoutes.ts) calculates walking times, average wind speeds, and segment alerts.
- [RouteMap.tsx](src/components/RouteMap.tsx) draws the routes and shows segment details.
