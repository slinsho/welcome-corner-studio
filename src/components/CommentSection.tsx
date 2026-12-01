import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, Trash2, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import defaultAvatar from '@/assets/default-avatar.png';

interface Profile {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  parent_comment_id?: string | null;
  profiles: Profile;
  like_count?: number;
  reply_count?: number;
  is_liked?: boolean;
}

interface CommentSectionProps {
  songId: string;
  comments: Comment[];
  onCommentAdded: () => void;
  onCommentDeleted: () => void;
}

const timeAgo = (dateStr: string) => {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w`;
};

const CommentItem: React.FC<{
  comment: Comment;
  onReply: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  onLike: (commentId: string, isLiked: boolean) => void;
  isReply?: boolean;
}> = ({ comment, onReply, onDelete, onLike, isReply = false }) => {
  const { user } = useAuth();
  const [likeCount, setLikeCount] = useState(comment.like_count || 0);
  const [isLiked, setIsLiked] = useState(comment.is_liked || false);

  const handleLike = () => {
    if (!user) return;
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLikeCount(prev => newLikedState ? prev + 1 : prev - 1);
    onLike(comment.id, newLikedState);
  };

  const isOwner = user?.id === comment.profiles.id;
  const displayName = comment.profiles.artist_name || comment.profiles.full_name || 'User';

  return (
    <div className={`flex gap-2.5 ${isReply ? 'ml-11 mt-3' : ''}`}>
      <Avatar className="h-8 w-8 flex-shrink-0">
        <AvatarImage src={comment.profiles.avatar_url || defaultAvatar} />
        <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
          {displayName[0]}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-music-text">{displayName}</span>
          <span className="text-[11px] text-music-text-muted">{timeAgo(comment.created_at)}</span>
        </div>

        <p className="text-sm text-music-text/90 mt-0.5 leading-relaxed">{comment.content}</p>

        {/* Actions row */}
        <div className="flex items-center gap-5 mt-1.5">
          <button
            onClick={handleLike}
            className="flex items-center gap-1 touch-feedback"
          >
            <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-primary text-primary' : 'text-music-text-muted'}`} />
            {likeCount > 0 && (
              <span className={`text-xs ${isLiked ? 'text-primary font-semibold' : 'text-music-text-muted'}`}>
                {likeCount}
              </span>
            )}
          </button>

          {!isReply && (
            <button
              onClick={() => onReply(comment.id)}
              className="text-xs text-music-text-muted font-medium touch-feedback"
            >
              Reply
            </button>
          )}

          {isOwner && (
            <button
              onClick={() => onDelete(comment.id)}
              className="text-xs text-music-text-muted hover:text-destructive touch-feedback ml-auto"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const CommentSection: React.FC<CommentSectionProps> = ({
  songId,
  comments,
  onCommentAdded,
  onCommentDeleted
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const handleAddComment = async () => {
    if (!user || !newComment.trim()) return;
    try {
      const { error } = await supabase
        .from('comments')
        .insert({ song_id: songId, user_id: user.id, content: newComment.trim() });
      if (error) throw error;
      setNewComment('');
      onCommentAdded();
      toast({ title: "Comment posted" });
    } catch {
      toast({ title: "Error", description: "Failed to post comment.", variant: "destructive" });
    }
  };

  const handleReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) return;
    try {
      const { error } = await supabase
        .from('comments')
        .insert({ song_id: songId, user_id: user.id, content: replyContent.trim(), parent_comment_id: parentId });
      if (error) throw error;
      setReplyContent('');
      setReplyTo(null);
      onCommentAdded();
      toast({ title: "Reply posted" });
    } catch {
      toast({ title: "Error", description: "Failed to post reply.", variant: "destructive" });
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
      onCommentDeleted();
      toast({ title: "Comment deleted" });
    } catch {
      console.error('Error deleting comment');
    }
  };

  const handleLike = async (commentId: string, isLiked: boolean) => {
    if (!user) return;
    try {
      if (isLiked) {
        await supabase.from('comment_likes').insert({ comment_id: commentId, user_id: user.id });
      } else {
        await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', user.id);
      }
    } catch {
      console.error('Error liking comment');
    }
  };

  const topLevelComments = comments.filter(c => !c.parent_comment_id);
  const getReplies = (parentId: string) => comments.filter(c => c.parent_comment_id === parentId);

  return (
    <div className="space-y-5">
      {/* Comment Input - Sticky bottom style */}
      {user && (
        <div className="flex items-end gap-2.5 bg-music-card rounded-2xl p-3 border border-border/50">
          <Avatar className="h-8 w-8 flex-shrink-0 mb-0.5">
            <AvatarImage src={user.user_metadata?.avatar_url || defaultAvatar} />
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
              {user.user_metadata?.artist_name?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 relative">
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAddComment()}
              placeholder="Add a comment..."
              className="w-full bg-music-card-hover rounded-full px-4 py-2.5 text-sm text-music-text placeholder:text-music-text-muted border-none outline-none focus:ring-1 focus:ring-primary/30"
            />
          </div>
          <Button
            onClick={handleAddComment}
            disabled={!newComment.trim()}
            size="icon"
            className="h-9 w-9 rounded-full bg-primary hover:bg-primary/90 shadow-primary touch-feedback flex-shrink-0 disabled:opacity-30"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-5 px-1">
        {topLevelComments.map((comment) => {
          const replies = getReplies(comment.id);

          return (
            <div key={comment.id}>
              <CommentItem
                comment={comment}
                onReply={setReplyTo}
                onDelete={handleDelete}
                onLike={handleLike}
              />

              {/* Replies */}
              {replies.length > 0 && (
                <div className="mt-1">
                  {replies.map((reply) => (
                    <CommentItem
                      key={reply.id}
                      comment={reply}
                      onReply={() => {}}
                      onDelete={handleDelete}
                      onLike={handleLike}
                      isReply
                    />
                  ))}
                </div>
              )}

              {/* Reply Input */}
              {replyTo === comment.id && user && (
                <div className="ml-11 mt-2 flex items-center gap-2">
                  <input
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleReply(comment.id)}
                    placeholder="Reply..."
                    autoFocus
                    className="flex-1 bg-music-card-hover rounded-full px-4 py-2 text-sm text-music-text placeholder:text-music-text-muted border-none outline-none focus:ring-1 focus:ring-primary/30"
                  />
                  <Button
                    onClick={() => { setReplyTo(null); setReplyContent(''); }}
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-xs h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleReply(comment.id)}
                    disabled={!replyContent.trim()}
                    size="icon"
                    className="h-8 w-8 rounded-full bg-primary hover:bg-primary/90 touch-feedback disabled:opacity-30"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {comments.length === 0 && (
        <div className="text-center py-12">
          <MessageCircle className="h-10 w-10 text-music-text-muted/50 mx-auto mb-3" />
          <p className="text-sm text-music-text-muted">No comments yet</p>
          <p className="text-xs text-music-text-muted/60 mt-1">Be the first to share your thoughts</p>
        </div>
      )}
    </div>
  );
};

export default CommentSection;
