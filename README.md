# WindShelter

WindShelter compares two walks from 370 Jay Street to the Jay St–MetroTech subway entrance at Bridge and Willoughby. Set how many extra seconds you can walk. Among routes within that budget, the app recommends the one with the lowest estimated average wind, weighting each segment by the time spent walking it.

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

The page opens with simulated walking times and wind speeds. Move the slider from 41 to 42 seconds to see the recommendation change.

| Extra time allowed | Recommended walk | Walk time | Estimated average wind | Windy segment |
| --- | --- | ---: | ---: | --- |
| 41 s | A via Willoughby Street | 220 s | 4.00 m/s | None |
| 42 s | B via MetroTech Commons | 262 s | 2.69 m/s | B2, 30 s at 8 m/s |

At 42 seconds, B fits the budget exactly. Select B2 on the map to inspect the stretch that triggers the demo’s 7 m/s alert threshold. The field scenario has mapped geometry and awaits measured times and wind speeds. The current page loads the demo scenario.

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

- [App.tsx](src/App.tsx) connects the walking budget, recommendation, and selected map segment.
- [Segment scenarios](src/segments/scenarios.ts) define the routes and observations. [Field notes](docs/field-notes.md) record the mapped endpoints and survey procedure.
- [Route ranking](src/segments/rankRoutes.ts) calculates walking times, average wind speeds, and segment alerts.
- [RouteMap.tsx](src/components/RouteMap.tsx) draws the routes and shows segment details.
