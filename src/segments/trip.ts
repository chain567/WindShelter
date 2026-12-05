import { demoScenario, fieldScenario } from './scenarios';
import type { Scenario } from './types';

export const places = {
  clark: {
    name: 'Clark Hall',
    address: '55 Clark Street',
    mapLabel: 'Clark Hall',
    aliases: ['EHS Clark Hall', '55 Clark St'],
  },
  tandon: {
    name: 'NYU Tandon',
    address: '6 MetroTech Center',
    mapLabel: '6 MetroTech',
    aliases: ['6 MetroTech', 'Tandon', 'NYU Tandon School of Engineering'],
  },
} as const;

export type PlaceId = keyof typeof places;
export type TripDirection = 'to-tandon' | 'to-clark';

export function endpointsFor(direction: TripDirection): [PlaceId, PlaceId] {
  return direction === 'to-tandon' ? ['clark', 'tandon'] : ['tandon', 'clark'];
}

export function findPlace(value: string): PlaceId | undefined {
  const normalize = (name: string) => name.trim().toLowerCase().replace(/[.]/g, '').replace(/\s+/g, ' ');
  return (Object.keys(places) as PlaceId[]).find((id) => {
    const { name, address, aliases } = places[id];
    return [name, address, ...aliases].some((candidate) => normalize(candidate) === normalize(value));
  });
}

function reverseScenario(scenario: Scenario): Scenario {
  return {
    ...scenario,
    routes: scenario.routes.map((route) => ({
      ...route,
      segments: [...route.segments].reverse().map((segment) => ({
        ...segment,
        path: [...segment.path].reverse(),
        walkSeconds: scenario.source === 'field' ? null : segment.walkSeconds,
      })),
    })),
  };
}

export const trips: Record<TripDirection, Record<Scenario['source'], Scenario>> = {
  'to-tandon': { demo: demoScenario, field: fieldScenario },
  'to-clark': { demo: reverseScenario(demoScenario), field: reverseScenario(fieldScenario) },
};
