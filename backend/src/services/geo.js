const R = 6371;
const rad = (d) => (d * Math.PI) / 180;

export function haversineKm(aLat, aLng, bLat, bLng) {
  const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Cheap bounding box used to let SQLite prune rows before exact haversine. */
export function boundingBox(lat, lng, km) {
  const dLat = km / 111.32;
  const dLng = km / (111.32 * Math.max(Math.cos(rad(lat)), 0.01));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}
