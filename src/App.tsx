import { RouteMap } from './components/RouteMap';
import demo from './data/demo.json';
import type { Scenario } from './types';

export default function App() {
  return <main>
    <h1>WindShelter</h1>
    <div className="map-pane">
      <RouteMap scenario={demo as unknown as Scenario} recommendedRouteId={null}
        selectedPointId={null} onSelectPoint={() => undefined} />
    </div>
  </main>;
}
