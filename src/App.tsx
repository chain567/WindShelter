import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { rankRoutes } from './segments/rankRoutes';
import { demoScenario, fieldScenario } from './segments/scenarios';
import type { Scenario } from './segments/types';

const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function measurement(value: number | null, unit: string) {
  return value === null ? 'Pending' : `${formatNumber.format(value)} ${unit}`;
}

export default function App() {
  const [budget, setBudget] = useState(30);
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const { recommendedId, fastestId, summaries } = rankRoutes(scenario, budget);
  const recommended = summaries.find((route) => route.routeId === recommendedId);
  const fastest = summaries.find((route) => route.routeId === fastestId);
  const extraSeconds = (recommended?.totalSeconds ?? 0) - (fastest?.totalSeconds ?? 0);
  const recommendedRoute = scenario.routes.find((route) => route.id === recommendedId);
  const windyIds = recommended?.windySegmentIds ?? [];
  const bestWithinLimit = rankRoutes(scenario, 120).recommendedId;
  const quieterRoute = bestWithinLimit !== fastestId
    ? summaries.find((route) => route.routeId === bestWithinLimit)
    : undefined;
  const quieterBudget = quieterRoute?.totalSeconds != null && fastest?.totalSeconds != null
    ? Math.ceil(quieterRoute.totalSeconds - fastest.totalSeconds) : null;

  function setDetour(nextBudget: number) {
    if (rankRoutes(scenario, nextBudget).recommendedId !== recommendedId) setSelectedSegmentId(null);
    setBudget(nextBudget);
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
          <div className="budget-control">
            <label htmlFor="route-budget">How much longer can you walk?</label>
            <output htmlFor="route-budget">{budget} <small>sec</small></output>
            <input
              id="route-budget"
              type="range"
              min={0}
              max={120}
              step={1}
              value={budget}
              aria-valuetext={`${budget} seconds`}
              onChange={(event) => setDetour(event.currentTarget.valueAsNumber)}
            />
            <div className="budget-scale" aria-hidden="true"><span>No detour</span><span>2 min extra</span></div>
            {quieterBudget !== null && (
              <button className="try-detour" type="button" onClick={() => setDetour(budget < quieterBudget ? quieterBudget : 0)}>
                {budget < quieterBudget ? `Try the lower-wind route · +${quieterBudget} sec` : 'Show the fastest walk'}
              </button>
            )}
          </div>

          <p className="route-decision" data-pending={!recommended} role="status">
            {recommendedRoute && recommended
              ? <><small>Recommended walk</small>
                <strong>{recommendedRoute.label}</strong>
                <span>{measurement(recommended.averageWindMps, 'm/s')} estimated average · {extraSeconds === 0 ? 'fastest route' : `+${extraSeconds} sec to walk`}</span></>
              : <><strong>Field measurements pending</strong>
                <span>Both routes need walking times and wind readings.</span></>}
          </p>
        </div>
        <RouteMap
          key={source}
          scenario={scenario}
          recommendedRouteId={recommendedId}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={setSelectedSegmentId}
        />
        <section className="route-comparison" aria-labelledby="compare-heading">
          <h2 id="compare-heading">Compare routes</h2>
          <div className="route-cards">
            {scenario.routes.map((route) => {
              const summary = summaries.find((candidate) => candidate.routeId === route.id);
              return (
                <section key={route.id} className="route-card" data-route={route.id} data-recommended={route.id === recommendedId} aria-label={route.label}>
                  <h3><span className="route-id">{route.id}</span>{route.label}</h3>
                  <dl className="route-totals">
                    <div><dt>Walk</dt><dd>{measurement(summary?.totalSeconds ?? null, 'sec')}</dd></div>
                    <div><dt>Average wind</dt><dd>{measurement(summary?.averageWindMps ?? null, 'm/s')}</dd></div>
                  </dl>
                  <ul className="segment-list">
                    {route.segments.map((segment) => (
                      <li key={segment.id}>
                        <button
                          type="button"
                          aria-pressed={selectedSegmentId === segment.id}
                          disabled={segment.path.length < 2}
                          onClick={() => setSelectedSegmentId(selectedSegmentId === segment.id ? null : segment.id)}
                        >
                          <span>
                            <strong><span className="segment-id">{segment.id}</span>{segment.label}</strong>
                            {windyIds.includes(segment.id) && <small>Wind alert</small>}
                          </span>
                          <span>{measurement(segment.meanWindMps, 'm/s')} · {measurement(segment.walkSeconds, 'sec')}</span>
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
          ? 'Demo wind speeds and walking times are simulated. The routes follow mapped pedestrian paths.'
          : 'Mapped routes are available. Street measurements have yet to be entered.'}</p>
        <a href="https://github.com/chain567/WindShelter/blob/main/docs/field-notes.md">How we collect the data</a>
      </footer>
    </main>
  );
}
