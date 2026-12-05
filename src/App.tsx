import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { summarizeRoute, WIND_ALERT_MPS } from './segments/rankRoutes';
import { demoScenario, fieldScenario } from './segments/scenarios';
import type { Scenario } from './segments/types';

const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function measurement(value: number | null, unit: string) {
  return value === null ? 'Pending' : `${formatNumber.format(value)} ${unit}`;
}

function walkingTime(seconds: number | null) {
  if (seconds === null) return 'Pending';
  const rounded = Math.round(seconds);
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return minutes ? `${minutes} min ${remainder} sec` : `${remainder} sec`;
}

function windLevel(speed: number | null) {
  if (speed === null) return 'Pending';
  if (speed === 0) return 'No wind';
  return speed < WIND_ALERT_MPS ? 'Light wind' : 'Strong wind';
}

export default function App() {
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [routeId, setRouteId] = useState(demoScenario.routes[0]?.id ?? '');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const route = scenario.routes.find((candidate) => candidate.id === routeId) ?? scenario.routes[0];
  const summary = route ? summarizeRoute(route) : null;
  const windyIds = summary?.windySegmentIds ?? [];

  function selectSegment(segmentId: string) {
    const owner = scenario.routes.find(({ segments }) => segments.some(({ id }) => id === segmentId));
    if (owner) setRouteId(owner.id);
    setSelectedSegmentId(segmentId);
  }

  return (
    <main className="wind-shelter">
      <header className="project-header">
        <div>
          <h1>WindShelter</h1>
          <p>370 Jay Street to Jay St–MetroTech</p>
        </div>
        <div className="scenario-switch" role="group" aria-label="Data source">
          {(['demo', 'field'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={source === option}
              onClick={() => {
                if (source !== option) {
                  setSource(option);
                  setSelectedSegmentId(null);
                }
              }}
            >
              {option === 'demo' ? 'Simulated demo' : 'Field survey'}
            </button>
          ))}
        </div>
      </header>
      <div className="route-workspace">
        <div className="route-controls">
          <label className="route-picker">
            Choose a route
            <select
              value={route?.id ?? ''}
              disabled={!route}
              onChange={(event) => {
                setRouteId(event.currentTarget.value);
                setSelectedSegmentId(null);
              }}
            >
              {!route && <option value="">No routes available</option>}
              {scenario.routes.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {route && summary && (
            <section className="route-card" data-selected="true" aria-label={route.label}>
              <h2>{route.label}</h2>
              <dl className="route-totals" aria-live="polite">
                <div>
                  <dt>Estimated walk</dt>
                  <dd>{walkingTime(summary.totalSeconds)}</dd>
                </div>
                <div>
                  <dt>Average wind</dt>
                  <dd>
                    {windLevel(summary.averageWindMps)}
                    {summary.averageWindMps !== null && ` · ${measurement(summary.averageWindMps, 'm/s')}`}
                  </dd>
                </div>
              </dl>
              <ul className="segment-list">
                {route.segments.map((segment) => (
                  <li key={segment.id}>
                    <button
                      type="button"
                      aria-pressed={selectedSegmentId === segment.id}
                      disabled={segment.path.length < 2}
                      onClick={() => selectSegment(segment.id)}
                    >
                      <span>
                        <strong>{segment.label}</strong>
                        {windyIds.includes(segment.id) && <small>Windy segment</small>}
                      </span>
                      <span>{measurement(segment.meanWindMps, 'm/s')} · {walkingTime(segment.walkSeconds)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <RouteMap
          scenario={scenario}
          selectedRouteId={route?.id ?? null}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={selectSegment}
        />
      </div>
    </main>
  );
}
