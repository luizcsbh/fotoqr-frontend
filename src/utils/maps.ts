export interface MapPlaceSuggestion {
  placeId: string;
  displayName: string;
  shortLabel: string;
  lat: string;
  lon: string;
  mapsUrl: string;
}

/**
 * Strips an optional prefix label like "Cerimônia:" or "Recepção:" so Google Maps searches the real address.
 */
export function cleanAddressForSearch(address: string): string {
  return address.replace(/^[^:]{2,25}:\s*/, '').trim() || address.trim();
}

/**
 * Builds a Google Maps search URL for a plain-text address.
 */
export function buildGoogleMapsSearchUrl(address: string): string {
  const query = cleanAddressForSearch(address);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Builds a Google Maps link from latitude & longitude coordinates (with optional place label).
 */
export function buildGoogleMapsCoordsUrl(lat: string | number, lon: string | number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
}

/**
 * Extracts a usable query or lat,lng pair from a Google Maps URL when pasted directly by the user.
 */
export function extractMapQueryFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const q = parsed.searchParams.get('query') || parsed.searchParams.get('q') || parsed.searchParams.get('ll');
    if (q) return q;

    const atMatch = parsed.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) return `${atMatch[1]},${atMatch[2]}`;

    const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/);
    if (placeMatch) return decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
  } catch {
    return null;
  }
  return null;
}

/**
 * Builds an embeddable Google Maps iframe URL (requires no API key) from a search query or coordinates.
 */
export function buildGoogleMapsEmbedUrl(queryOrCoords: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(queryOrCoords)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

/**
 * Validates an external Maps link (Google Maps, Waze, Apple Maps, OpenStreetMap).
 */
export function isValidMapsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'maps.google.com' ||
      host === 'maps.app.goo.gl' ||
      host === 'waze.com' ||
      host === 'www.waze.com' ||
      host === 'maps.apple.com' ||
      host === 'openstreetmap.org' ||
      host === 'www.openstreetmap.org' ||
      ((host === 'www.google.com' || host === 'google.com' || host === 'goo.gl' || host.endsWith('.google.com')) &&
        parsed.pathname.startsWith('/maps'))
    );
  } catch {
    return false;
  }
}

/**
 * Searches real addresses/venues via OpenStreetMap Nominatim (no API key required).
 */
export async function searchMapPlaces(query: string, signal?: AbortSignal): Promise<MapPlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=pt-BR&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error('Não foi possível consultar o mapa no momento.');
  }

  const rows = (await res.json()) as Array<{
    place_id: number | string;
    display_name: string;
    lat: string;
    lon: string;
    name?: string;
    address?: {
      road?: string;
      house_number?: string;
      suburb?: string;
      neighbourhood?: string;
      city?: string;
      town?: string;
      municipality?: string;
      state?: string;
    };
  }>;

  return rows.map((row) => {
    const addr = row.address;
    const street = [addr?.road, addr?.house_number].filter(Boolean).join(', ');
    const city = addr?.city || addr?.town || addr?.municipality;
    const district = addr?.suburb || addr?.neighbourhood;
    const compactParts = [
      row.name && row.name !== addr?.road ? row.name : '',
      street,
      district,
      [city, addr?.state].filter(Boolean).join(' - '),
    ].filter(Boolean);

    const shortLabel = compactParts.length > 0 ? compactParts.join(', ') : row.display_name;
    return {
      placeId: String(row.place_id),
      displayName: row.display_name,
      shortLabel,
      lat: row.lat,
      lon: row.lon,
      mapsUrl: buildGoogleMapsCoordsUrl(row.lat, row.lon),
    };
  });
}
