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
  const [routeId, setRouteId] = useState(demoScenario.routes[0]?.id ?? '');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const selectedRoute = scenario.routes.find((route) => route.id === routeId) ?? scenario.routes[0];
  const summaries = scenario.routes.map(summarizeRoute);
  const selectedSummary = summaries.find(({ routeId: id }) => id === selectedRoute?.id);
  const windyIds = selectedSummary?.windySegmentIds ?? [];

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
          <label className="route-picker">
            Choose a route
            <select
              value={selectedRoute?.id ?? ''}
              disabled={!selectedRoute}
              onChange={(event) => {
                setRouteId(event.currentTarget.value);
                setSelectedSegmentId(null);
              }}
            >
              {!selectedRoute && <option value="">No routes available</option>}
              {scenario.routes.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {selectedRoute && selectedSummary && (
            <p className="route-decision" data-pending={selectedSummary.averageWindMps === null} role="status">
              <small>Selected route</small>
              <strong>{selectedRoute.label}</strong>
              <span>{selectedSummary.averageWindMps === null
                ? 'Field measurements pending'
                : `${windLevel(selectedSummary.averageWindMps)} · ${measurement(selectedSummary.averageWindMps, 'm/s')} average · ${walkingTime(selectedSummary.totalSeconds)}`}</span>
            </p>
          )}
        </div>

        <RouteMap
          key={source}
          scenario={scenario}
          selectedRouteId={selectedRoute?.id ?? null}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={selectSegment}
        />

        <section className="route-comparison" aria-labelledby="compare-heading">
          <h2 id="compare-heading">Compare routes</h2>
          <div className="route-cards">
            {scenario.routes.map((route) => {
              const summary = summaries.find((candidate) => candidate.routeId === route.id);
              const selected = route.id === selectedRoute?.id;
              return (
                <section key={route.id} className="route-card" data-route={route.id} data-selected={selected} aria-label={route.label}>
                  <h3><span className="route-id">{route.id}</span>{route.label}</h3>
                  <dl className="route-totals">
                    <div><dt>Walk</dt><dd>{walkingTime(summary?.totalSeconds ?? null)}</dd></div>
                    <div><dt>Average wind</dt><dd>{measurement(summary?.averageWindMps ?? null, 'm/s')}</dd></div>
                  </dl>
                  {selected && <ul className="segment-list">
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
                  </ul>}
                </section>
              );
            })}
          </div>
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
