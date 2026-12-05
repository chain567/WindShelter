import type { CSSProperties } from 'react';
import { WIND_ALERT_MPS } from '../segments/rankRoutes';
import type { Route, RouteSummary, Segment } from '../segments/types';
import './RouteInsights.css';

type RouteComparison = { route: Route; summary: RouteSummary };
type RouteInsightsProps = {
  routes: RouteComparison[];
  fieldRoutes: Route[];
  source: 'demo' | 'field';
  selectedRouteId: string | null;
  selectedSegmentId: string | null;
  onLocateSegment: (routeId: string, segmentId: string) => void;
};

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const timeKnown = (value: number | null): value is number => value !== null && Number.isFinite(value) && value > 0;
const windKnown = (value: number | null): value is number => value !== null && Number.isFinite(value) && value >= 0;

function timeline(route: Route) {
  const intervals: { segment: Segment; start: number; end: number }[] = [];
  let start = 0;
  for (const segment of route.segments) {
    if (!timeKnown(segment.walkSeconds)) break;
    const end = start + segment.walkSeconds;
    intervals.push({ segment, start, end });
    start = end;
  }
  return intervals;
}

export function RouteInsights({ routes, fieldRoutes, source, selectedRouteId, selectedSegmentId, onLocateSegment }: RouteInsightsProps) {
  const comparable = routes.flatMap(({ route, summary: { totalSeconds, averageWindMps } }) =>
    totalSeconds !== null && averageWindMps !== null ? [{ route, totalSeconds, averageWindMps }] : [],
  );
  const fastest = comparable[0];
  const calmest = [...comparable].sort((a, b) => a.averageWindMps - b.averageWindMps)[0];
  const canCompare = routes.length > 1 && comparable.length === routes.length;
  const profiles = routes.map(({ route, summary }) => ({
    route,
    intervals: timeline(route),
    windyIds: new Set(summary.windySegmentIds),
  }));
  const maxSeconds = Math.max(60, ...profiles.map(({ intervals }) => intervals.at(-1)?.end ?? 0));
  const tickSeconds = Math.ceil(maxSeconds / 300) * 60;
  const timeTicks = Array.from({ length: 6 }, (_, index) => index * tickSeconds);
  const timeLimit = timeTicks[5];
  const maxWind = Math.max(WIND_ALERT_MPS, ...profiles.flatMap(({ intervals }) =>
    intervals.map(({ segment }) => windKnown(segment.meanWindMps) ? segment.meanWindMps : 0),
  ));
  const windLimit = Math.ceil(maxWind / 4) * 4;
  const windTicks = Array.from({ length: 5 }, (_, index) => index * windLimit / 4);

  return (
    <section className="route-insights" id="route-insights" tabIndex={-1} aria-labelledby="insights-title">
      <header className="insights-header">
        <div>
          <h2 id="insights-title">Route Insights</h2>
          <p>{source === 'demo' ? 'Distance-based walking estimates and simulated wind speeds' : 'Field survey observations'}</p>
        </div>
        <a href="#route-map">Back to map ↑</a>
      </header>

      <section className="insights-panel" aria-labelledby="insights-comparison">
        <h3 id="insights-comparison">Time and wind trade-off</h3>
        {canCompare && fastest && calmest && fastest.route.id !== calmest.route.id && (
          <p className="insights-summary">
            <strong>{calmest.route.label}</strong> takes{' '}
            <strong>{format.format(calmest.totalSeconds - fastest.totalSeconds)} sec longer</strong> than {fastest.route.label}.
            Its average wind is <strong>{format.format(calmest.averageWindMps)} m/s</strong> versus{' '}
            <strong>{format.format(fastest.averageWindMps)} m/s</strong>.
          </p>
        )}
        {!canCompare && <p className="insights-summary">Both routes need complete times and wind readings for a comparison.</p>}
        <div className="insights-comparisons">
          {routes.map(({ route, summary }) => {
            const alerts = route.segments.filter(({ id }) => summary.windySegmentIds.includes(id));
            return (
              <article className="insights-comparison" key={route.id} data-selected={route.id === selectedRouteId}>
                <h4>{route.id} · {route.label}</h4>
                <dl>
                  <div><dt>Walking time</dt><dd>{summary.totalSeconds === null ? 'Pending' : `${format.format(summary.totalSeconds)} sec`}</dd></div>
                  <div><dt>Time-weighted wind</dt><dd>{summary.averageWindMps === null ? 'Pending' : `${format.format(summary.averageWindMps)} m/s`}</dd></div>
                </dl>
                {alerts.map((segment) => windKnown(segment.meanWindMps) && (
                  <p key={segment.id} className="insights-alert">
                    <strong>{segment.id} · Wind alert</strong> {format.format(segment.meanWindMps)} m/s
                    {timeKnown(segment.walkSeconds) && ` for ${format.format(segment.walkSeconds)} sec`}
                  </p>
                ))}
              </article>
            );
          })}
        </div>
      </section>

      <section className="insights-panel" aria-labelledby="insights-profile">
        <h3 id="insights-profile">Wind along each walk</h3>
        <p className="insights-summary">Each step shows a segment’s average wind. Select a segment to locate it on the map.</p>
        {profiles.length === 0 && <p>No routes available.</p>}
        <div className="insights-profiles">
          {profiles.map(({ route, intervals, windyIds }) => (
            <article key={route.id} className="wind-profile" data-selected={route.id === selectedRouteId}>
              <h4>{route.id} · {route.label}</h4>
              {intervals.length === 0 ? (
                <p className="profile-empty">Walking times are pending. The wind profile will appear once segment timings are recorded.</p>
              ) : (
                <>
                  <div className="profile-chart">
                    <span className="profile-unit" aria-hidden="true">m/s</span>
                    <div className="profile-plot" role="group" aria-label={`Average wind by walking time for ${route.label}`}>
                      {windTicks.map((tick) => (
                        <div key={tick} className="profile-gridline" style={{ bottom: `${tick / windLimit * 100}%` }} aria-hidden="true">
                          <span>{tick}</span>
                        </div>
                      ))}
                      <div className="profile-alert-line" style={{ bottom: `${WIND_ALERT_MPS / windLimit * 100}%` }} aria-hidden="true" />
                      {intervals.map(({ segment, start, end }, index) => {
                        const wind = windKnown(segment.meanWindMps) ? segment.meanWindMps : null;
                        const previous = intervals[index - 1]?.segment.meanWindMps ?? null;
                        const windValue = wind === null ? 'wind pending' : `${format.format(wind)} meters per second`;
                        const canLocate = segment.path.length >= 2;
                        const label = `${segment.id}, ${segment.label}, ${windValue}, ${format.format(start)} to ${format.format(end)} seconds${windyIds.has(segment.id) ? ', wind alert' : ''}${canLocate ? ', locate on map' : ', map path pending'}`;
                        return (
                          <button
                            key={segment.id}
                            type="button"
                            className="profile-step"
                            data-windy={windyIds.has(segment.id)}
                            data-missing={wind === null}
                            disabled={!canLocate}
                            tabIndex={-1}
                            aria-pressed={selectedSegmentId === segment.id}
                            aria-label={label}
                            title={label}
                            style={{
                              left: `${start / timeLimit * 100}%`,
                              width: `${(end - start) / timeLimit * 100}%`,
                              '--wind-height': `${(wind ?? 0) / windLimit * 100}%`,
                            } as CSSProperties}
                            onClick={() => onLocateSegment(route.id, segment.id)}
                          >
                            {wind !== null && windKnown(previous) && previous !== wind && <span className="profile-connector" aria-hidden="true" style={{
                              bottom: `${Math.min(wind, previous) / windLimit * 100}%`,
                              height: `${Math.abs(wind - previous) / windLimit * 100}%`,
                            }} />}
                            {wind !== null && <span className="profile-line" aria-hidden="true" />}
                            <span className="profile-step-label" aria-hidden="true">{segment.id}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="profile-time" aria-hidden="true">
                      {timeTicks.map((tick) => <span key={tick} style={{ left: `${tick / timeLimit * 100}%` }}>{tick}</span>)}
                    </div>
                    <span className="profile-axis-title">Elapsed walk (seconds)</span>
                  </div>
                  <ul className="profile-segments" aria-label={`Segment readings for ${route.label}`}>
                    {intervals.map(({ segment }) => (
                      <li key={segment.id}>
                        <button
                          type="button"
                          disabled={segment.path.length < 2}
                          aria-pressed={selectedSegmentId === segment.id}
                          onClick={() => onLocateSegment(route.id, segment.id)}
                        >
                          <strong>{segment.id}</strong> {windKnown(segment.meanWindMps) ? `${format.format(segment.meanWindMps)} m/s` : 'Wind pending'}
                          {windyIds.has(segment.id) && <span className="profile-alert-text"> · Alert</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {intervals.length < route.segments.length && <p className="profile-note">The timeline stops at the first missing walking time.</p>}
                </>
              )}
            </article>
          ))}
        </div>
        {profiles.some(({ intervals }) => intervals.length > 0) && (
          <p className="profile-note">Dashed reference line marks the {WIND_ALERT_MPS} m/s wind-alert threshold.</p>
        )}
      </section>

      <section className="insights-panel" aria-labelledby="insights-field">
        <h3 id="insights-field">Field survey progress</h3>
        <div className="insights-comparisons">
          {fieldRoutes.map((route) => {
            const pending = route.segments.filter(({ walkSeconds, meanWindMps }) => !timeKnown(walkSeconds) || !windKnown(meanWindMps));
            const count = route.segments.length;
            const complete = count - pending.length;
            return (
              <article className="insights-comparison" key={route.id} data-selected={route.id === selectedRouteId}>
                <h4>{route.id} · {route.label}</h4>
                {count > 0 ? (
                  <>
                    <p className="field-count"><strong>{complete}/{count}</strong> segments complete</p>
                    <progress value={complete} max={count} aria-label={`${route.label} field measurements`} />
                    {pending.length > 0 && (
                      <ul className="field-pending">
                        {pending.map(({ id, label, walkSeconds, meanWindMps }) => (
                          <li key={id}>
                            <strong>{id} · {label}</strong>
                            <span>{!timeKnown(walkSeconds) && !windKnown(meanWindMps)
                              ? 'Time and wind pending'
                              : !timeKnown(walkSeconds) ? 'Time pending' : 'Wind pending'}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : <p className="profile-note">No field segments planned.</p>}
              </article>
            );
          })}
        </div>
        {fieldRoutes.length === 0 && <p className="profile-note">No field routes available.</p>}
      </section>
    </section>
  );
}
