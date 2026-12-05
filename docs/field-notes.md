# WindShelter field notes

Both routes start at the Jay Street entrance to 370 Jay and end at the Jay St–MetroTech stair on the northeast corner of Bridge and Willoughby. The start pin is on the mapped sidewalk near the door. The stair is listed by MTA as entry allowed. Confirm the exact start and any sidewalk access before timing.

- **Route A** follows Jay Street south and Willoughby Street east to Bridge Street. The mapped walk is about 293 m.
- **Route B** crosses Jay by Myrtle Promenade, goes through MetroTech Commons, and turns south on Bridge Street. The mapped walk is about 401 m.

Coordinates are in `[latitude, longitude]` order. The five boundaries below subdivide the mapped pedestrian routes for the demo. The listed lengths describe those mapped intervals. The 46 m shown for B2 is a geometric length paired with a simulated speed.

| Segment | Start | End | Mapped length |
| --- | --- | --- | ---: |
| A1 | 40.693153, −73.987383 | 40.692289, −73.986949 | 133 m |
| A2 | 40.692289, −73.986949 | 40.692315, −73.985172 | 160 m |
| B1 | 40.693153, −73.987383 | 40.693674, −73.986093 | 168 m |
| B2 | 40.693674, −73.986093 | 40.693665, −73.985548 | 46 m |
| B3 | 40.693665, −73.985548 | 40.692315, −73.985172 | 187 m |

## Record actual measurements

1. Confirm the endpoints of each section on the sidewalk. Use the same walker and include time waiting at crossings. Measure wind separately from the timed walk.
2. Record the sampling time, method, and positions. Estimate a representative segment mean from stationary readings at several locations within the section. Record a single corner reading as a point observation.
3. Fill `walkSeconds` and `meanWindMps` in the field scenario only for measured sections. Use `null` for a missing segment value and `samples: []` for a missing point observation. Zero is an actual measurement.

| Segment | Walk (s) | Segment mean (m/s) | Sampling time (EST) | Positions and method |
| --- | --- | --- | --- | --- |
| A1 | | | | |
| A2 | | | | |
| B1 | | | | |
| B2 | | | | |
| B3 | | | | |

The current field fixtures contain the public route geometry and a regional weather snapshot. They have no onsite walk times or winds yet. NWS station KJRB reported **2.57 m/s from 320°** at **1:40 PM EST on December 5, 2026**. That reading belongs in the background conditions only. [NWS observation](https://api.weather.gov/stations/KJRB/observations/2026-12-05T18%3A40%3A00%2B00%3A00)

## Data integration

- The existing application reads the point-format `src/data/demo.json` and `src/data/field.json`. Its demo point readings and walk times are simulated.
- The segment application reads `demoScenario` and `fieldScenario` from `src/segments/scenarios.ts`, using the shared type in `src/segments/types.ts`. Both names are also exported by `src/data/scenarios.ts`.
- In the segment demo, A is **220 s at 4.00 m/s**. B is **262 s at 704/262 m/s**. B2 is the only segment at or above the demo threshold of **7 m/s** and is **8 m/s for 30 s**. A 41-second budget permits A only. A 42-second budget also permits B.

[NYU's Jay Street entrance directions](https://engineering.nyu.edu/research/centers/cusp/get-touch-cusp) · [MTA Subway Entrances and Exits](https://data.ny.gov/Transportation/MTA-Subway-Entrances-and-Exits-2024/i9wp-a4ja/about_data) · [OpenStreetMap pedestrian geometry attribution](https://www.openstreetmap.org/copyright)
