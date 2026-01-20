
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search as SearchIcon, X, Sparkles, Music } from 'lucide-react';
import { searchSpotify } from '../services/musicServices';
import { Track } from '../types';

interface SearchProps {
  onSearch: (query: string, seedTrack?: Track) => void;
}

export const Search = ({ onSearch }: SearchProps) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<Track[]>([]);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<any>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const results = await searchSpotify(q, 6);
    setSuggestions(results);
  }, []);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (query.length > 1) {
      debounceTimer.current = setTimeout(() => {
        fetchSuggestions(query);
      }, 350);
    } else {
      setSuggestions([]);
    }
    return () => clearTimeout(debounceTimer.current);
  }, [query, fetchSuggestions]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query);
      setIsFocused(false);
      // Blur input manually
      (e.currentTarget as any).querySelector('input')?.blur();
    }
  };

  const handleSelect = (track: Track) => {
    setQuery(`${track.title} - ${track.artist}`);
    onSearch(`${track.title} ${track.artist}`, track);
    setSuggestions([]);
    setIsFocused(false);
  };

  return (
    <div ref={searchContainerRef} className="relative w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative z-30">
        <div className={`
          flex items-center gap-4 px-6 h-16 glass rounded-2xl transition-all duration-300
          ${isFocused ? 'ring-2 ring-cyan-500/50 scale-[1.01] bg-white/10 backdrop-blur-3xl' : 'hover:bg-white/5'}
        `}>
          <SearchIcon className={`${isFocused ? 'text-cyan-400' : 'text-gray-400'}`} size={24} />
          <input 
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            placeholder="Search artists, songs, or vibe..."
            className="bg-transparent border-none outline-none flex-1 text-lg placeholder:text-gray-500 text-white font-medium"
            autoComplete="off"
          />
          <div className="flex items-center gap-2">
             {query && (
               <button 
                type="button" 
                onClick={() => { setQuery(''); setSuggestions([]); }}
                className="p-2 text-gray-500 hover:text-white transition-colors"
               >
                 <X size={18} />
               </button>
             )}
             <button type="submit" className="p-2 text-gray-400 hover:text-cyan-400 transition-colors">
               <Sparkles size={20} />
             </button>
          </div>
        </div>
      </form>

      <AnimatePresence>
        {isFocused && (suggestions.length > 0) && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-3 w-full glass rounded-2xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)] z-40 overflow-hidden border border-white/10 backdrop-blur-3xl"
          >
            <div className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-3 px-2 flex items-center justify-between">
              <span>Deep Search Results</span>
              <Music size={10} />
            </div>
            <div className="space-y-2">
              {suggestions.map((track) => (
                <button 
                  key={track.id}
                  type="button"
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-all flex items-center gap-4 group"
                  onClick={() => handleSelect(track)}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/5 shrink-0 shadow-lg border border-white/5">
                    <img src={track.coverUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={track.title} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-white truncate group-hover:text-cyan-400 transition-colors">{track.title}</div>
                    <div className="text-xs text-gray-400 font-medium truncate">{track.artist}</div>
                  </div>
                  {!track.previewUrl ? (
                    <div className="text-[8px] bg-red-500/10 text-red-400 px-2 py-1 rounded font-black border border-red-500/20">NO PREVIEW</div>
                  ) : (
                    <div className="text-[8px] bg-cyan-500/10 text-cyan-400 px-2 py-1 rounded font-black border border-cyan-500/20">30S CLIP</div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
