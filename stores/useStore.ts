
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppState, Track } from '../types';

interface StoreActions {
  setCurrentTrack: (track: Track | null) => void;
  setPlaying: (playing: boolean) => void;
  addToQueue: (track: Track) => void;
  addToHistory: (track: Track) => void;
  toggleFavorite: (track: Track) => void;
  isFavorite: (trackId: string) => boolean;
  setSearching: (searching: boolean) => void;
  setTheme: (theme: AppState['theme']) => void;
  setView: (view: string) => void;
}

interface ExtendedState extends AppState {
  favorites: Track[];
  currentView: string;
}

export const useStore = create<ExtendedState & StoreActions>()(
  persist(
    (set, get) => ({
      currentTrack: null,
      isPlaying: false,
      queue: [],
      history: [],
      favorites: [],
      isSearching: false,
      theme: 'midnight',
      currentView: 'discover',

      setCurrentTrack: (track) => set({ currentTrack: track, isPlaying: !!track }),
      setPlaying: (isPlaying) => set({ isPlaying }),
      addToQueue: (track) => set((state) => ({ queue: [...state.queue, track] })),
      addToHistory: (track) => set((state) => {
        const filtered = state.history.filter(t => t.id !== track.id);
        return { history: [track, ...filtered].slice(0, 50) };
      }),
      toggleFavorite: (track) => set((state) => {
        const exists = state.favorites.find(t => t.id === track.id);
        if (exists) {
          return { favorites: state.favorites.filter(t => t.id !== track.id) };
        }
        return { favorites: [track, ...state.favorites] };
      }),
      isFavorite: (trackId) => {
        return !!get().favorites.find(t => t.id === trackId);
      },
      setSearching: (isSearching) => set({ isSearching }),
      setTheme: (theme) => set({ theme }),
      setView: (view) => set({ currentView: view }),
    }),
    {
      name: 'sonic-pulse-storage',
      partialize: (state) => ({ favorites: state.favorites, history: state.history }),
    }
  )
);
