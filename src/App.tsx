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
  const [routeId, setRouteId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const routes = scenario.routes.map(route => ({ route, summary: summarizeRoute(route) }))
    .sort((a, b) => (a.summary.totalSeconds ?? Infinity) - (b.summary.totalSeconds ?? Infinity));
  const fastestSeconds = routes[0]?.summary.totalSeconds;
  const selectedId = routes.find(item => item.route.id === routeId)?.route.id ?? routes[0]?.route.id ?? null;
  const windyIds = routes.flatMap(item => item.summary.windySegmentIds);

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
          {routes.map(({ route, summary }) => (
            <section key={route.id} className="route-card" data-selected={route.id === selectedId} aria-label={route.label}>
              <h2><button type="button" className="choose-route" aria-pressed={route.id === selectedId}
                onClick={() => { setRouteId(route.id); setSelectedSegmentId(null); }}>
                {route.label}
              </button></h2>
              {summary.totalSeconds !== null && fastestSeconds != null && (
                <p className="route-difference">{summary.totalSeconds === fastestSeconds ? 'Usually fastest' :
                  `+${summary.totalSeconds - fastestSeconds} sec walking vs. fastest`}</p>
              )}
              <dl className="route-totals" aria-live="polite">
                <div>
                  <dt>Usual walking time</dt>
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
          ))}
          <p className="delay-note">Wind-related delay is unknown. Estimating extra walking time requires local wind direction and a walking-speed model.</p>
        </div>
        <RouteMap
          scenario={scenario}
          selectedRouteId={selectedId}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={selectSegment}
        />
      </div>
    </main>
  );
}
