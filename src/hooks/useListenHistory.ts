import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface HistorySong {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  user_id?: string;
  genre?: string;
  listened_at: string;
}

export const useListenHistory = () => {
  const { user } = useAuth();

  const recordListen = useCallback(async (songId: string) => {
    if (!user) return;

    try {
      await supabase
        .from('listen_history')
        .delete()
        .eq('user_id', user.id)
        .eq('song_id', songId);

      await supabase
        .from('listen_history')
        .insert({ user_id: user.id, song_id: songId });
    } catch (error) {
      console.error('[ListenHistory] Error recording:', error);
    }
  }, [user]);

  const fetchHistory = useCallback(async (limit = 30): Promise<HistorySong[]> => {
    if (!user) return [];

    try {
      const { data: history } = await supabase
        .from('listen_history')
        .select('song_id, listened_at')
        .eq('user_id', user.id)
        .order('listened_at', { ascending: false })
        .limit(limit);

      if (!history || history.length === 0) return [];

      const songIds = history.map(h => h.song_id);
      const { data: songs } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, audio_url, user_id, genre')
        .in('id', songIds);

      if (!songs) return [];

      const songMap = new Map(songs.map(s => [s.id, s]));
      return history
        .map(h => {
          const song = songMap.get(h.song_id);
          if (!song) return null;
          return { ...song, listened_at: h.listened_at };
        })
        .filter(Boolean) as HistorySong[];
    } catch (error) {
      console.error('[ListenHistory] Error fetching:', error);
      return [];
    }
  }, [user]);

  const clearHistory = useCallback(async () => {
    if (!user) return;
    await supabase
      .from('listen_history')
      .delete()
      .eq('user_id', user.id);
  }, [user]);

  return { recordListen, fetchHistory, clearHistory };
};

export const useDailyMixes = () => {
  const { user } = useAuth();

  const generateMixes = useCallback(async () => {
    try {
      // Always fetch popular songs grouped by genre - works for both logged in and not
      const { data: popular } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, audio_url, user_id, genre')
        .order('play_count', { ascending: false })
        .limit(60);

      if (!popular || popular.length === 0) return [];

      // If logged in, also get user's listened genres to prioritize
      let userGenres: string[] = [];
      if (user) {
        const { data: history } = await supabase
          .from('listen_history')
          .select('song_id')
          .eq('user_id', user.id)
          .order('listened_at', { ascending: false })
          .limit(50);

        if (history && history.length > 0) {
          const songIds = history.map(h => h.song_id);
          const { data: songs } = await supabase
            .from('songs')
            .select('id, genre')
            .in('id', songIds);

          if (songs) {
            const genreCounts = new Map<string, number>();
            songs.forEach(s => {
              const g = s.genre || 'Mixed';
              genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
            });
            userGenres = Array.from(genreCounts.entries())
              .sort((a, b) => b[1] - a[1])
              .map(([genre]) => genre);
          }
        }
      }

      // Group all popular songs by genre
      const genreGroups = new Map<string, typeof popular>();
      popular.forEach(song => {
        const genre = song.genre || 'Mixed';
        if (!genreGroups.has(genre)) genreGroups.set(genre, []);
        genreGroups.get(genre)!.push(song);
      });

      // Sort genres: user's preferred genres first, then by group size
      const allGenres = Array.from(genreGroups.keys());
      const sortedGenres = allGenres.sort((a, b) => {
        const aIdx = userGenres.indexOf(a);
        const bIdx = userGenres.indexOf(b);
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return (genreGroups.get(b)?.length || 0) - (genreGroups.get(a)?.length || 0);
      });

      return sortedGenres
        .filter(genre => (genreGroups.get(genre)?.length || 0) >= 2)
        .slice(0, 6)
        .map((genre, i) => {
          const songs = genreGroups.get(genre) || [];
          // Shuffle songs
          for (let j = songs.length - 1; j > 0; j--) {
            const k = Math.floor(Math.random() * (j + 1));
            [songs[j], songs[k]] = [songs[k], songs[j]];
          }
          return {
            id: `mix-${i}`,
            name: `Daily Mix ${i + 1}`,
            genre,
            songs: songs.slice(0, 10),
            cover_urls: songs.slice(0, 4).map(s => s.cover_url),
          };
        });
    } catch (error) {
      console.error('[DailyMixes] Error generating:', error);
      return [];
    }
  }, [user]);

  return { generateMixes };
};
