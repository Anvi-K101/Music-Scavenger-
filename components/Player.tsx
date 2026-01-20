
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, SkipBack, Repeat, Volume2, Music, AlertCircle, Youtube, Heart } from 'lucide-react';
import { Track } from '../types';
import { useStore } from '../stores/useStore';

export const Player = () => {
  const { currentTrack, isPlaying, setPlaying, toggleFavorite, isFavorite } = useStore();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current.load();
    }
  }, []);

  useEffect(() => {
    if (!currentTrack) {
      cleanupAudio();
      return;
    }
    
    if (!currentTrack.previewUrl) {
      setError("Preview restricted");
      setPlaying(false);
      return;
    }

    setError(null);
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    
    const audio = audioRef.current;
    audio.src = currentTrack.previewUrl;
    audio.volume = 0.5;

    const onTimeUpdate = () => setProgress((audio.currentTime / audio.duration) * 100);
    const onEnded = () => { setPlaying(false); setProgress(0); };
    const onCanPlay = () => { if (isPlaying) audio.play().catch(e => { console.warn("Playback error", e); setPlaying(false); }); };
    const onAudioError = () => setError("Stream failed");

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onAudioError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onAudioError);
      audio.pause();
    };
  }, [currentTrack, setPlaying, cleanupAudio]);

  useEffect(() => {
    if (audioRef.current && currentTrack?.previewUrl && !error) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack, error, setPlaying]);

  if (!currentTrack) return null;

  return (
    <motion.div 
      initial={{ y: 150 }} animate={{ y: 0 }}
      className="fixed bottom-0 left-0 right-0 h-32 glass z-[100] px-10 flex items-center justify-between border-t border-white/5 backdrop-blur-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
    >
      <div className="flex items-center gap-6 w-1/4">
        <div className="w-24 h-24 rounded-3xl overflow-hidden relative shadow-2xl border border-white/5 group bg-white/5">
          <img src={currentTrack.coverUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
          {isPlaying && (
            <div className="absolute inset-0 bg-cyan-500/10 flex items-center justify-center">
              <div className="flex gap-1.5 h-10 items-end">
                {[0.1, 0.2, 0.3, 0.4].map(d => (
                  <motion.div 
                    key={d} 
                    animate={{ height: [8, 32, 12, 36, 8] }} 
                    transition={{ repeat: Infinity, duration: 0.7, delay: d }} 
                    className="w-2 bg-cyan-400 rounded-full shadow-[0_0_10px_#22d3ee]" 
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h4 className="font-black text-2xl text-white truncate pr-6 tracking-tight mb-1">{currentTrack.title}</h4>
          <p className="text-gray-400 text-sm font-bold truncate mb-3 opacity-60">{currentTrack.artist}</p>
          <div className="flex items-center gap-5">
             <button 
                onClick={() => toggleFavorite(currentTrack)} 
                className={`transition-all hover:scale-125 ${isFavorite(currentTrack.id) ? 'text-cyan-400' : 'text-gray-600 hover:text-white'}`}
             >
               <Heart size={20} fill={isFavorite(currentTrack.id) ? "currentColor" : "none"} />
             </button>
             {(!currentTrack.previewUrl || error) && (
               <a 
                 href={currentTrack.externalUrls?.youtube} 
                 target="_blank" 
                 className="flex items-center gap-2 text-[10px] text-orange-400 font-black uppercase hover:underline bg-orange-500/10 px-3 py-1.5 rounded-full"
               >
                 <Youtube size={14} /> Full Track
               </a>
             )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 w-1/2">
        <div className="flex items-center gap-12">
          <button className="text-gray-600 hover:text-white transition-colors"><SkipBack size={28} /></button>
          <button 
            onClick={() => setPlaying(!isPlaying)}
            disabled={!!error && !currentTrack.previewUrl}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-2xl ${(!currentTrack.previewUrl || error) ? 'bg-gray-800 text-gray-600 cursor-not-allowed' : 'bg-white text-black hover:scale-110 active:scale-90'}`}
          >
            {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>
          <button className="text-gray-600 hover:text-white transition-colors"><SkipForward size={28} /></button>
        </div>
        
        <div className="w-full max-w-xl flex items-center gap-6 text-[11px] text-gray-600 font-black tracking-widest">
          <span>0:{Math.floor(audioRef.current?.currentTime || 0).toString().padStart(2, '0')}</span>
          <div className="flex-1 h-2 bg-white/5 rounded-full relative group cursor-pointer overflow-hidden border border-white/5 shadow-inner">
            <motion.div 
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 shadow-[0_0_15px_#22d3ee]" 
              style={{ width: `${progress}%` }} 
            />
          </div>
          <span>0:30</span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-10 w-1/4">
        <div className="flex items-center gap-4 text-gray-600 group">
          <Volume2 size={24} className="group-hover:text-cyan-400 transition-colors" />
          <div className="w-32 h-1.5 bg-white/10 rounded-full relative overflow-hidden">
            <div className="absolute top-0 left-0 h-full w-[80%] bg-cyan-400/50" />
          </div>
        </div>
        <button className="text-gray-600 hover:text-white transition-colors"><Repeat size={24} /></button>
      </div>
    </motion.div>
  );
};
