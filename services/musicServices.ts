
import { Track } from "../types";

// Note: These are public-facing client credentials for demo purposes.
const SPOTIFY_CLIENT_ID = 'c096b28fa1f1404387ee7dc76d9ba507';
const SPOTIFY_CLIENT_SECRET = '6f2c245c64224064a29aba11db8469ef';

let spotifyAccessToken: string | null = null;
let tokenExpiry = 0;

async function getSpotifyAccessToken() {
  if (spotifyAccessToken && Date.now() < tokenExpiry) return spotifyAccessToken;
  
  try {
    const authString = `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`;
    // Using a safer btoa approach for broader environment compatibility
    const base64Auth = btoa(unescape(encodeURIComponent(authString)));
    
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${base64Auth}`
      },
      body: 'grant_type=client_credentials'
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Spotify Auth Failed: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    spotifyAccessToken = data.access_token;
    tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // Expire 1 min early
    return spotifyAccessToken;
  } catch (error) {
    console.error("Spotify Access Token Error:", error);
    throw error;
  }
}

const mapSpotifyTrack = (item: any): Track => ({
  id: item.id,
  title: item.name,
  artist: item.artists[0]?.name || 'Unknown Artist',
  album: item.album?.name || 'Unknown Album',
  coverUrl: item.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=400&h=400&auto=format&fit=crop',
  duration: (item.duration_ms || 0) / 1000,
  popularity: item.popularity || 0,
  previewUrl: item.preview_url || undefined,
  externalUrls: { 
    spotify: item.external_urls?.spotify,
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent((item.name || '') + ' ' + (item.artists?.[0]?.name || ''))}`
  }
});

export async function searchSpotify(query: string, limit = 10): Promise<Track[]> {
  if (!query) return [];
  try {
    const token = await getSpotifyAccessToken();
    const response = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) return [];
    const data = await response.json();
    return (data.tracks?.items || []).map(mapSpotifyTrack);
  } catch (error) {
    console.error("Spotify Search Error:", error);
    return [];
  }
}

export async function getTrendingTracks(): Promise<Track[]> {
  try {
    const token = await getSpotifyAccessToken();
    // Fetch Global Top 50 playlist tracks
    const response = await fetch(`https://api.spotify.com/v1/playlists/37i9dQZEVXbMDoHDwVN2tB/tracks?limit=20`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) return [];
    const data = await response.json();
    return (data.items || []).filter((i: any) => i.track).map((i: any) => mapSpotifyTrack(i.track));
  } catch (error) {
    console.error("Spotify Trending Error:", error);
    return [];
  }
}

export async function getSpotifyRecommendations(seedTracks: string[], seedArtists: string[], limit = 20): Promise<Track[]> {
  try {
    const token = await getSpotifyAccessToken();
    const params = new URLSearchParams({
      limit: limit.toString(),
      ...(seedTracks.length > 0 && { seed_tracks: seedTracks.slice(0, 5).join(',') }),
      ...(seedArtists.length > 0 && { seed_artists: seedArtists.slice(0, 5).join(',') }),
    });

    const response = await fetch(`https://api.spotify.com/v1/recommendations?${params}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) return [];
    const data = await response.json();
    return (data.tracks || []).map(mapSpotifyTrack);
  } catch (error) {
    console.error("Spotify Recommendations Error:", error);
    return [];
  }
}
