import { MusicRequest } from '../types';

export type TrackSource = 'spotify' | 'deezer' | null;

export function getTrackSource(spotifyTrackId?: string | null): TrackSource {
  if (!spotifyTrackId) return null;
  if (spotifyTrackId.startsWith('deezer:')) return 'deezer';
  return 'spotify';
}

export function getDeezerTrackId(spotifyTrackId?: string | null): string | null {
  if (!spotifyTrackId?.startsWith('deezer:')) return null;
  return spotifyTrackId.slice('deezer:'.length) || null;
}

export function getTrackPlatformUrls(song: Pick<MusicRequest, 'title' | 'artist' | 'spotifyTrackId'>) {
  const source = getTrackSource(song.spotifyTrackId);
  const query = encodeURIComponent(`${song.title} ${song.artist}`);
  const deezerId = getDeezerTrackId(song.spotifyTrackId);

  return {
    source,
    spotifyUrl:
      source === 'spotify' && song.spotifyTrackId
        ? `https://open.spotify.com/track/${encodeURIComponent(song.spotifyTrackId)}`
        : `https://open.spotify.com/search/${query}`,
    deezerUrl:
      source === 'deezer' && deezerId
        ? `https://www.deezer.com/track/${encodeURIComponent(deezerId)}`
        : `https://www.deezer.com/search/${query}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${query}`,
  };
}
