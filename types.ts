
export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  duration: number; // in seconds
  bpm?: number;
  key?: string;
  energy?: number; // 0-1
  valence?: number; // 0-1
  popularity?: number; // 0-100
  genre?: string;
  previewUrl?: string;
  externalUrls?: {
    spotify?: string;
    lastfm?: string;
    // Added youtube property to support external YouTube search links
    youtube?: string;
  };
}

export interface DiscoveryParams {
  seedTrack?: Track;
  mood?: string;
  nicheLevel: number; // 0 (mainstream) to 100 (obscure)
  genrePreferences: string[];
  era?: string;
}

export interface AppState {
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  history: Track[];
  isSearching: boolean;
  theme: 'midnight' | 'sunset' | 'forest';
}
