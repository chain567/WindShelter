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
  const [budget, setBudget] = useState(41);
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const { recommendedId, fastestId, summaries } = rankRoutes(scenario, budget);
  const recommended = summaries.find((route) => route.routeId === recommendedId);
  const fastest = summaries.find((route) => route.routeId === fastestId);
  const extraSeconds = (recommended?.totalSeconds ?? 0) - (fastest?.totalSeconds ?? 0);
  const recommendedRoute = scenario.routes.find((route) => route.id === recommendedId);
  const windyIds = recommended?.windySegmentIds ?? [];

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
          <div className="budget-control">
            <label htmlFor="route-budget">Extra walking time</label>
            <output htmlFor="route-budget">{budget} sec</output>
            <input
              id="route-budget"
              type="range"
              min={0}
              max={120}
              step={1}
              value={budget}
              aria-valuetext={`${budget} seconds`}
              onChange={(event) => {
                const nextBudget = event.currentTarget.valueAsNumber;
                if (rankRoutes(scenario, nextBudget).recommendedId !== recommendedId) {
                  setSelectedSegmentId(null);
                }
                setBudget(nextBudget);
              }}
            />
            <div className="budget-scale" aria-hidden="true"><span>0 sec</span><span>120 sec</span></div>
          </div>

          <p className="route-decision" role="status">
            {recommendedRoute && recommended
              ? <><strong>{recommendedRoute.label} recommended</strong>
                <span>{measurement(recommended.averageWindMps, 'm/s')} average wind · {extraSeconds === 0 ? 'fastest route' : `+${extraSeconds} sec vs. fastest`}</span></>
              : <><strong>Field measurements pending</strong>
                <span>Both routes need walking times and segment wind readings for a recommendation.</span></>}
          </p>

          <div className="route-cards">
            {scenario.routes.map((route) => {
              const summary = summaries.find((candidate) => candidate.routeId === route.id);
              return (
                <section key={route.id} className="route-card" data-recommended={route.id === recommendedId} aria-label={route.label}>
                  <h2>{route.label}</h2>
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
                            <strong>{segment.label}</strong>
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
        </div>
        <RouteMap
          scenario={scenario}
          recommendedRouteId={recommendedId}
          windySegmentIds={windyIds}
          selectedSegmentId={selectedSegmentId}
          onSelectSegment={setSelectedSegmentId}
        />
      </div>
    </main>
  );
}
