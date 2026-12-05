import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { endpointsFor, findPlace, places } from '../segments/trip';
import type { TripDirection } from '../segments/trip';
import './TripPlanner.css';

type Field = 'origin' | 'destination';
type Errors = Partial<Record<Field, string>>;

function placeError(value: string) {
  if (!value.trim()) return 'Enter a place to continue.';
  if (!findPlace(value)) return 'Choose Clark Hall or NYU Tandon, or enter one of the listed addresses.';
  return undefined;
}

export function TripPlanner({ direction, onPlan }: { direction: TripDirection; onPlan: (direction: TripDirection) => void }) {
  const [initialOrigin, initialDestination] = endpointsFor(direction);
  const [origin, setOrigin] = useState<string>(places[initialOrigin].name);
  const [destination, setDestination] = useState<string>(places[initialDestination].name);
  const [errors, setErrors] = useState<Errors>({});
  const originRef = useRef<HTMLInputElement>(null);
  const destinationRef = useRef<HTMLInputElement>(null);

  function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const from = findPlace(origin);
    const to = findPlace(destination);
    const next = {
      origin: placeError(origin),
      destination: placeError(destination) ?? (from && from === to ? 'Choose a different destination from the start.' : undefined),
    };
    setErrors(next);
    if (next.origin) originRef.current?.focus();
    else if (next.destination) destinationRef.current?.focus();
    else if (from && to) onPlan(from === 'clark' ? 'to-tandon' : 'to-clark');
  }

  return (
    <section id="plan-walk" tabIndex={-1} className="trip-planner" aria-labelledby="trip-title">
      <header>
        <h2 id="trip-title">Plan a walk</h2>
        <p id="trip-coverage">This demo covers Clark Hall (55 Clark Street) and NYU Tandon (6 MetroTech Center) in either direction.</p>
      </header>
      <form onSubmit={plan} noValidate>
        <div className="trip-fields">
          {([
            { field: 'origin', label: 'Starting point', value: origin, setValue: setOrigin, ref: originRef },
            { field: 'destination', label: 'Destination', value: destination, setValue: setDestination, ref: destinationRef },
          ] as const).map(({ field, label, value, setValue, ref }) => (
            <div className="trip-field" key={field}>
              <label htmlFor={`trip-${field}`}>{label}</label>
              <input
                id={`trip-${field}`}
                ref={ref}
                list="trip-places"
                value={value}
                autoComplete="off"
                required
                aria-invalid={errors[field] ? true : undefined}
                aria-describedby={errors[field] ? `trip-${field}-error` : 'trip-coverage'}
                onChange={(event) => {
                  setValue(event.currentTarget.value);
                  setErrors({});
                }}
                onBlur={() => {
                  setErrors((previous) => ({ ...previous, [field]: placeError(value) }));
                }}
              />
              {errors[field] && <p className="trip-error" id={`trip-${field}-error`} role="alert">{errors[field]}</p>}
            </div>
          ))}
        </div>
        <datalist id="trip-places">
          {Object.values(places).map(({ name, address }) => <option key={name} value={name} label={address} />)}
        </datalist>
        <div className="trip-actions">
          <button type="button" className="trip-swap" onClick={() => {
            setOrigin(destination);
            setDestination(origin);
            setErrors({});
          }}>Swap endpoints</button>
          <button type="submit" className="trip-submit">Show routes</button>
        </div>
      </form>
    </section>
  );
}
