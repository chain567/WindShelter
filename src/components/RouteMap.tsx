import { Fragment, useEffect, useRef, useState } from 'react';
import { latLngBounds } from 'leaflet';
import type { Polyline as LeafletPolyline } from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Pane,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Scenario, Segment } from '../segments/types';
import { pathLengthMeters } from '../segments/pathLength';
import './RouteMap.css';

type RouteMapProps = {
  scenario: Scenario;
  selectedRouteId: string | null;
  windySegmentIds: string[];
  selectedSegmentId: string | null;
  originLabel: string;
  destinationLabel: string;
  onSelectRoute: (id: string) => void;
  onInspectSegment: (routeId: string, segmentId: string) => void;
};

const defaultCenter: [number, number] = [40.6958, -73.9905];
const warningColor = 'var(--warning, #b7480a)';
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function FitScenario({ scenario, resetCount }: { scenario: Scenario; resetCount: number }) {
  const map = useMap();
  const bounds = latLngBounds(
    scenario.routes.flatMap(({ segments }) =>
      segments.flatMap(({ path }) => path.length >= 2 ? path : []),
    ),
  );
  const valid = bounds.isValid();
  const south = valid ? bounds.getSouth() : null;
  const west = valid ? bounds.getWest() : null;
  const north = valid ? bounds.getNorth() : null;
  const east = valid ? bounds.getEast() : null;

  useEffect(() => {
    if (south === null || west === null || north === null || east === null) {
      map.setView(defaultCenter, 15, { animate: false });
      return;
    }

    map.fitBounds([[south, west], [north, east]], {
      padding: [34, 34],
      maxZoom: 17,
      animate: false,
    });
  }, [map, scenario.source, scenario.label, south, west, north, east, resetCount]);

  return null;
}

function RevealSegment({ segment }: { segment: Segment | undefined }) {
  const map = useMap();

  useEffect(() => {
    if (!segment) return;
    const bounds = latLngBounds(segment.path);
    if (map.getBounds().pad(-0.14).contains(bounds)) return;
    map.fitBounds(bounds, { padding: [34, 34], maxZoom: map.getZoom(), animate: false });
  }, [map, segment]);

  return null;
}

export function RouteMap({
  scenario,
  selectedRouteId,
  windySegmentIds,
  selectedSegmentId,
  originLabel,
  destinationLabel,
  onSelectRoute,
  onInspectSegment,
}: RouteMapProps) {
  const [resetCount, setResetCount] = useState(0);
  const selectedLine = useRef<LeafletPolyline | null>(null);
  useEffect(() => {
    selectedLine.current?.bringToFront();
  }, [selectedRouteId, scenario]);

  const routeLayers = scenario.routes.map((route) => {
    const isSelected = route.id === selectedRouteId;
    return {
      route,
      segments: route.segments.filter(({ path }) => path.length >= 2),
      isSelected,
      color: isSelected ? 'var(--route-selected)' : 'var(--route-alternative)',
      dashArray: isSelected ? undefined : '8 6',
    };
  });
  const segments = routeLayers.flatMap((layer) => layer.segments);
  const windyIds = new Set(windySegmentIds);
  const windySegments = segments.filter(({ id }) => windyIds.has(id));
  const selected = segments.find(({ id }) => id === selectedSegmentId);
  const endpoints = new Map<string, { position: [number, number]; label: string; direction: 'right' | 'left' }>();

  for (const layer of routeLayers) {
    const first = layer.route.segments[0]?.path;
    const last = layer.route.segments.at(-1)?.path;
    const start = first && first.length >= 2 ? first[0] : undefined;
    const finish = last && last.length >= 2 ? last[last.length - 1] : undefined;

    const startDirection = start && finish && start[1] > finish[1] ? 'left' : 'right';
    if (start) endpoints.set(`start,${start.join(',')}`, { position: start, label: `Start · ${originLabel}`, direction: startDirection });
    if (finish) endpoints.set(`finish,${finish.join(',')}`, { position: finish, label: `Finish · ${destinationLabel}`, direction: startDirection === 'left' ? 'right' : 'left' });
  }

  return (
    <section id="route-map" tabIndex={-1} className="wind-shelter-map" aria-label="Walking routes and segment wind">
      <header className="wind-shelter-map__header">
        <h2>Route map</h2>
        <button type="button" disabled={segments.length === 0} onClick={() => setResetCount((count) => count + 1)}>
          Fit routes
        </button>
      </header>
      {segments.length > 0 && (
        <div className="map-inspector" role={selected ? 'status' : undefined} aria-atomic={selected ? true : undefined}>
          {selected ? (
            <>
              <div className="map-inspector__segment">
                <span>{selected.id}{windyIds.has(selected.id) && ' · Wind alert'}</span>
                <strong>{selected.label}</strong>
              </div>
              <dl className="map-inspector__measurements">
                <div>
                  <dt>Average wind</dt>
                  <dd>{selected.meanWindMps === null ? 'Pending' : `${numberFormat.format(selected.meanWindMps)} m/s`}</dd>
                </div>
                <div>
                  <dt>Walk</dt>
                  <dd>{selected.walkSeconds === null ? 'Pending' : `${numberFormat.format(selected.walkSeconds)} sec`}</dd>
                </div>
                <div>
                  <dt>Distance</dt>
                  <dd>{numberFormat.format(Math.round(pathLengthMeters(selected.path)))} m</dd>
                </div>
              </dl>
            </>
          ) : windySegments.length > 0 ? (
            <div className="map-quick-alerts" aria-label="Inspect windy segments">
              {routeLayers.flatMap(({ route, segments: routeSegments }) =>
                routeSegments.filter(({ id }) => windyIds.has(id)).map((segment) => (
                  <button type="button" key={segment.id} onClick={() => onInspectSegment(route.id, segment.id)}>
                    <strong>{segment.id} · Wind alert</strong>
                    <span>{segment.meanWindMps === null ? 'Pending' : `${numberFormat.format(segment.meanWindMps)} m/s`}</span>
                  </button>
                )),
              )}
            </div>
          ) : <p>Select a walk on the map or use the route cards to inspect a segment.</p>}
        </div>
      )}
      <MapContainer
        className="wind-shelter-map__canvas"
        center={defaultCenter}
        zoom={15}
        zoomSnap={0.25}
        scrollWheelZoom={false}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}
        />
        <FitScenario scenario={scenario} resetCount={resetCount} />
        <RevealSegment segment={selected} />
        {routeLayers.filter((layer) => layer.segments.length > 0).map(({ route, segments: routeSegments, isSelected, color, dashArray }) => {
          const paths = routeSegments.map(({ path }) => path);
          return (
            <Fragment key={route.id}>
              <Polyline
                ref={isSelected ? selectedLine : undefined}
                positions={paths}
                className="wind-shelter-map__route"
                interactive={false}
                pathOptions={{ color, dashArray, weight: isSelected ? 8 : 4 }}
              />
              <Polyline
                positions={paths}
                className="wind-shelter-map__route-hit"
                pathOptions={{ weight: 20, opacity: 0 }}
                bubblingMouseEvents={false}
                eventHandlers={{ click: () => onSelectRoute(route.id) }}
              >
                <Tooltip sticky>{route.label}</Tooltip>
              </Polyline>
            </Fragment>
          );
        })}
        {[...endpoints].map(([key, { position, label, direction }]) => (
          <CircleMarker
            key={key}
            center={position}
            radius={5}
            interactive={false}
            pathOptions={{ color: '#172b3a', fillColor: '#fff', fillOpacity: 1, weight: 2 }}
          >
            <Tooltip direction={direction} offset={[direction === 'right' ? 6 : -6, 0]} permanent>{label}</Tooltip>
          </CircleMarker>
        ))}
        <Pane name="wind-shelter-selection" style={{ zIndex: 390, pointerEvents: 'none' }}>
          {selected && (
            <>
              <Polyline
                positions={selected.path}
                interactive={false}
                className="wind-shelter-map__selection"
                pathOptions={{ color: '#172b3a', weight: 15, opacity: 1 }}
              />
              <Polyline
                positions={selected.path}
                interactive={false}
                pathOptions={{ color: '#fff', weight: 10, opacity: 1 }}
              />
            </>
          )}
        </Pane>
        <Pane name="wind-shelter-warnings" style={{ zIndex: 420, pointerEvents: 'none' }}>
          {windySegments.map(({ id, path }) => (
            <Polyline key={id} positions={path} interactive={false}
              className="wind-shelter-map__warning"
              pathOptions={{ color: warningColor, weight: 9, opacity: 1, dashArray: '2 5' }}
            />
          ))}
        </Pane>
      </MapContainer>

      {segments.length === 0 && <p role="status">No mapped segments in this scenario.</p>}
      {segments.length > 0 && (
        <ul className="wind-shelter-map__legend" aria-label="Map legend">
          {routeLayers.filter((layer) => layer.segments.length > 0).map(({ route, isSelected, color, dashArray }) => (
            <li key={route.id}>
              <span
                className="wind-shelter-map__line"
                aria-hidden="true"
                style={{
                  borderColor: color,
                  borderTopStyle: dashArray ? 'dashed' : 'solid',
                  borderTopWidth: isSelected ? 5 : 3,
                }}
              />
              {route.label}{isSelected && ' (selected)'}
            </li>
          ))}
          {windySegments.length > 0 && (
            <li>
              <span
                className="wind-shelter-map__line"
                aria-hidden="true"
                  style={{ borderTop: `5px dotted ${warningColor}` }}
              />
              {scenario.source === 'demo' ? 'Simulated wind alert' : 'Wind alert'}
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
