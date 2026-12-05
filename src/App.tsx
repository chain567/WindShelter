import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { summarizeRoute } from './segments/rankRoutes';
import { pathLengthMeters } from './segments/pathLength';
import { demoScenario, fieldScenario } from './segments/scenarios';
import type { Scenario } from './segments/types';

const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function measurement(value: number | null, unit: string) {
  return value === null ? 'Pending' : `${formatNumber.format(value)} ${unit}`;
}

function distance(meters: number) {
  return meters < 1_000
    ? measurement(Math.round(meters), 'm')
    : measurement(Math.round(meters / 10) / 100, 'km');
}

function walkingTime(seconds: number | null) {
  if (seconds === null) return 'Pending';
  const rounded = Math.round(seconds);
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  if (!minutes) return `${remainder} sec`;
  return remainder ? `${minutes} min ${remainder} sec` : `${minutes} min`;
}

export default function App() {
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [routeId, setRouteId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const routes = scenario.routes.map((route) => ({ route, summary: summarizeRoute(route) }))
    .sort((a, b) => (a.summary.totalSeconds ?? Infinity) - (b.summary.totalSeconds ?? Infinity));
  const fastestSeconds = routes[0]?.summary.totalSeconds;
  const knownAverages = routes.flatMap(({ summary }) =>
    summary.averageWindMps === null ? [] : [summary.averageWindMps]);
  const lowestAverage = knownAverages.length === routes.length
    && new Set(knownAverages).size > 1 ? Math.min(...knownAverages) : null;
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
          <p className="project-description">
            <strong>Clark Hall → NYU Tandon</strong>
            <span>Compare two walks from 55 Clark Street to 6 MetroTech Center.</span>
          </p>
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
                : `${measurement(selected.summary.averageWindMps, 'm/s')} average · ${walkingTime(selected.summary.totalSeconds)}`}</span>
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
              const routeLength = route.segments.reduce((total, { path }) => total + pathLengthMeters(path), 0);
              const peak = summary.peakWindSegment;
              const hasLowestAverage = lowestAverage !== null && summary.averageWindMps === lowestAverage;
              return (
                <section key={route.id} className="route-card" data-route={route.id} data-selected={isSelected} aria-label={route.label}>
                  <h3>
                    <button type="button" className="choose-route" aria-pressed={isSelected}
                      onClick={() => { setRouteId(route.id); setSelectedSegmentId(null); }}>
                      <span className="route-id" aria-hidden="true">{route.id}</span>{route.label}
                    </button>
                  </h3>
                  {additionalTime !== null && <p className="route-difference">{additionalTime === 0
                    ? 'Shorter walk' : `+${walkingTime(additionalTime)} · ${hasLowestAverage ? 'Lower average wind' : 'vs. shorter walk'}`}</p>}
                  <dl className="route-totals">
                    <div><dt>Distance</dt><dd>{distance(routeLength)}</dd></div>
                    <div><dt>Walk</dt><dd>{walkingTime(summary.totalSeconds)}</dd></div>
                    <div><dt>Average wind</dt><dd>{measurement(summary.averageWindMps, 'm/s')}</dd></div>
                  </dl>
                  <p className="route-peak" data-alert={peak !== null && windyIds.includes(peak.id)}>
                    <strong>Strongest segment</strong>
                    <span>{peak === null ? 'Pending'
                      : `${measurement(peak.meanWindMps, 'm/s')} over ${distance(pathLengthMeters(peak.path))}`}</span>
                  </p>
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
                            {windyIds.includes(segment.id) && <small>Wind alert</small>}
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
        </section>
      </div>

      <footer className="project-footer">
        <p>{source === 'demo'
          ? 'Wind speeds are simulated. Walk times are estimates from mapped distance.'
          : 'Mapped routes are available. Street measurements have yet to be entered.'}</p>
        <a href="https://github.com/chain567/WindShelter/blob/demo/campus-interface/docs/clark-commute.md">Route and data sources</a>
      </footer>
    </main>
  );
}
