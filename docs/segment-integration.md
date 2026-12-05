# WindShelter · segment-based route comparison

The live interface now uses direct route selection and displays each selected route’s wind level and estimated walking time. The budget-driven flow below documents the earlier prototype.

A walker chooses how many extra seconds they can spend walking from 370 Jay Street to the same subway entrance. Among routes inside that budget, WindShelter recommends the lowest estimated time-weighted average wind and points out windy stretches along the way.

## Run the ranking checks

From the repository root with Node 22.13 or later:

```sh
node --experimental-strip-types --test tests/segment-ranking.node.mts
```

The new implementation lives in `src/segments/`. The existing page currently uses the point-based scaffold. Use the segment Scenario type and the matching ranker together.

## Team integration

| Owner | Implementation and acceptance |
| --- | --- |
| 1 · Page | Import demoScenario and fieldScenario from src/segments/scenarios and rankRoutes from src/segments/rankRoutes. Use a 0–120 second slider with a 1-second step. Display totalSeconds, averageWindMps and the extra seconds vs. fastestId. Use recommendedId to highlight the route. Clear selectedSegmentId when the selection becomes stale. Label demo data visibly. |
| 2 · Map | Draw each segment.path as a Leaflet polyline using [latitude, longitude]. Highlight the recommended route, overlay its windySegmentIds in orange, and link selections to cards by segment ID. Show segment wind and walking seconds on click. Fit bounds when switching scenarios and preserve the camera when moving the slider. |
| 3 · Algorithm | src/segments/rankRoutes.ts provides rankRoutes(scenario, maxExtraSeconds) and WIND_ALERT_MPS. The ranker computes sum(seconds × wind) / sum(seconds), includes the exact detour boundary and breaks equal wind scores by faster time. A segment mean of at least 7 m/s triggers the prototype indicator. Missing measurements suppress the recommendation; zero wind is valid. |
| 4 · Field data | Confirm the starting door and subway entrance. Record continuous segments with unique IDs and adjoining paths. Record segment walking time (including waits consistently), representative mean wind, observation time and method in field notes. Use null for unknown values. Fill fieldScenario only with confirmed observations. One reading at a corner alone cannot establish the length of a windy stretch. |

## Demo acceptance

| Budget | Recommended route | Expected output |
| --- | --- | --- |
| 30 or 41 seconds | A | 220 seconds, 4.00 m/s, no windy segments |
| 42 or 60 seconds | B | 262 seconds, 704/262 ≈ 2.69 m/s, B2 at 8 m/s for 30 seconds |

Select B2 on the route card and map. Switch to Field: until both routes have complete timings and representative segment winds, show available facts and an insufficient-data message. The 7 m/s indicator is a demo parameter. The map geometry and demo values are illustrative.

## Pitch

Would you walk 42 seconds longer for a route with less wind on average? In this simulation, the longer route brings the estimated average down from 4.00 to 2.69 meters per second. It still has a 30-second windy stretch. Move the slider, then select that stretch to see exactly what the tradeoff looks like.
