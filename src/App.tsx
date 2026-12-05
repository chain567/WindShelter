import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { RouteInsights } from './components/RouteInsights';
import { TripPlanner } from './components/TripPlanner';
import { useViews, views } from './MobileViews';
import './MobileViews.css';
import { summarizeRoute } from './segments/rankRoutes';
import { pathLengthMeters } from './segments/pathLength';
import { endpointsFor, places, trips } from './segments/trip';
import type { TripDirection } from './segments/trip';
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

function routeDistance(meters: number) {
  return meters === 0 ? 'Pending'
    : meters < 1000 ? measurement(Math.round(meters), 'm') : measurement(meters / 1000, 'km');
}

export default function App() {
  const { mobile, view, previous, next, swipe } = useViews();
  const [direction, setDirection] = useState<TripDirection>('to-tandon');
  const [source, setSource] = useState<Scenario['source']>('demo');
  const [routeId, setRouteId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [origin, destination] = endpointsFor(direction);
  const scenario = trips[direction][source];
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

  function locateSegment(ownerId: string, segmentId: string) {
    setRouteId(ownerId);
    setSelectedSegmentId(segmentId);
    if (view !== 'route-map') {
      window.location.hash = 'route-map';
    } else {
      document.getElementById('route-map')?.focus();
    }
  }

  function planTrip(nextDirection: TripDirection) {
    setDirection(nextDirection);
    setRouteId(null);
    setSelectedSegmentId(null);
    window.location.hash = 'route-map';
  }

  return (
    <main className="wind-shelter" data-current-view={view} data-mobile-view={mobile ? view : undefined} {...swipe}>
      <header className="project-header">
        <div>
          <h1>Wind &amp; Seek</h1>
          <p>{places[origin].name} <span aria-hidden="true">→</span><span className="sr-only"> to </span> {places[destination].name}</p>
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
      <nav className="insights-nav" aria-label="Wind &amp; Seek views">
        {views.map(({ id, label }) => (
          <a
            href={`#${id}`}
            key={id}
            aria-current={id === view ? 'page' : undefined}
            onClick={(event) => {
              if (id !== view || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              window.scrollTo(0, 0);
            }}
          >
            {label}
          </a>
        ))}
      </nav>

      {view === 'plan-walk' && <TripPlanner direction={direction} onPlan={planTrip} />}
      {(view === 'route-map' || view === 'compare-routes') && (
        <div className="route-workspace">
          <div className={view === 'route-map' ? 'route-decision' : 'sr-only'} role="status">
            {view === 'route-map' && selected ? (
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
            ) : selected ? `Selected walk: ${selected.route.label}` : 'No routes available'}
          </div>
          {view === 'route-map' && routes.length > 1 && (
            <div className="mobile-walk-picker" role="group" aria-label="Select a walk">
              {routes.map(({ route }) => (
                <button type="button" key={route.id} data-route={route.id} aria-pressed={route.id === selectedId} onClick={() => selectRoute(route.id)}>
                  <span aria-hidden="true">{route.id}</span>{route.label}
                </button>
              ))}
            </div>
          )}
          {view === 'route-map' && (
            <RouteMap
              scenario={scenario}
              selectedRouteId={selectedId}
              windySegmentIds={windyIds}
              selectedSegmentId={selectedSegmentId}
              originLabel={places[origin].mapLabel}
              destinationLabel={places[destination].mapLabel}
              onSelectRoute={selectRoute}
              onInspectSegment={locateSegment}
            />
          )}
          {view === 'compare-routes' && (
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
                              onClick={() => locateSegment(route.id, segment.id)}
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
      {view === 'route-insights' && (
        <RouteInsights
          routes={routes}
          fieldRoutes={trips[direction].field.routes}
          source={source}
          selectedRouteId={selectedId}
          selectedSegmentId={selectedSegmentId}
          onLocateSegment={locateSegment}
        />
      )}
      <nav className="view-pager" aria-label="Adjacent pages">
        <span>{previous && <a href={`#${previous.id}`}><span aria-hidden="true">← </span>{previous.label}</a>}</span>
        <span>{next && <a href={`#${next.id}`}>{next.label}<span aria-hidden="true"> →</span></a>}</span>
      </nav>
    </main>
  );
}
