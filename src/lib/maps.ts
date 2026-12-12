/** Saris Abo Church as listed on Google Maps, and where that listing sits. */
const PLACE = "Saris Abo Church, Addis Ababa";
const PLACE_AT = { lat: 8.94517, lng: 38.77073 };

type Coords = { lat: number; lng: number };

/**
 * What to ask Google Maps for. The named listing shows the church's name on the
 * map; if an administrator moves the pin elsewhere, the coordinates are used.
 */
function target({ lat, lng }: Coords) {
  const near = Math.abs(lat - PLACE_AT.lat) < 0.002 && Math.abs(lng - PLACE_AT.lng) < 0.002;
  return encodeURIComponent(near ? PLACE : `${lat},${lng}`);
}

export const mapEmbed = (c: Coords, locale: string) => `https://maps.google.com/maps?q=${target(c)}&t=h&z=17&hl=${locale}&output=embed`;
export const mapDirections = (c: Coords) => `https://www.google.com/maps/dir/?api=1&destination=${target(c)}`;
export const mapPlace = (c: Coords) => `https://www.google.com/maps/search/?api=1&query=${target(c)}`;
