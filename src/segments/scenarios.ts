import type { Scenario } from './types';
import { clarkRoutes } from './clarkRoutes';

export const demoScenario = {
  label: 'Simulated demo',
  source: 'demo',
  routes: clarkRoutes,
} satisfies Scenario;

export const fieldScenario = {
  label: 'Field survey — segment observations pending',
  source: 'field',
  routes: clarkRoutes.map(({ id, label, segments }) => ({
    id,
    label,
    segments: segments.map(({ id, label, path }) => ({
      id,
      label,
      path,
      walkSeconds: null,
      meanWindMps: null,
    })),
  })),
} satisfies Scenario;
