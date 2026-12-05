import { describe, expect, it } from 'vitest';
import pointDemo from './demo.json';
import pointField from './field.json';
import { demoScenario, fieldScenario } from './scenarios';
import { pathLengthMeters } from '../segments/pathLength';
import { rankRoutes, summarizeRoute } from '../segments/rankRoutes';
import { endpointsFor, findPlace, trips } from '../segments/trip';

function assertBrooklynPosition([lat, lng]: number[]) {
  expect(lat).toBeGreaterThan(40.69);
  expect(lat).toBeLessThan(40.70);
  expect(lng).toBeGreaterThan(-74);
  expect(lng).toBeLessThan(-73.98);
}

describe('WindShelter data', () => {
  it('recognizes demo addresses and reverses the trip without changing its estimated totals', () => {
    expect(findPlace(' 55 Clark St. ')).toBe('clark');
    expect(findPlace('6 MetroTech Center')).toBe('tandon');
    expect(findPlace('Somewhere else')).toBeUndefined();
    expect(endpointsFor('to-clark')).toEqual(['tandon', 'clark']);

    for (const [index, route] of demoScenario.routes.entries()) {
      const reversed = trips['to-clark'].demo.routes[index];
      expect(reversed.segments.map(({ id }) => id)).toEqual(route.segments.map(({ id }) => id).reverse());
      expect(reversed.segments[0].path[0]).toEqual(route.segments.at(-1)?.path.at(-1));
      expect(reversed.segments.at(-1)?.path.at(-1)).toEqual(route.segments[0].path[0]);
      expect(summarizeRoute(reversed).totalSeconds).toBe(summarizeRoute(route).totalSeconds);
      expect(summarizeRoute(reversed).averageWindMps).toBeCloseTo(summarizeRoute(route).averageWindMps!);
      expect(summarizeRoute(trips['to-clark'].field.routes[index]).totalSeconds).toBeNull();
    }
  });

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

  it('models Tillary as the shorter route with a windier peak segment', () => {
    const [a, b] = demoScenario.routes;
    const [shorter, calmer] = [summarizeRoute(a), summarizeRoute(b)];
    const length = (segments: typeof a.segments) =>
      Math.round(segments.reduce((total, { path }) => total + pathLengthMeters(path), 0));
    expect([length(a.segments), length(b.segments)]).toEqual([845, 1012]);
    expect([shorter.totalSeconds, calmer.totalSeconds]).toEqual([626, 751]);
    expect(shorter.averageWindMps).toBeCloseTo(5.32);
    expect(calmer.averageWindMps).toBeCloseTo(3.37);
    expect(shorter.windySegmentIds).toEqual(['A2']);
    expect(calmer.windySegmentIds).toEqual([]);
    expect(shorter.peakWindSegment).toMatchObject({ id: 'A2', walkSeconds: 165, meanWindMps: 8.6 });
    expect(calmer.peakWindSegment).toMatchObject({ id: 'B3', meanWindMps: 4.2 });
    expect(Math.round(pathLengthMeters(shorter.peakWindSegment!.path))).toBe(223);
    expect([124, 125].map(budget => rankRoutes(demoScenario, budget).recommendedId)).toEqual(['A', 'B']);
    expect(rankRoutes(fieldScenario, 60)).toMatchObject({
      status: 'insufficient-data', recommendedId: null,
    });
    expect(fieldScenario.routes.map(route => summarizeRoute(route).peakWindSegment)).toEqual([null, null]);
  });
});
