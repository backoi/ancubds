const GRID_LAT = 0.00225
const GRID_LNG = 0.0024

export type PublicCoords = { lat: number; lng: number; exact: boolean }

export function publicCoords(lat: number, lng: number, hideExact: boolean): PublicCoords {
  if (!hideExact) return { lat, lng, exact: true }
  return {
    lat: Number((Math.floor(lat / GRID_LAT) * GRID_LAT + GRID_LAT / 2).toFixed(6)),
    lng: Number((Math.floor(lng / GRID_LNG) * GRID_LNG + GRID_LNG / 2).toFixed(6)),
    exact: false,
  }
}

export const BLUR_RADIUS_M = 220
