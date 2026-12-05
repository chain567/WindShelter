import { useState } from 'react';
import { RouteMap } from './components/RouteMap';
import { rankRoutes } from './segments/rankRoutes';
import { demoScenario } from './segments/scenarios';

export default function App() {
  const [budget, setBudget] = useState(41);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const { recommendedId, summaries } = rankRoutes(demoScenario, budget);
  const recommended = summaries.find((route) => route.routeId === recommendedId);

  return <main>
    <h1>WindShelter</h1>
    <p>{demoScenario.label}</p>
    <label>
      Extra walking time: {budget} seconds
      <input
        type="range"
        min={0}
        max={120}
        step={1}
        value={budget}
        onChange={(event) => {
          const nextBudget = event.currentTarget.valueAsNumber;
          if (rankRoutes(demoScenario, nextBudget).recommendedId !== recommendedId) {
            setSelectedSegmentId(null);
          }
          setBudget(nextBudget);
        }}
      />
    </label>
    <div className="map-pane">
      <RouteMap
        scenario={demoScenario}
        recommendedRouteId={recommendedId}
        windySegmentIds={recommended?.windySegmentIds ?? []}
        selectedSegmentId={selectedSegmentId}
        onSelectSegment={setSelectedSegmentId}
      />
    </div>
  </main>;
}
