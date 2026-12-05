// STUB: Role 2 replaces this file
import type { RouteMapProps } from '../types';
import { ROUTE_COLORS } from '../lib/contracts';
import './RouteMap.css';

export function RouteMap({ scenario, recommendedRouteId, selectedPointId, onSelectPoint }: RouteMapProps) {
  return (
    <section className="map-placeholder" aria-label="Route schematic">
      <h2>Route schematic</h2>
      <p>370 Jay Street to the subway entrance</p>
      <ul>
        {scenario.routes.map(route => (
          <li key={route.id} style={{ borderColor: ROUTE_COLORS[route.id] }}>
            <strong>{route.label}</strong>
            {recommendedRouteId === route.id && <span>Recommended</span>}
            {route.pointIds.map(id => {
              const point = scenario.points.find(candidate => candidate.id === id);
              return point && <button key={id} type="button" aria-pressed={selectedPointId === id}
                onClick={() => onSelectPoint(id)}>{point.label}</button>;
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
