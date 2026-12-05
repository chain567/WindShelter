import { describe, expect, it } from 'vitest';
import pointDemo from './demo.json';
import pointField from './field.json';
import { demoScenario, fieldScenario } from './scenarios';
import { rankRoutes } from '../segments/rankRoutes';

function assertBrooklynPosition([lat, lng]: number[]) {
  expect(lat).toBeGreaterThan(40.69);
  expect(lat).toBeLessThan(40.70);
  expect(lng).toBeGreaterThan(-73.99);
  expect(lng).toBeLessThan(-73.98);
}

describe('WindShelter data', () => {
  it.each([pointDemo, pointField])('connects the mapped point-based routes in $source', scenario => {
    const [first, second] = scenario.routes;
    expect(first.path[0]).toEqual(second.path[0]);
    expect(first.path.at(-1)).toEqual(second.path.at(-1));
    for (const route of scenario.routes) {
      for (const id of route.pointIds) {
        const point = scenario.points.find(candidate => candidate.id === id);
        expect(point).toBeDefined();
        expect(route.path).toContainEqual(point?.position);
        assertBrooklynPosition(point!.position);
      }
    }
  });

  it.each([demoScenario, fieldScenario])('uses contiguous, unambiguous segments in $source', scenario => {
    const [first, second] = scenario.routes.map(route => route.segments);
    expect(first[0].path[0]).toEqual(second[0].path[0]);
    expect(first.at(-1)?.path.at(-1)).toEqual(second.at(-1)?.path.at(-1));
    const ids = scenario.routes.flatMap(route => route.segments.map(segment => segment.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { segments } of scenario.routes) {
      segments.forEach((segment, index) => {
        expect(segment.path.length).toBeGreaterThanOrEqual(2);
        segment.path.forEach(assertBrooklynPosition);
        if (index > 0) expect(segments[index - 1].path.at(-1)).toEqual(segment.path[0]);
      });
    }
  });

  it('matches the 42-second demo and exposes only B2 as windy', () => {
    const [a, b] = demoScenario.routes;
    const time = (segments: typeof a.segments) =>
      segments.reduce((total, segment) => total + segment.walkSeconds, 0);
    const energy = (segments: typeof a.segments) =>
      segments.reduce((total, segment) => total + segment.walkSeconds * segment.meanWindMps, 0);
    expect([time(a.segments), time(b.segments)]).toEqual([220, 262]);
    expect(energy(a.segments) / time(a.segments)).toBe(4);
    expect(energy(b.segments) / time(b.segments)).toBe(704 / 262);
    const alerts = [...a.segments, ...b.segments].filter(segment => segment.meanWindMps >= 7);
    expect(alerts.map(({ id, walkSeconds, meanWindMps }) => ({ id, walkSeconds, meanWindMps })))
      .toEqual([{ id: 'B2', walkSeconds: 30, meanWindMps: 8 }]);
    expect([30, 41, 42, 60].map(budget => rankRoutes(demoScenario, budget).recommendedId))
      .toEqual(['A', 'A', 'B', 'B']);
    expect(rankRoutes(fieldScenario, 60)).toMatchObject({
      status: 'insufficient-data', recommendedId: null,
    });
  });
});
