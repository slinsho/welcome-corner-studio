import React, { createContext, useContext, useState, useRef, ReactNode, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { rewardListenCoins, MIN_LISTEN_TIME } from '@/lib/coinService';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  user_id?: string;
}

interface AudioContextType {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLooping: boolean;
  isShuffled: boolean;
  autoplayEnabled: boolean;
  setAutoplayEnabled: (v: boolean) => void;
  playlist: Song[];
  queue: Song[];
  playSong: (song: Song, playlist?: Song[]) => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  playNext: () => void;
  playPrevious: () => void;
  toggleLoop: () => void;
  toggleShuffle: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  shuffleQueue: () => void;
  // Room lock: when set, only the host can control playback (pause/seek/skip).
  isControlsLocked: boolean;
  setRoomLock: (lock: { isHost: boolean } | null) => void;
  audioRef: React.RefObject<HTMLAudioElement>;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};

interface AudioProviderProps {
  children: ReactNode;
}

const PLAY_COUNT_THRESHOLD = 30;

export const AudioProvider: React.FC<AudioProviderProps> = ({ children }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLooping, setIsLooping] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [autoplayEnabled, setAutoplayEnabledState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('xenco-autoplay');
    return saved === null ? true : saved === 'true';
  });
  const setAutoplayEnabled = useCallback((v: boolean) => {
    setAutoplayEnabledState(v);
    try { localStorage.setItem('xenco-autoplay', String(v)); } catch {}
  }, []);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [queue, setQueue] = useState<Song[]>([]);
  const [roomLock, setRoomLockState] = useState<{ isHost: boolean } | null>(null);
  const isControlsLocked = !!roomLock && !roomLock.isHost;
  const setRoomLock = useCallback((lock: { isHost: boolean } | null) => setRoomLockState(lock), []);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playCountedRef = useRef(false);
  const listenTimeRef = useRef(0);
  const coinRewardedRef = useRef(false);
  const lastSongIdRef = useRef<string | null>(null);
  const playSessionIdRef = useRef(0);
  const currentSongIdRef = useRef<string | null>(null);

  // Keep ref in sync with state
  useEffect(() => {
    currentSongIdRef.current = currentSong?.id || null;
  }, [currentSong?.id]);

  const resetPlayTracking = () => {
    playCountedRef.current = false;
    coinRewardedRef.current = false;
    listenTimeRef.current = 0;
    playSessionIdRef.current += 1;
  };

  useEffect(() => {
    if (currentSong && currentSong.id !== lastSongIdRef.current) {
      lastSongIdRef.current = currentSong.id;
      resetPlayTracking();
    }
  }, [currentSong?.id]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (isPlaying && currentSong) {
      interval = setInterval(() => {
        listenTimeRef.current += 1;
        
        if (listenTimeRef.current >= PLAY_COUNT_THRESHOLD && !playCountedRef.current) {
          incrementPlayCount();
          playCountedRef.current = true;
        }

        if (listenTimeRef.current >= MIN_LISTEN_TIME && !coinRewardedRef.current) {
          rewardCoins();
          coinRewardedRef.current = true;
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, currentSong]);

  const incrementPlayCount = async () => {
    if (!currentSong?.id) return;

    try {
      const { data: currentSongData } = await supabase
        .from('songs')
        .select('play_count, user_id')
        .eq('id', currentSong.id)
        .single();

      if (!currentSongData) return;

      const newPlayCount = (currentSongData.play_count || 0) + 1;

      await supabase
        .from('songs')
        .update({ play_count: newPlayCount })
        .eq('id', currentSong.id);

      if (currentSongData.user_id) {
        const { data: userSongs } = await supabase
          .from('songs')
          .select('play_count')
          .eq('user_id', currentSongData.user_id);

        if (userSongs) {
          const totalPlays = userSongs.reduce((sum, song) => sum + (song.play_count || 0), 0);
          await supabase
            .from('profiles')
            .update({ total_plays: totalPlays })
            .eq('id', currentSongData.user_id);
        }
      }

      const { data: userData } = await supabase.auth.getUser();
      await supabase
        .from('plays')
        .insert({
          song_id: currentSong.id,
          user_id: userData.user?.id,
          duration_listened: PLAY_COUNT_THRESHOLD
        });

      const milestones = [100, 1000, 10000];
      if (milestones.some(m => newPlayCount >= m && newPlayCount < m + 10)) {
        try {
          await supabase.functions.invoke('check-play-milestones', {
            body: { songId: currentSong.id, currentPlayCount: newPlayCount }
          });
        } catch (milestoneError) {
          console.error('[AudioContext] Error checking milestones:', milestoneError);
        }
      }
    } catch (error) {
      console.error('Error incrementing play count:', error);
    }
  };

  const rewardCoins = async () => {
    if (!currentSong?.id || !currentSong?.user_id) return;

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) return;

      const listenerId = userData.user?.id;
      if (!listenerId) return;
      if (listenerId === currentSong.user_id) return;

      // Awards 1 coin to the song OWNER only. Listeners don't earn coins from streams,
      // so we never show the listener a reward toast for playing songs.
      await rewardListenCoins(listenerId, currentSong.user_id, currentSong.id);
    } catch (error) {
      console.error('[AudioContext] Error rewarding creator coins:', error);
    }
  };

  const playSong = useCallback((song: Song, newPlaylist?: Song[]) => {
    if (audioRef.current) {
      if (currentSongIdRef.current !== song.id) {
        setCurrentSong(song);
        audioRef.current.src = song.audio_url || '';
        audioRef.current.load();
        // Record to listen history
        recordListenHistory(song.id);
      }
      if (newPlaylist) {
        setPlaylist(newPlaylist);
      }
      // Wait for audio to be ready before playing
      const audio = audioRef.current;
      const attemptPlay = () => {
        audio.play().then(() => {
          setIsPlaying(true);
        }).catch((err) => {
          console.warn('[AudioContext] Play failed, retrying after canplay:', err.message);
          audio.addEventListener('canplay', () => {
            audio.play().then(() => setIsPlaying(true)).catch(console.error);
          }, { once: true });
        });
      };
      
      if (audio.readyState >= 3) {
        attemptPlay();
      } else {
        audio.addEventListener('canplay', attemptPlay, { once: true });
      }
    }
  }, []);

  const recordListenHistory = async (songId: string) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user?.id) return;
      
      // Remove old entry for same song
      await supabase
        .from('listen_history')
        .delete()
        .eq('user_id', userData.user.id)
        .eq('song_id', songId);
      
      await supabase
        .from('listen_history')
        .insert({ user_id: userData.user.id, song_id: songId });
    } catch (e) {
      // Silent fail - history is non-critical
    }
  };

  const playNext = useCallback(() => {
    if (isControlsLocked) return; // only room host can skip
    // Priority 1: Play from user queue
    if (queue.length > 0) {
      const nextSong = queue[0];
      setQueue(prev => prev.slice(1));
      playSong(nextSong);
      return;
    }

    // Priority 2: Play next from playlist
    if (playlist.length > 0 && currentSong) {
      const currentIndex = playlist.findIndex(s => s.id === currentSong.id);
      if (currentIndex !== -1 && currentIndex < playlist.length - 1) {
        playSong(playlist[currentIndex + 1]);
        return;
      }
    }

    // Priority 3: Smart autoplay - find similar songs by genre (only if enabled)
    if (autoplayEnabled) {
      smartAutoplay();
    } else {
      setIsPlaying(false);
    }
  }, [queue, playlist, currentSong, playSong, autoplayEnabled, isControlsLocked]);

  const playPrevious = useCallback(() => {
    if (isControlsLocked) return;
    if (playlist.length === 0 || !currentSong) return;

    const currentIndex = playlist.findIndex(s => s.id === currentSong.id);
    if (currentIndex === -1) return;

    const prevIndex = currentIndex === 0 ? playlist.length - 1 : currentIndex - 1;
    playSong(playlist[prevIndex]);
  }, [playlist, currentSong, playSong, isControlsLocked]);

  const smartAutoplay = async () => {
    if (!currentSong) {
      setIsPlaying(false);
      return;
    }

    try {
      // Get current song's genre
      const { data: songData } = await supabase
        .from('songs')
        .select('genre')
        .eq('id', currentSong.id)
        .single();

      if (!songData?.genre) {
        // Fallback: get random popular songs
        const { data: popularSongs } = await supabase
          .from('songs')
          .select('id, title, artist, cover_url, audio_url, user_id')
          .neq('id', currentSong.id)
          .is('album_id', null)
          .order('play_count', { ascending: false })
          .limit(15);

        if (popularSongs && popularSongs.length > 0) {
          const shuffled = [...popularSongs].sort(() => Math.random() - 0.5);
          setPlaylist(shuffled);
          playSong(shuffled[0]);
        } else {
          setIsPlaying(false);
        }
        return;
      }

      const { data: similarSongs } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, audio_url, user_id')
        .eq('genre', songData.genre)
        .neq('id', currentSong.id)
        .is('album_id', null)
        .order('play_count', { ascending: false })
        .limit(20);

      if (similarSongs && similarSongs.length > 0) {
        const shuffled = [...similarSongs].sort(() => Math.random() - 0.5);
        setPlaylist(shuffled);
        playSong(shuffled[0]);
        
        const { toast } = await import('@/hooks/use-toast');
        toast({
          title: '🎵 Smart Autoplay',
          description: `Playing similar ${songData.genre} tracks`,
        });
      } else {
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('[AudioContext] Smart autoplay error:', error);
      setIsPlaying(false);
    }
  };

  const toggleLoop = () => setIsLooping(prev => !prev);
  
  const toggleShuffle = () => {
    setIsShuffled(prev => {
      if (!prev && playlist.length > 1) {
        // Shuffle the playlist but keep current song position
        const currentIndex = currentSong ? playlist.findIndex(s => s.id === currentSong.id) : -1;
        const newPlaylist = [...playlist];
        
        // Fisher-Yates shuffle excluding current song
        for (let i = newPlaylist.length - 1; i > 0; i--) {
          if (i === currentIndex) continue;
          const j = Math.floor(Math.random() * (i + 1));
          if (j === currentIndex) continue;
          [newPlaylist[i], newPlaylist[j]] = [newPlaylist[j], newPlaylist[i]];
        }
        
        setPlaylist(newPlaylist);
      }
      return !prev;
    });
  };

  const addToQueue = useCallback((song: Song) => {
    setQueue(prev => [...prev, song]);
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
  }, []);

  const shuffleQueue = useCallback(() => {
    setQueue(prev => {
      const shuffled = [...prev];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    });
  }, []);

  const togglePlay = () => {
    if (isControlsLocked) return; // only room host can pause/resume
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const seek = (time: number) => {
    if (isControlsLocked) return; // only room host can scrub
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleEnded = () => {
    if (isLooping) {
      resetPlayTracking();
      audioRef.current?.play();
    } else {
      playNext();
    }
  };

  return (
    <AudioContext.Provider
      value={{
        currentSong,
        isPlaying,
        currentTime,
        duration,
        isLooping,
        isShuffled,
        autoplayEnabled,
        setAutoplayEnabled,
        playlist,
        queue,
        playSong,
        togglePlay,
        seek,
        playNext,
        playPrevious,
        toggleLoop,
        toggleShuffle,
        addToQueue,
        removeFromQueue,
        clearQueue,
        shuffleQueue,
        isControlsLocked,
        setRoomLock,
        audioRef
      }}
    >
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={(e) => console.error('[AudioContext] Audio error:', (e.target as HTMLAudioElement).error)}
      />
      {children}
    </AudioContext.Provider>
  );
};
