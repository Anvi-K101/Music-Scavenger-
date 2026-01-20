
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Star, TrendingUp, Compass, Settings, History, Info, Layers, PlayCircle, ExternalLink, Music, Sparkles as SparklesIcon, Share2, Save, X, Heart, Loader2 } from 'lucide-react';
import { Visualizer3D } from './components/Visualizer3D';
import { Player } from './components/Player';
import { Search } from './components/Search';
import { getDiscoveryRecommendations, analyzeCurrentTaste } from './services/geminiService';
import { searchSpotify, getTrendingTracks } from './services/musicServices';
import { Track } from './types';
import { useStore } from './stores/useStore';

const GlobalLoading = () => (
  <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/60 backdrop-blur-xl"
  >
    <div className="relative">
      <motion.div 
        animate={{ scale: [1, 1.5, 1], rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        className="w-32 h-32 rounded-full border-t-2 border-r-2 border-cyan-500 shadow-[0_0_50px_rgba(34,211,238,0.2)]"
      />
      <motion.div 
        animate={{ scale: [1.5, 1, 1.5], rotate: -360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 w-32 h-32 rounded-full border-b-2 border-l-2 border-purple-500 opacity-50"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <SparklesIcon className="text-white animate-pulse" size={32} />
      </div>
    </div>
    <motion.h2 
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ duration: 2, repeat: Infinity }}
      className="mt-8 text-cyan-400 font-black tracking-[0.3em] uppercase text-sm"
    >
      Harmonizing Data
    </motion.h2>
  </motion.div>
);

const App: React.FC = () => {
  const [discoveredTracks, setDiscoveredTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [tasteProfile, setTasteProfile] = useState("");
  const [nicheValue, setNicheValue] = useState(50);
  const [activeSeed, setActiveSeed] = useState<Track | null>(null);
  const initialLoadRef = useRef(false);
  
  const { currentTrack, setCurrentTrack, history, addToHistory, currentView, setView, favorites, toggleFavorite, isFavorite } = useStore();

  const handleDiscovery = useCallback(async (query?: string, selectedTrack?: Track) => {
    setLoading(true);
    setView('discover');
    let seedTrack: Track | undefined = selectedTrack;

    if (query && !seedTrack) {
      const searchResults = await searchSpotify(query, 1);
      if (searchResults.length > 0) seedTrack = searchResults[0];
    }

    if (seedTrack) setActiveSeed(seedTrack);
    else if (!query) setActiveSeed(null);

    const results = await getDiscoveryRecommendations({
      seedTrack,
      mood: query && !seedTrack ? query : undefined,
      nicheLevel: nicheValue,
      genrePreferences: [],
    });

    setDiscoveredTracks(results);
    setLoading(false);
  }, [nicheValue, setView]);

  const loadTrending = useCallback(async () => {
    setLoading(true);
    const trending = await getTrendingTracks();
    setDiscoveredTracks(trending);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!initialLoadRef.current) {
      initialLoadRef.current = true;
      handleDiscovery();
    }
  }, [handleDiscovery]);

  useEffect(() => {
    if (currentView === 'trending') loadTrending();
  }, [currentView, loadTrending]);

  useEffect(() => {
    if (history.length > 0) {
      analyzeCurrentTaste(history).then(setTasteProfile);
    }
  }, [history]);

  const playTrack = (track: Track) => {
    setCurrentTrack(track);
    addToHistory(track);
  };

  const activeTracks = useMemo(() => {
    if (currentView === 'favorites') return favorites;
    if (currentView === 'recent') return history;
    if (currentView === 'library') {
      const combined = [...favorites, ...history];
      return Array.from(new Map(combined.map(t => [t.id, t])).values());
    }
    return discoveredTracks;
  }, [currentView, discoveredTracks, favorites, history]);

  return (
    <div className="min-h-screen relative overflow-hidden flex font-display selection:bg-cyan-500/30 bg-[#050505] text-white">
      <Visualizer3D tracks={activeTracks} currentTrack={currentTrack} activeSeed={activeSeed} />

      <AnimatePresence>
        {loading && <GlobalLoading />}
      </AnimatePresence>

      <nav className="w-20 lg:w-64 h-screen glass relative z-40 flex flex-col items-center py-8 border-r border-white/5 shadow-2xl overflow-hidden">
        <div 
          className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-12 flex items-center gap-2 cursor-pointer group" 
          onClick={() => setView('discover')}
        >
          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center p-1 group-hover:scale-110 transition-transform">
             <div className="w-full h-full bg-cyan-400 rounded-lg shadow-[0_0_20px_#22d3ee]" />
          </div>
          <span className="hidden lg:inline tracking-tighter">SonicPulse</span>
        </div>

        <div className="flex-1 space-y-2 w-full px-4">
          {[
            { id: 'discover', icon: Compass, label: 'Discover' },
            { id: 'trending', icon: TrendingUp, label: 'Trending' },
            { id: 'favorites', icon: Heart, label: 'Favorites' },
            { id: 'recent', icon: History, label: 'Recent' },
            { id: 'library', icon: Layers, label: 'Library' },
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 group ${currentView === item.id ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <item.icon size={24} className={`${currentView === item.id ? 'scale-110' : 'group-hover:scale-110'} transition-transform`} />
              <span className="hidden lg:block font-bold text-sm tracking-tight">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="w-full px-4 mt-auto">
          <div className="hidden lg:block p-4 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/10 mb-6">
             <p className="text-[10px] text-cyan-300 font-bold mb-2 uppercase tracking-widest flex items-center gap-1">
               <SparklesIcon size={10} /> Resonance
             </p>
             <p className="text-xs text-white/50 leading-relaxed italic">{tasteProfile || "Tuning to your frequency..."}</p>
          </div>
          <button className="w-full flex items-center gap-4 p-3 text-gray-500 hover:text-white transition-all group">
            <Settings size={22} className="group-hover:rotate-45 transition-transform" />
            <span className="hidden lg:block font-medium text-sm">Settings</span>
          </button>
        </div>
      </nav>

      <main className="flex-1 h-screen overflow-y-auto relative z-10 px-8 py-12 pb-44 scroll-smooth">
        <header className="mb-12 sticky top-0 z-50 pt-2 pb-6 bg-gradient-to-b from-[#050505] via-[#050505]/90 to-transparent">
          <Search onSearch={handleDiscovery} />
        </header>

        <section className="relative z-10">
          <div className="flex flex-col lg:flex-row items-end lg:items-center justify-between gap-6 mb-12">
            <div>
              <h2 className="text-6xl font-black mb-3 flex items-center gap-4 tracking-tighter capitalize text-white">
                {currentView}
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} 
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_15px_#22d3ee]" 
                />
              </h2>
              <p className="text-gray-400 text-xl font-light">
                {currentView === 'discover' && (activeSeed ? `Expanding universe around "${activeSeed.title}"` : 'Algorithmic curation for the curious')}
                {currentView === 'trending' && 'Real-time sonic trajectory of the world'}
                {currentView === 'favorites' && 'A curated vault of your musical discovery'}
                {currentView === 'recent' && 'Revisiting your recent coordinates'}
                {currentView === 'library' && 'A holistic view of your digital library'}
              </p>
            </div>
            
            {currentView === 'discover' && (
              <div className="glass px-8 py-5 rounded-[2.5rem] flex items-center gap-10 shadow-2xl border border-white/10 backdrop-blur-3xl">
                <div className="flex flex-col gap-2 w-44">
                  <div className="flex justify-between text-[10px] font-black text-gray-500 uppercase tracking-widest">
                    <span>Mainstream</span>
                    <span>Obscure</span>
                  </div>
                  <input 
                    type="range" min="0" max="100" value={nicheValue}
                    onChange={(e) => setNicheValue(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400" 
                  />
                </div>
                <button 
                  onClick={() => handleDiscovery()}
                  disabled={loading}
                  className="bg-white text-black px-8 py-3 rounded-full font-black hover:bg-cyan-400 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50 shadow-xl"
                >
                  {loading ? 'CALCULATING...' : 'SYNC PULSE'}
                </button>
              </div>
            )}
          </div>

          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-10">
              {activeTracks.map((track, idx) => (
                <motion.div
                  key={`${currentView}-${track.id}-${idx}`}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: idx * 0.04, type: 'spring', damping: 20 }}
                  className="group relative"
                >
                  <div className="aspect-square rounded-[2.5rem] overflow-hidden glass shadow-2xl mb-5 relative border border-white/5 p-1">
                    <img 
                      src={track.coverUrl} 
                      alt={track.title} 
                      loading="lazy"
                      className="w-full h-full object-cover rounded-[2.2rem] transition-all duration-1000 group-hover:scale-105 group-hover:brightness-50"
                    />
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center backdrop-blur-[4px] gap-6 p-6">
                       <button 
                         onClick={() => playTrack(track)}
                         className={`w-20 h-20 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.4)] hover:scale-110 active:scale-90 transition-all ${track.previewUrl ? 'bg-white text-black' : 'bg-gray-700/50 text-white cursor-not-allowed'}`}
                       >
                         {track.previewUrl ? <PlayCircle size={48} fill="currentColor" /> : <Music size={40} className="opacity-40" />}
                       </button>
                       <div className="flex gap-4">
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleFavorite(track); }}
                            className={`p-3 rounded-full transition-all border ${isFavorite(track.id) ? 'bg-cyan-500 border-cyan-500 text-white' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
                          >
                            <Heart size={18} fill={isFavorite(track.id) ? "currentColor" : "none"} />
                          </button>
                          {track.externalUrls?.spotify && (
                            <a href={track.externalUrls.spotify} target="_blank" className="p-3 bg-green-500 rounded-full text-white hover:scale-110 transition-transform">
                               <ExternalLink size={18} />
                            </a>
                          )}
                       </div>
                    </div>
                    
                    {!track.previewUrl && (
                      <div className="absolute top-6 left-6 bg-red-500/80 backdrop-blur-md text-[9px] font-black text-white px-3 py-1.5 rounded-full border border-white/10 uppercase tracking-widest shadow-lg">
                        No Preview
                      </div>
                    )}
                    {track.previewUrl && (
                      <div className="absolute top-6 left-6 bg-cyan-500/80 backdrop-blur-md text-[9px] font-black text-white px-3 py-1.5 rounded-full border border-white/10 uppercase tracking-widest shadow-lg">
                        Preview Available
                      </div>
                    )}
                  </div>
                  <div className="px-4 text-center">
                    <h3 className="font-black text-xl text-white truncate group-hover:text-cyan-400 transition-colors leading-tight mb-1">{track.title}</h3>
                    <p className="text-gray-500 text-sm font-medium truncate">{track.artist}</p>
                    <div className="mt-4 h-1 w-12 bg-white/5 mx-auto rounded-full overflow-hidden group-hover:w-full transition-all duration-500">
                       <div className="h-full bg-cyan-400/30" style={{ width: `${track.popularity}%` }} />
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {!loading && activeTracks.length === 0 && (
                <div className="col-span-full py-24 text-center glass rounded-[4rem] border-dashed border-2 border-white/10 flex flex-col items-center justify-center">
                  <motion.div 
                    animate={{ rotate: [0, 360] }} 
                    transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
                    className="mb-8 p-8 rounded-full bg-white/5"
                  >
                    <Music size={64} className="text-gray-700" />
                  </motion.div>
                  <h3 className="text-3xl font-black text-gray-500 tracking-tighter mb-4">No Signals Detected</h3>
                  <p className="text-gray-600 max-w-sm mb-10 leading-relaxed">We couldn't find any music matching this coordinate. Try adjusting your parameters or broadening your search.</p>
                  <button 
                    onClick={() => handleDiscovery()} 
                    className="px-10 py-4 bg-cyan-500/20 text-cyan-400 font-black rounded-2xl hover:bg-cyan-500/30 transition-all border border-cyan-500/20 active:scale-95"
                  >
                    RE-INITIALIZE DISCOVERY
                  </button>
                </div>
              )}
            </div>
          </AnimatePresence>
        </section>

        <footer className="mt-28 glass p-14 rounded-[4.5rem] border border-white/5 flex flex-col xl:flex-row items-center justify-between gap-12 bg-gradient-to-br from-white/[0.03] to-transparent relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-500 via-transparent to-transparent -translate-y-1/2" />
          <div className="max-w-2xl relative z-10">
             <h4 className="text-3xl font-black mb-6 flex items-center gap-3 tracking-tighter">
               <SparklesIcon className="text-cyan-400" /> Deciphering the Digital Noise
             </h4>
             <p className="text-gray-400 text-xl leading-relaxed font-light">
               SonicPulse utilizes a low-latency neural mesh to parse metadata from global music databases. By analyzing tempo, harmonic structure, and cultural context, we create a living network of discovery.
             </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-5 relative z-10">
             <button className="px-10 py-5 bg-white text-black rounded-[2rem] font-black hover:bg-cyan-400 transition-all shadow-2xl active:scale-95">SHARE PULSE</button>
             <button className="px-10 py-5 glass rounded-[2rem] font-bold border border-white/10 hover:bg-white/10 transition-all active:scale-95">EXPORT SESSION</button>
          </div>
        </footer>
      </main>

      <Player />
    </div>
  );
};

export default App;
