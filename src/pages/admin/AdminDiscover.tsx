import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, GripVertical, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

interface DiscoverCard {
  id: string;
  title: string;
  emoji: string;
  link_path: string;
  description: string | null;
  is_active: boolean;
  position: number;
}

export default function AdminDiscover() {
  const [cards, setCards] = useState<DiscoverCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', emoji: '🎵', link_path: '', description: '' });

  useEffect(() => { loadCards(); }, []);

  const loadCards = async () => {
    const { data } = await supabase.from('discover_cards').select('*').order('position');
    setCards((data as any[]) || []);
    setLoading(false);
  };

  const addCard = async () => {
    if (!form.title || !form.link_path) { toast.error('Title and path required'); return; }
    const { error } = await supabase.from('discover_cards').insert({
      title: form.title,
      emoji: form.emoji,
      link_path: form.link_path,
      description: form.description || null,
      position: cards.length,
    });
    if (error) { toast.error('Failed to add'); return; }
    toast.success('Card added!');
    setShowAdd(false);
    setForm({ title: '', emoji: '🎵', link_path: '', description: '' });
    loadCards();
  };

  const deleteCard = async (id: string) => {
    await supabase.from('discover_cards').delete().eq('id', id);
    toast.success('Deleted');
    loadCards();
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from('discover_cards').update({ is_active: !active }).eq('id', id);
    loadCards();
  };

  return (
    <div className="p-4 lg:p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Discover Cards</h1>
          <p className="text-sm text-muted-foreground">Manage homepage discover section</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1.5">
          <Plus className="w-4 h-4" /> Add Card
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>
      ) : cards.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No discover cards yet. Add some to show on the homepage.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {cards.map(card => (
            <Card key={card.id} className={`p-4 flex items-center gap-3 ${!card.is_active ? 'opacity-50' : ''}`}>
              <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-2xl">{card.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{card.title}</p>
                <p className="text-xs text-muted-foreground truncate">{card.link_path}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => toggleActive(card.id, card.is_active)} className="h-8 w-8">
                {card.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => deleteCard(card.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card">
          <DialogHeader><DialogTitle>Add Discover Card</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="flex gap-2">
              <Input placeholder="Emoji" value={form.emoji} onChange={e => setForm(p => ({ ...p, emoji: e.target.value }))} className="w-20" />
              <Input placeholder="Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="flex-1" />
            </div>
            <Input placeholder="Link path (e.g. /battles)" value={form.link_path} onChange={e => setForm(p => ({ ...p, link_path: e.target.value }))} />
            <Input placeholder="Description (optional)" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            <Button onClick={addCard} className="w-full">Add Card</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
