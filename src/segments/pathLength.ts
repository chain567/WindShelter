import type { LatLng } from './types';

const EARTH_RADIUS_METERS = 6_371_008.8;
const RADIANS = Math.PI / 180;

export function pathLengthMeters(path: LatLng[]) {
  let length = 0;

  for (let index = 1; index < path.length; index++) {
    const [startLat, startLng] = path[index - 1];
    const [endLat, endLng] = path[index];
    const halfLat = (endLat - startLat) * RADIANS / 2;
    const halfLng = (endLng - startLng) * RADIANS / 2;
    const haversine = Math.sin(halfLat) ** 2
      + Math.cos(startLat * RADIANS) * Math.cos(endLat * RADIANS) * Math.sin(halfLng) ** 2;
    length += 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine));
  }

  return length;
}
