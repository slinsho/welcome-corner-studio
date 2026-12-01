import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, Music, Coins, Star, ArrowLeft, Check, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { getCoinBalance, deductCoins } from '@/lib/coinService';
import { useNavigate } from 'react-router-dom';

interface Song {
  id: string;
  title: string;
  artist: string | null;
  cover_url: string | null;
  play_count: number | null;
}

// 5.00 coins per 10 hours base rate
const BASE_COST = 5.00;
const BASE_HOURS = 10;
const COST_PER_HOUR = BASE_COST / BASE_HOURS; // 0.50 per hour

const PROMOTION_TIERS = [
  { days: 0.42, hours: 10, cost: BASE_COST, label: '10 Hours', description: 'Quick boost' },
  { days: 1, hours: 24, cost: 24 * COST_PER_HOUR, label: '24 Hours', description: 'Daily feature' },
  { days: 7, hours: 168, cost: 168 * COST_PER_HOUR, label: '7 Days', description: 'Weekly promotion' },
  { days: 14, hours: 336, cost: 336 * COST_PER_HOUR, label: '2 Weeks', description: 'Extended reach' },
  { days: 30, hours: 720, cost: 720 * COST_PER_HOUR, label: '1 Month', description: 'Maximum exposure' },
];

export default function CreatorPromoteSong() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [coinBalance, setCoinBalance] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSong, setSelectedSong] = useState<string>('');
  const [selectedDuration, setSelectedDuration] = useState<number>(0.42);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'select' | 'duration' | 'confirm'>('select');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: songData, error: songError } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, play_count')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (songError) throw songError;

      const balance = await getCoinBalance(user?.id || '');
      setCoinBalance(balance);
      setSongs(songData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch songs');
    } finally {
      setLoading(false);
    }
  };

  const filteredSongs = useMemo(() => {
    if (!searchQuery.trim()) return songs;
    const query = searchQuery.toLowerCase();
    return songs.filter(
      (song) =>
        song.title.toLowerCase().includes(query) ||
        song.artist?.toLowerCase().includes(query)
    );
  }, [songs, searchQuery]);

  const selectedSongDetails = songs.find((s) => s.id === selectedSong);
  const selectedTier = PROMOTION_TIERS.find((t) => t.days === selectedDuration);

  const handleSelectSong = (songId: string) => {
    setSelectedSong(songId);
    setStep('duration');
  };

  const handleSelectDuration = (days: number) => {
    setSelectedDuration(days);
    setStep('confirm');
  };

  const handlePromote = async () => {
    if (!selectedSong || !user || !selectedTier) {
      toast.error('Please select a song and duration');
      return;
    }

    if (coinBalance < selectedTier.cost) {
      toast.error(`Insufficient coins. You need ${selectedTier.cost.toFixed(2)} coins but have ${coinBalance.toFixed(2)}`);
      return;
    }

    setSubmitting(true);

    try {
      // Deduct coins first
      await deductCoins(user.id, selectedTier.cost, 'spend_promotion', {
        related_song_id: selectedSong,
        description: `Promoted song for ${selectedTier.label}`,
      });

      const endDate = new Date();
      endDate.setTime(endDate.getTime() + selectedTier.hours * 60 * 60 * 1000);

      // Create promotion with auto-approved status
      const { error: promoError } = await supabase.from('promotions').insert({
        user_id: user.id,
        content_id: selectedSong,
        content_type: 'song',
        duration_days: selectedTier.days >= 1 ? Math.round(selectedTier.days) : 1,
        coin_cost: selectedTier.cost,
        end_date: endDate.toISOString(),
        status: 'active', // Auto-approved since payment was made
      });

      if (promoError) {
        console.error('Promotion insert error:', promoError);
        throw promoError;
      }

      // Mark song as featured immediately since promotion is auto-approved
      const { error: songError } = await supabase
        .from('songs')
        .update({ is_featured: true })
        .eq('id', selectedSong);

      if (songError) {
        console.error('Error marking song as featured:', songError);
      }

      toast.success('Promotion activated! Your song is now featured.');
      navigate('/creator/promotions');
    } catch (error) {
      console.error('Error creating promotion:', error);
      toast.error('Failed to create promotion. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step === 'confirm') {
      setStep('duration');
    } else if (step === 'duration') {
      setStep('select');
      setSelectedSong('');
    } else {
      navigate('/creator/promotions');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg pb-24">
        <div className="px-4 pt-6 pb-4">
          <div className="h-8 bg-music-card-hover rounded-lg w-48 animate-pulse mb-2"></div>
        </div>
        <div className="px-4 grid grid-cols-2 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-music-card rounded-2xl aspect-square animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-24">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-music-text-muted hover:text-music-text mb-4 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Back</span>
        </button>

        <div className="flex items-center gap-2 mb-2">
          <Music className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Promote
          </span>
        </div>
        <h1 className="text-2xl font-bold text-music-text mb-1">
          {step === 'select' && 'Select a Song'}
          {step === 'duration' && 'Choose Duration'}
          {step === 'confirm' && 'Confirm Promotion'}
        </h1>
        <p className="text-sm text-music-text-muted">
          {step === 'select' && 'Pick the song you want to promote'}
          {step === 'duration' && 'How long do you want to promote?'}
          {step === 'confirm' && 'Review and confirm your promotion'}
        </p>
      </div>

      {/* Balance Card */}
      <div className="px-4 mb-4">
        <Card className="bg-gradient-primary rounded-2xl p-4 shadow-primary">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-white/80 font-medium">Balance</p>
              <p className="text-2xl font-bold text-white">{coinBalance.toFixed(2)} Coins</p>
            </div>
            <Coins className="w-8 h-8 text-white/80" />
          </div>
        </Card>
      </div>

      {/* Step: Select Song */}
      {step === 'select' && (
        <div className="px-4 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-music-text-muted" />
            <Input
              type="text"
              placeholder="Search your songs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-music-card border-border rounded-xl h-12"
            />
          </div>

          {/* Songs Grid */}
          {songs.length === 0 ? (
            <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Music className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-bold text-music-text mb-2">No songs yet</h3>
              <p className="text-sm text-music-text-muted">Upload a song first to promote it</p>
            </Card>
          ) : filteredSongs.length === 0 ? (
            <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
              <Search className="w-12 h-12 text-music-text-muted mx-auto mb-3 opacity-50" />
              <p className="text-sm text-music-text-muted">No songs match your search</p>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredSongs.map((song) => (
                <Card
                  key={song.id}
                  onClick={() => handleSelectSong(song.id)}
                  className="bg-music-card border border-border rounded-2xl overflow-hidden cursor-pointer hover:border-primary/50 transition-all group"
                >
                  <div className="aspect-square relative">
                    <img
                      src={song.cover_url || '/placeholder.svg'}
                      alt={song.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <p className="font-bold text-sm text-white truncate">{song.title}</p>
                      <p className="text-xs text-white/70 truncate">{song.artist || 'Unknown'}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step: Select Duration */}
      {step === 'duration' && selectedSongDetails && (
        <div className="px-4 space-y-4">
          {/* Selected Song Preview */}
          <Card className="bg-music-card border border-primary/30 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <img
                src={selectedSongDetails.cover_url || '/placeholder.svg'}
                alt={selectedSongDetails.title}
                className="w-16 h-16 rounded-xl object-cover"
              />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-music-text truncate">{selectedSongDetails.title}</p>
                <p className="text-sm text-music-text-muted truncate">{selectedSongDetails.artist || 'Unknown'}</p>
              </div>
              <Check className="w-6 h-6 text-primary" />
            </div>
          </Card>

          {/* Duration Options */}
          <div className="space-y-3">
            {PROMOTION_TIERS.map((tier) => {
              const canAfford = coinBalance >= tier.cost;
              return (
                <Card
                  key={tier.days}
                  onClick={() => canAfford && handleSelectDuration(tier.days)}
                  className={`bg-music-card border rounded-2xl p-4 transition-all ${
                    canAfford
                      ? 'border-border hover:border-primary/50 cursor-pointer'
                      : 'border-border/50 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                        <Clock className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-bold text-music-text">{tier.label}</p>
                        <p className="text-xs text-music-text-muted">{tier.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{tier.cost.toFixed(2)}</p>
                      <p className="text-xs text-music-text-muted">coins</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Step: Confirm */}
      {step === 'confirm' && selectedSongDetails && selectedTier && (
        <div className="px-4 space-y-4">
          <Card className="bg-music-card border border-border rounded-2xl p-4 space-y-4">
            {/* Song */}
            <div className="flex items-center gap-3 pb-4 border-b border-border">
              <img
                src={selectedSongDetails.cover_url || '/placeholder.svg'}
                alt={selectedSongDetails.title}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <div className="flex-1">
                <p className="font-bold text-lg text-music-text">{selectedSongDetails.title}</p>
                <p className="text-sm text-music-text-muted">{selectedSongDetails.artist || 'Unknown'}</p>
              </div>
            </div>

            {/* Duration */}
            <div className="flex items-center justify-between py-2">
              <span className="text-music-text-muted">Duration</span>
              <span className="font-bold text-music-text">{selectedTier.label}</span>
            </div>

            {/* Cost */}
            <div className="flex items-center justify-between py-2">
              <span className="text-music-text-muted">Cost</span>
              <span className="font-bold text-primary">{selectedTier.cost.toFixed(2)} Coins</span>
            </div>

            {/* Your Balance */}
            <div className="flex items-center justify-between py-2 border-t border-border pt-4">
              <span className="text-music-text-muted">Your Balance</span>
              <span className="font-bold text-music-text">{coinBalance.toFixed(2)} Coins</span>
            </div>

            {/* After Promotion */}
            <div className="flex items-center justify-between py-2">
              <span className="text-music-text-muted">After Promotion</span>
              <span className="font-bold text-green-500">
                {(coinBalance - selectedTier.cost).toFixed(2)} Coins
              </span>
            </div>
          </Card>

          <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
            <p className="text-sm text-music-text">
              <Star className="w-4 h-4 text-primary inline mr-2" />
              Your song will be instantly featured across the platform after payment.
            </p>
          </div>

          <Button
            onClick={handlePromote}
            disabled={submitting || coinBalance < selectedTier.cost}
            className="w-full h-14 text-base font-bold bg-gradient-primary shadow-primary rounded-2xl"
          >
            {submitting ? 'Processing...' : `Confirm & Pay ${selectedTier.cost.toFixed(2)} Coins`}
          </Button>
        </div>
      )}
    </div>
  );
}