import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { RouteInsights } from './components/RouteInsights';
import { useMobileViews } from './MobileViews';
import './MobileViews.css';
import { summarizeRoute } from './segments/rankRoutes';
import { pathLengthMeters } from './segments/pathLength';
import { demoScenario, fieldScenario } from './segments/scenarios';
import type { Scenario } from './segments/types';

const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const views = [
  { id: 'route-map', label: 'Map', desktopLabel: 'Route map' },
  { id: 'compare-routes', label: 'Routes', desktopLabel: 'Compare routes' },
  { id: 'route-insights', label: 'Insights', desktopLabel: 'Route Insights' },
] as const;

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

function routeDistance(meters: number) {
  return meters === 0 ? 'Pending'
    : meters < 1000 ? measurement(Math.round(meters), 'm') : measurement(meters / 1000, 'km');
}

export default function App() {
  const { mobile, view } = useMobileViews();
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [routeId, setRouteId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const scenario = source === 'demo' ? demoScenario : fieldScenario;
  const routes = scenario.routes.map((route) => ({
    route,
    summary: summarizeRoute(route),
    meters: route.segments.reduce((total, { path }) => total + pathLengthMeters(path), 0),
  }))
    .sort((a, b) => (a.summary.totalSeconds ?? Infinity) - (b.summary.totalSeconds ?? Infinity));
  const fastestSeconds = routes[0]?.summary.totalSeconds;
  const selected = routes.find(({ route }) => route.id === routeId) ?? routes[0];
  const selectedId = selected?.route.id ?? null;
  const windyIds = routes.flatMap(({ summary }) => summary.windySegmentIds);
  const maxWind = Math.max(1, ...routes.map(({ summary }) => summary.averageWindMps ?? 0));

  function selectRoute(id: string) {
    setRouteId(id);
    setSelectedSegmentId(null);
  }

  function toggleSegment(ownerId: string, segmentId: string) {
    setRouteId(ownerId);
    setSelectedSegmentId((previous) => previous === segmentId ? null : segmentId);
  }

  function locateSegment(ownerId: string, segmentId: string) {
    setRouteId(ownerId);
    setSelectedSegmentId(segmentId);
    if (mobile && view !== 'route-map') {
      window.location.hash = 'route-map';
    } else {
      document.getElementById('route-map')?.focus();
    }
  }

  return (
    <main className="wind-shelter" data-mobile-view={mobile ? view : undefined}>
      <header className="project-header">
        <div>
          <h1>WindShelter</h1>
          <p>Clark Hall <span aria-hidden="true">→</span><span className="sr-only"> to </span> NYU Tandon</p>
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
      <nav className="insights-nav" aria-label="WindShelter views">
        {views.map(({ id, label, desktopLabel }) => (
          <a
            href={`#${id}`}
            key={id}
            aria-current={mobile && id === view ? 'location' : undefined}
            onClick={(event) => {
              if (!mobile || id !== view || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              window.scrollTo(0, 0);
            }}
          >
            {mobile ? label : desktopLabel}
          </a>
        ))}
      </nav>

      {(!mobile || view !== 'route-insights') && (
        <div className="route-workspace">
          <div className="route-decision" role="status">
            {selected ? (
              <>
                <span className="route-decision__label">Selected walk</span>
                <strong>{selected.route.label}</strong>
                <span>
                  {selected.summary.totalSeconds === null ? 'Walk time pending' : walkingTime(selected.summary.totalSeconds)}
                  {' · '}{routeDistance(selected.meters)}{' · '}
                  {selected.summary.averageWindMps === null
                    ? 'Wind measurements pending'
                    : `${measurement(selected.summary.averageWindMps, 'm/s')} average`}
                </span>
              </>
            ) : <strong>No routes available</strong>}
          </div>
          {mobile && view === 'route-map' && routes.length > 1 && (
            <div className="mobile-walk-picker" role="group" aria-label="Select a walk">
              {routes.map(({ route }) => (
                <button type="button" key={route.id} data-route={route.id} aria-pressed={route.id === selectedId} onClick={() => selectRoute(route.id)}>
                  <span aria-hidden="true">{route.id}</span>{route.label}
                </button>
              ))}
            </div>
          )}
          {(!mobile || view === 'route-map') && (
            <RouteMap
              scenario={scenario}
              selectedRouteId={selectedId}
              windySegmentIds={windyIds}
              selectedSegmentId={selectedSegmentId}
              onSelectRoute={selectRoute}
              onInspectSegment={locateSegment}
            />
          )}
          {(!mobile || view === 'compare-routes') && (
            <div className="route-cards" id="compare-routes" tabIndex={-1}>
              {routes.map(({ route, summary, meters }) => {
                const isSelected = route.id === selectedId;
                const wind = summary.averageWindMps;
                const additionalTime = summary.totalSeconds !== null && fastestSeconds != null
                  ? summary.totalSeconds - fastestSeconds : null;
                return (
                  <section key={route.id} className="route-card" data-route={route.id} data-selected={isSelected} aria-label={route.label}>
                    <h2>
                      <button type="button" className="choose-route" aria-pressed={isSelected} onClick={() => selectRoute(route.id)}>
                        <span className="route-id" aria-hidden="true">{route.id}</span>
                        <span>{route.label}</span>
                        {isSelected && <span className="route-card__badge" aria-hidden="true">Selected</span>}
                      </button>
                    </h2>
                    {additionalTime !== null && (
                      <p className="route-difference">{additionalTime === 0 ? 'Fastest walk' : `+${measurement(additionalTime, 'sec')} vs. fastest walk`}</p>
                    )}
                    <dl className="route-totals">
                      <div><dt>Mapped distance</dt><dd>{routeDistance(meters)}</dd></div>
                      <div><dt>Walking time</dt><dd>{walkingTime(summary.totalSeconds)}</dd></div>
                      <div><dt>Average wind</dt><dd>{measurement(wind, 'm/s')}</dd></div>
                    </dl>
                    {summary.peakWindSegment && (
                      <p className="route-difference">
                        <strong>Peak mean · {summary.peakWindSegment.id}</strong>{' '}
                        {measurement(summary.peakWindSegment.meanWindMps, 'm/s')} over {routeDistance(pathLengthMeters(summary.peakWindSegment.path))}
                      </p>
                    )}
                    {wind !== null && (
                      <div className="wind-meter" aria-hidden="true">
                        <span style={{ width: `${wind / maxWind * 100}%` }} />
                      </div>
                    )}
                    <ul className="segment-list">
                      {route.segments.map((segment) => {
                        const windy = summary.windySegmentIds.includes(segment.id);
                        return (
                          <li key={segment.id}>
                            <button
                              type="button"
                              aria-pressed={selectedSegmentId === segment.id}
                              disabled={segment.path.length < 2}
                              data-wind-alert={windy}
                              onClick={() => mobile ? locateSegment(route.id, segment.id) : toggleSegment(route.id, segment.id)}
                            >
                              <span className="segment-list__id">{segment.id}</span>
                              <span className="segment-list__description">
                                <strong>{segment.label}</strong>
                                {windy && <small>Wind alert</small>}
                              </span>
                              <span className="segment-list__readings">
                                <span>{measurement(segment.meanWindMps, 'm/s')}</span>
                                <span>{walkingTime(segment.walkSeconds)}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
              <p className="delay-note">
                {source === 'demo'
                  ? 'Wind speeds are simulated. Walking times are estimated from mapped distance and exclude signal and wind delays.'
                  : 'Mapped distances are available. Field walking times and wind readings are pending.'}
              </p>
            </div>
          )}
        </div>
      )}
      {(!mobile || view === 'route-insights') && (
        <RouteInsights
          routes={routes}
          fieldRoutes={fieldScenario.routes}
          source={source}
          selectedSegmentId={selectedSegmentId}
          onLocateSegment={locateSegment}
        />
      )}
    </main>
  );
}
