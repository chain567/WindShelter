import { Fragment, useEffect, useState } from 'react';
import { latLngBounds } from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Pane,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Scenario } from '../segments/types';
import { pathLengthMeters } from '../segments/pathLength';
import './RouteMap.css';

type RouteMapProps = {
  scenario: Scenario;
  selectedRouteId: string | null;
  windySegmentIds: string[];
  selectedSegmentId: string | null;
  onSelectSegment: (id: string) => void;
};

const routeColors = ['var(--route-a)', 'var(--route-b)'];
const defaultCenter: [number, number] = [40.6958, -73.9905];
const warningColor = 'var(--wind-alert)';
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
      padding: [34, 42],
      maxZoom: 17,
      animate: false,
    });
  }, [map, scenario.source, scenario.label, south, west, north, east, resetCount]);

  return null;
}

export function RouteMap({
  scenario,
  selectedRouteId,
  windySegmentIds,
  selectedSegmentId,
  onSelectSegment,
}: RouteMapProps) {
  const [resetCount, setResetCount] = useState(0);
  const routeLayers = scenario.routes.map((route, index) => ({
    route,
    segments: route.segments.filter(({ path }) => path.length >= 2),
    color: routeColors[index % routeColors.length],
    dashArray: index % 2 === 0 ? undefined : '8 6',
  }));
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

    if (start) endpoints.set(`start,${start.join(',')}`, { position: start, label: 'Clark Hall', direction: 'right' });
    if (finish) endpoints.set(`finish,${finish.join(',')}`, { position: finish, label: '6 MetroTech', direction: 'left' });
  }

  return (
    <section className="wind-shelter-map" aria-label="Walking routes and segment wind">
      <header className="wind-shelter-map__header">
        <div>
          <h2>Clark Hall to 6 MetroTech</h2>
          <p>Brooklyn Heights → Downtown Brooklyn</p>
        </div>
        <button type="button" disabled={segments.length === 0} onClick={() => setResetCount((count) => count + 1)}>
          Recenter
        </button>
      </header>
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
        {routeLayers.flatMap(({ route, segments: routeSegments, color, dashArray }) =>
          routeSegments.map((segment) => (
            <Fragment key={segment.id}>
              <Polyline
                positions={segment.path}
                interactive={false}
                pathOptions={{
                  color,
                  dashArray,
                  weight: route.id === selectedRouteId ? 7 : 4,
                  opacity: 1,
                }}
              />
              <Polyline
                positions={segment.path}
                className="wind-shelter-map__segment"
                pathOptions={{ color, weight: 16, opacity: 0 }}
                bubblingMouseEvents={false}
                eventHandlers={{ click: () => onSelectSegment(segment.id) }}
              >
                <Popup autoPanPadding={[18, 18]} maxWidth={255}>
                  <strong>{segment.id} · {segment.label}</strong>
                  <div>Mapped distance: {Math.round(pathLengthMeters(segment.path))} m</div>
                  <div>
                    Average wind: {segment.meanWindMps === null
                      ? 'Pending'
                      : `${numberFormat.format(segment.meanWindMps)} m/s`}
                  </div>
                  <div>
                    Walking time: {segment.walkSeconds === null
                      ? 'Pending'
                      : `${numberFormat.format(segment.walkSeconds)} sec`}
                  </div>
                </Popup>
              </Polyline>
            </Fragment>
          )),
        )}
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
            <Polyline
              key={id}
              positions={path}
              interactive={false}
              className="wind-shelter-map__warning"
              pathOptions={{ color: warningColor, weight: 8, opacity: 1 }}
            />
          ))}
        </Pane>
      </MapContainer>

      {segments.length === 0 && <p role="status">No mapped segments in this scenario.</p>}
      {segments.length > 0 && (
        <ul className="wind-shelter-map__legend" aria-label="Map legend">
          {routeLayers.filter((layer) => layer.segments.length > 0).map(({ route, color, dashArray }) => (
            <li key={route.id}>
              <span
                className="wind-shelter-map__line"
                aria-hidden="true"
                style={{
                  borderColor: color,
                  borderTopStyle: dashArray ? 'dashed' : 'solid',
                  borderTopWidth: route.id === selectedRouteId ? 5 : 3,
                }}
              />
              {route.label}{route.id === selectedRouteId && ' (selected)'}
            </li>
          ))}
          {windySegments.length > 0 && (
            <li>
              <span
                className="wind-shelter-map__line"
                aria-hidden="true"
                style={{ borderTop: `5px solid ${warningColor}` }}
              />
              {scenario.source === 'demo' ? 'Simulated wind alert' : 'Wind alert'}
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
