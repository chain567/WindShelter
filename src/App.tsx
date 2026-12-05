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
  if (speed === null) return 'Wind measurements pending';
  if (speed === 0) return 'No wind';
  return speed < WIND_ALERT_MPS ? 'Light wind' : 'Strong wind';
}

export default function App() {
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [routeId, setRouteId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const routes = scenario.routes.map((route) => ({ route, summary: summarizeRoute(route) }))
    .sort((a, b) => (a.summary.totalSeconds ?? Infinity) - (b.summary.totalSeconds ?? Infinity));
  const fastestSeconds = routes[0]?.summary.totalSeconds;
  const selected = routes.find(({ route }) => route.id === routeId) ?? routes[0];
  const selectedId = selected?.route.id ?? null;
  const windyIds = routes.flatMap(({ summary }) => summary.windySegmentIds);

  function selectSegment(segmentId: string) {
    const owner = scenario.routes.find(({ segments }) => segments.some(({ id }) => id === segmentId));
    if (owner) setRouteId(owner.id);
    setSelectedSegmentId(segmentId);
  }

  return (
    <main className="wind-shelter">
      <header className="project-header">
        <div>
          <p className="project-context">NYU Tandon · Sustainability Hackday</p>
          <h1>WindShelter</h1>
          <p className="project-description">Compare the wind and walking time on two routes from 370 Jay Street to the subway.</p>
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
          {selected && (
            <p className="route-decision" data-pending={selected.summary.averageWindMps === null} role="status">
              <small>Selected route</small>
              <strong>{selected.route.label}</strong>
              <span>{selected.summary.averageWindMps === null
                ? 'Field measurements pending'
                : `${windLevel(selected.summary.averageWindMps)} · ${measurement(selected.summary.averageWindMps, 'm/s')} average · ${walkingTime(selected.summary.totalSeconds)}`}</span>
            </p>
          )}
        </div>

        <RouteMap
          key={source}
          scenario={scenario}
          selectedRouteId={selectedId}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={selectSegment}
        />

        <section className="route-comparison" aria-labelledby="compare-heading">
          <h2 id="compare-heading">Compare routes</h2>
          <div className="route-cards">
            {routes.map(({ route, summary }) => {
              const isSelected = route.id === selectedId;
              const additionalTime = summary.totalSeconds !== null && fastestSeconds != null
                ? summary.totalSeconds - fastestSeconds : null;
              return (
                <section key={route.id} className="route-card" data-route={route.id} data-selected={isSelected} aria-label={route.label}>
                  <h3>
                    <button type="button" className="choose-route" aria-pressed={isSelected}
                      onClick={() => { setRouteId(route.id); setSelectedSegmentId(null); }}>
                      <span className="route-id" aria-hidden="true">{route.id}</span>{route.label}
                    </button>
                  </h3>
                  {additionalTime !== null && <p className="route-difference">{additionalTime === 0
                    ? 'Shortest walk' : `+${additionalTime} sec vs. shortest walk`}</p>}
                  <dl className="route-totals">
                    <div><dt>Walk</dt><dd>{walkingTime(summary.totalSeconds)}</dd></div>
                    <div><dt>Average wind</dt><dd>{measurement(summary.averageWindMps, 'm/s')}</dd></div>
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
                            <strong><span className="segment-id">{segment.id}</span>{segment.label}</strong>
                            {windyIds.includes(segment.id) && <small>Windy segment</small>}
                          </span>
                          <span>{measurement(segment.meanWindMps, 'm/s')} · {walkingTime(segment.walkSeconds)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <p className="delay-note">Wind-related walking delays have yet to be measured.</p>
        </section>
      </div>

      <footer className="project-footer">
        <p>{source === 'demo'
          ? 'Demo wind speeds and walking times are simulated. The routes follow mapped pedestrian paths.'
          : 'Mapped routes are available. Street measurements have yet to be entered.'}</p>
        <a href="https://github.com/chain567/WindShelter/blob/main/docs/field-notes.md">How we collect the data</a>
      </footer>
    </main>
  );
}
