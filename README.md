# Wind & Seek

Compare the time and wind exposure of two walks between Clark Hall at 55 Clark Street and NYU Tandon at 6 MetroTech Center. The campus pilot covers both directions and links route comparisons to street-level map segments.

[Open the live demo](https://chain567.github.io/WindShelter/)

## What works today

| View | What you can do |
| --- | --- |
| **Plan** | Choose Clark Hall and NYU Tandon by name or address, then swap them for the return trip. |
| **Map** | Select a route and inspect segments from the comparison cards next to the map on desktop or below it on phones. The selected route is solid green, the alternative is dashed blue, and wind alerts are orange. |
| **Routes** | Compare mapped distance, estimated time, time-weighted average wind, and the highest-wind segment's mean and length. Select any segment to find it on the map. |
| **Insights** | See the time-and-wind trade-off, inspect wind along each walk, and expand **Field survey progress** to check observations. |

On phones, use the bottom navigation or swipe between views outside the map and form controls.

### Demo trip

| Route | Mapped distance | Estimated walk | Simulated average wind | Highest segment mean |
| --- | ---: | ---: | ---: | --- |
| Via Tillary Street | 845 m | 10 min 26 sec | 5.32 m/s | 8.6 m/s over 223 m |
| Via Pierrepont Street | 1,012 m | 12 min 31 sec | 3.37 m/s | 4.2 m/s over 180 m |

In the simulation, Pierrepont takes **2 min 5 sec** longer and lowers the average wind by **1.95 m/s**. The Tillary alert spans Cadman Plaza West through the Adams Street crossing.

## Data and coverage

- **Routes.** The planner uses two mapped pedestrian routes. The return trip reverses their geometry and segment order.
- **Simulated demo.** Wind speeds are illustrative segment means. Walking times use mapped distance and a baseline of 1.35 m/s, excluding signal waits and wind delays. The demo flags segment means at or above 7 m/s.
- **Field survey.** All seven segments are awaiting observed walking times and wind readings. The map still shows the route geometry. A complete comparison requires time and wind values for both routes.

The endpoints, geometry sources, and survey method are documented in the [Clark commute notes](docs/clark-commute.md).

## Roadmap

| Priority | Feature | First useful release |
| --- | --- | --- |
| **P0** | Field data and freshness | Survey both routes in both directions during several wind conditions. Record walk time, wind speed and direction, timestamp, and sample count. Import results and show coverage and freshness. Use any [NWS hourly forecast](https://www.weather.gov/documentation/services-web-api) as regional context. |
| **P0** | Route recommendation | Let walkers choose **Fastest** or **Less wind** with an extra-time limit. Show the minutes traded for lower average wind, plus distance and time in high-wind segments. |
| **P1** | Follow a selected walk | Provide a **Start walk** action with a steps list and optional location access, or a map handoff that carries the selected route's waypoints. Keep the steps usable on a weak connection. |
| **P1** | Save and share a commute | Restore the chosen direction and route after reload. A share link opens the same trip and route on a second device. |
| **P2** | Cover more campus walks | Add nearby residences and campus buildings once the pilot data and routing are reliable. Test the expanded flow with keyboard, screen reader, and mobile browser users. |

## Run locally

Use Node.js 24 LTS and npm. React, TypeScript, Vite, and Leaflet power the static app. OpenStreetMap tiles require an internet connection. Setup requires no API key.

```sh
git clone https://github.com/chain567/WindShelter.git
cd WindShelter
npm ci
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

## Test and build

```sh
npm test
node --test tests/segment-ranking.node.mts
npm run build
npm run preview
```

Vitest checks scenario geometry and data. The Node tests exercise route ranking and missing-data behavior. Vite builds the static site into `dist/`.

## Source guide

- [Trip definitions](src/segments/trip.ts) define supported places and reverse routing.
- [Segment scenarios](src/segments/scenarios.ts) provide demo and field data.
- [Route ranking](src/segments/rankRoutes.ts) calculates walking time, average wind, and alerts.
- [Route map](src/components/RouteMap.tsx) and [route insights](src/components/RouteInsights.tsx) display the mapped segments and wind profiles.
