export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_feed: {
        Row: {
          activity_type: string | null
          actor_id: string | null
          content: Json | null
          content_id: string | null
          content_type: string | null
          created_at: string
          id: string
          metadata: Json
          related_song_id: string | null
          type: string | null
          user_id: string | null
        }
        Insert: {
          activity_type?: string | null
          actor_id?: string | null
          content?: Json | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          related_song_id?: string | null
          type?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string | null
          actor_id?: string | null
          content?: Json | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          related_song_id?: string | null
          type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      albums: {
        Row: {
          artist: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          genre: string | null
          id: string
          is_published: boolean
          play_count: number
          release_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          artist?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          id?: string
          is_published?: boolean
          play_count?: number
          release_date?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          artist?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          id?: string
          is_published?: boolean
          play_count?: number
          release_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "albums_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_votes: {
        Row: {
          battle_id: string
          created_at: string
          id: string
          user_id: string
          voted_song_id: string
        }
        Insert: {
          battle_id: string
          created_at?: string
          id?: string
          user_id: string
          voted_song_id: string
        }
        Update: {
          battle_id?: string
          created_at?: string
          id?: string
          user_id?: string
          voted_song_id?: string
        }
        Relationships: []
      }
      battles: {
        Row: {
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          creator_id: string | null
          description: string | null
          ends_at: string | null
          id: string
          is_settled: boolean
          prize_pool: number
          song_a_id: string | null
          song_a_votes: number
          song_b_id: string | null
          song_b_votes: number
          song1_id: string | null
          song2_id: string | null
          starts_at: string
          status: string
          title: string | null
          updated_at: string
          vote_cost: number
          winner_song_id: string | null
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          creator_id?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          is_settled?: boolean
          prize_pool?: number
          song_a_id?: string | null
          song_a_votes?: number
          song_b_id?: string | null
          song_b_votes?: number
          song1_id?: string | null
          song2_id?: string | null
          starts_at?: string
          status?: string
          title?: string | null
          updated_at?: string
          vote_cost?: number
          winner_song_id?: string | null
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          creator_id?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          is_settled?: boolean
          prize_pool?: number
          song_a_id?: string | null
          song_a_votes?: number
          song_b_id?: string | null
          song_b_votes?: number
          song1_id?: string | null
          song2_id?: string | null
          starts_at?: string
          status?: string
          title?: string | null
          updated_at?: string
          vote_cost?: number
          winner_song_id?: string | null
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      coin_balances: {
        Row: {
          balance: number
          created_at: string
          id: string
          total_earned: number
          total_spent: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          reference_type: string | null
          related_album_id: string | null
          related_playlist_id: string | null
          related_song_id: string | null
          related_user_id: string | null
          transaction_type: string | null
          type: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          transaction_type?: string | null
          type?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          transaction_type?: string | null
          type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      collaboration_responses: {
        Row: {
          collaboration_id: string
          created_at: string
          id: string
          message: string | null
          responder_id: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          collaboration_id: string
          created_at?: string
          id?: string
          message?: string | null
          responder_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          collaboration_id?: string
          created_at?: string
          id?: string
          message?: string | null
          responder_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      collaborations: {
        Row: {
          collab_type: string
          created_at: string
          creator_id: string | null
          demo_song_name: string | null
          demo_song_url: string | null
          description: string | null
          genre: string | null
          id: string
          status: string
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          collab_type?: string
          created_at?: string
          creator_id?: string | null
          demo_song_name?: string | null
          demo_song_url?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          collab_type?: string
          created_at?: string
          creator_id?: string | null
          demo_song_name?: string | null
          demo_song_url?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          song_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          song_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          song_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_song_id_songs_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_verifications: {
        Row: {
          artist_name: string | null
          created_at: string
          full_name: string | null
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          social_links: Json
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          artist_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          social_links?: Json
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          artist_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          social_links?: Json
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_rewards: {
        Row: {
          amount: number
          created_at: string
          current_streak: number
          id: string
          last_claimed_date: string | null
          longest_streak: number
          reward_date: string
          total_claims: number
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          current_streak?: number
          id?: string
          last_claimed_date?: string | null
          longest_streak?: number
          reward_date?: string
          total_claims?: number
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          current_streak?: number
          id?: string
          last_claimed_date?: string | null
          longest_streak?: number
          reward_date?: string
          total_claims?: number
          user_id?: string
        }
        Relationships: []
      }
      discover_cards: {
        Row: {
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          image_url: string | null
          is_active: boolean
          link_path: string | null
          position: number
          subtitle: string | null
          target_url: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_path?: string | null
          position?: number
          subtitle?: string | null
          target_url?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_path?: string | null
          position?: number
          subtitle?: string | null
          target_url?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      downloads: {
        Row: {
          created_at: string
          id: string
          song_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          song_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "downloads_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_club_members: {
        Row: {
          coins_paid: number
          created_at: string
          fan_club_id: string
          id: string
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          coins_paid?: number
          created_at?: string
          fan_club_id: string
          id?: string
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coins_paid?: number
          created_at?: string
          fan_club_id?: string
          id?: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fan_clubs: {
        Row: {
          artist_id: string
          bronze_perks: string[]
          bronze_price: number
          created_at: string
          description: string | null
          gold_perks: string[]
          gold_price: number
          id: string
          name: string | null
          silver_perks: string[]
          silver_price: number
          tiers: Json
          updated_at: string
        }
        Insert: {
          artist_id: string
          bronze_perks?: string[]
          bronze_price?: number
          created_at?: string
          description?: string | null
          gold_perks?: string[]
          gold_price?: number
          id?: string
          name?: string | null
          silver_perks?: string[]
          silver_price?: number
          tiers?: Json
          updated_at?: string
        }
        Update: {
          artist_id?: string
          bronze_perks?: string[]
          bronze_price?: number
          created_at?: string
          description?: string | null
          gold_perks?: string[]
          gold_price?: number
          id?: string
          name?: string | null
          silver_perks?: string[]
          silver_price?: number
          tiers?: Json
          updated_at?: string
        }
        Relationships: []
      }
      followers: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      gift_catalog: {
        Row: {
          coin_cost: number
          created_at: string
          emoji: string | null
          id: string
          is_active: boolean
          name: string
          position: number
          price: number
        }
        Insert: {
          coin_cost?: number
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name: string
          position?: number
          price?: number
        }
        Update: {
          coin_cost?: number
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          price?: number
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          song_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          song_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_song_id_songs_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      listen_history: {
        Row: {
          completed: boolean
          id: string
          listened_at: string
          play_duration: number
          song_id: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          id?: string
          listened_at?: string
          play_duration?: number
          song_id: string
          user_id: string
        }
        Update: {
          completed?: boolean
          id?: string
          listened_at?: string
          play_duration?: number
          song_id?: string
          user_id?: string
        }
        Relationships: []
      }
      listening_rooms: {
        Row: {
          cover_url: string | null
          created_at: string
          creator_id: string | null
          current_song_id: string | null
          description: string | null
          ends_at: string | null
          host_id: string | null
          id: string
          is_active: boolean
          is_public: boolean
          max_participants: number | null
          name: string
          participant_count: number
          starts_at: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          creator_id?: string | null
          current_song_id?: string | null
          description?: string | null
          ends_at?: string | null
          host_id?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          max_participants?: number | null
          name: string
          participant_count?: number
          starts_at?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          creator_id?: string | null
          current_song_id?: string | null
          description?: string | null
          ends_at?: string | null
          host_id?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          max_participants?: number | null
          name?: string
          participant_count?: number
          starts_at?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          content_id: string | null
          content_type: string | null
          created_at: string
          from_user_id: string | null
          id: string
          is_read: boolean
          message: string
          playlist_id: string | null
          read: boolean
          song_id: string | null
          title: string | null
          type: string
          user_id: string
          video_id: string | null
        }
        Insert: {
          action_url?: string | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          from_user_id?: string | null
          id?: string
          is_read?: boolean
          message: string
          playlist_id?: string | null
          read?: boolean
          song_id?: string | null
          title?: string | null
          type?: string
          user_id: string
          video_id?: string | null
        }
        Update: {
          action_url?: string | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          from_user_id?: string | null
          id?: string
          is_read?: boolean
          message?: string
          playlist_id?: string | null
          read?: boolean
          song_id?: string | null
          title?: string | null
          type?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: []
      }
      payout_requests: {
        Row: {
          amount: number
          created_at: string
          details: Json
          id: string
          method: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          details?: Json
          id?: string
          method?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          details?: Json
          id?: string
          method?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      playlist_collaborators: {
        Row: {
          created_at: string
          id: string
          playlist_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          playlist_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          playlist_id?: string
          user_id?: string
        }
        Relationships: []
      }
      playlist_songs: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          playlist_id: string
          position: number
          song_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          playlist_id: string
          position?: number
          song_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          playlist_id?: string
          position?: number
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_songs_playlist_id_playlists_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_songs_song_id_songs_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          name: string
          play_count: number
          updated_at: string
          user_id: string
          view_count: number
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name: string
          play_count?: number
          updated_at?: string
          user_id: string
          view_count?: number
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name?: string
          play_count?: number
          updated_at?: string
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlists_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plays: {
        Row: {
          completed: boolean
          created_at: string
          duration_listened: number
          id: string
          ip_address: unknown
          song_id: string
          user_id: string | null
        }
        Insert: {
          completed?: boolean
          created_at?: string
          duration_listened?: number
          id?: string
          ip_address?: unknown
          song_id: string
          user_id?: string | null
        }
        Update: {
          completed?: boolean
          created_at?: string
          duration_listened?: number
          id?: string
          ip_address?: unknown
          song_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          artist_name: string | null
          avatar_url: string | null
          bio: string | null
          coin_balance: number
          cover_image_url: string | null
          created_at: string
          facebook: string | null
          favorite_genres: string[]
          full_name: string | null
          hometown: string | null
          id: string
          instagram: string | null
          is_creator: boolean
          is_verified: boolean
          label: string | null
          monthly_listeners: number
          onboarding_completed: boolean
          preferred_languages: string[]
          tiktok: string | null
          total_plays: number
          updated_at: string
          user_handle: string | null
          username: string | null
          website_link: string | null
          youtube: string | null
        }
        Insert: {
          artist_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          coin_balance?: number
          cover_image_url?: string | null
          created_at?: string
          facebook?: string | null
          favorite_genres?: string[]
          full_name?: string | null
          hometown?: string | null
          id: string
          instagram?: string | null
          is_creator?: boolean
          is_verified?: boolean
          label?: string | null
          monthly_listeners?: number
          onboarding_completed?: boolean
          preferred_languages?: string[]
          tiktok?: string | null
          total_plays?: number
          updated_at?: string
          user_handle?: string | null
          username?: string | null
          website_link?: string | null
          youtube?: string | null
        }
        Update: {
          artist_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          coin_balance?: number
          cover_image_url?: string | null
          created_at?: string
          facebook?: string | null
          favorite_genres?: string[]
          full_name?: string | null
          hometown?: string | null
          id?: string
          instagram?: string | null
          is_creator?: boolean
          is_verified?: boolean
          label?: string | null
          monthly_listeners?: number
          onboarding_completed?: boolean
          preferred_languages?: string[]
          tiktok?: string | null
          total_plays?: number
          updated_at?: string
          user_handle?: string | null
          username?: string | null
          website_link?: string | null
          youtube?: string | null
        }
        Relationships: []
      }
      promotions: {
        Row: {
          budget: number
          clicks: number
          coin_cost: number | null
          content_id: string
          content_type: string
          created_at: string
          duration_days: number | null
          end_date: string | null
          id: string
          start_date: string
          status: string
          updated_at: string
          user_id: string
          views: number
        }
        Insert: {
          budget?: number
          clicks?: number
          coin_cost?: number | null
          content_id: string
          content_type: string
          created_at?: string
          duration_days?: number | null
          end_date?: string | null
          id?: string
          start_date?: string
          status?: string
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          budget?: number
          clicks?: number
          coin_cost?: number | null
          content_id?: string
          content_type?: string
          created_at?: string
          duration_days?: number | null
          end_date?: string | null
          id?: string
          start_date?: string
          status?: string
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          reason: string
          reported_content_id: string | null
          reported_content_type: string | null
          reporter_user_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          target_id: string | null
          target_type: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reported_content_id?: string | null
          reported_content_type?: string | null
          reporter_user_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reported_content_id?: string | null
          reported_content_type?: string | null
          reporter_user_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      room_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          message_type: string
          room_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          message_type?: string
          room_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          message_type?: string
          room_id?: string
          user_id?: string
        }
        Relationships: []
      }
      room_participants: {
        Row: {
          id: string
          joined_at: string
          last_seen_at: string
          role: string
          room_id: string
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          last_seen_at?: string
          role?: string
          room_id: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          last_seen_at?: string
          role?: string
          room_id?: string
          user_id?: string
        }
        Relationships: []
      }
      songs: {
        Row: {
          album: string | null
          album_id: string | null
          artist: string | null
          audio_url: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          duration: number | null
          genre: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          likes_count: number
          lyrics: string | null
          play_count: number
          release_date: string | null
          scheduled_for: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          album?: string | null
          album_id?: string | null
          artist?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          genre?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          likes_count?: number
          lyrics?: string | null
          play_count?: number
          release_date?: string | null
          scheduled_for?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          album?: string | null
          album_id?: string | null
          artist?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          genre?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          likes_count?: number
          lyrics?: string | null
          play_count?: number
          release_date?: string | null
          scheduled_for?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "songs_album_id_albums_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "songs_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          caption: string | null
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          user_id?: string
        }
        Relationships: []
      }
      supports: {
        Row: {
          album_id: string | null
          amount: number
          created_at: string
          from_user_id: string
          id: string
          message: string | null
          playlist_id: string | null
          song_id: string | null
          to_user_id: string
        }
        Insert: {
          album_id?: string | null
          amount?: number
          created_at?: string
          from_user_id: string
          id?: string
          message?: string | null
          playlist_id?: string | null
          song_id?: string | null
          to_user_id: string
        }
        Update: {
          album_id?: string | null
          amount?: number
          created_at?: string
          from_user_id?: string
          id?: string
          message?: string | null
          playlist_id?: string | null
          song_id?: string | null
          to_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supports_song_id_songs_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_bookmarks: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: []
      }
      video_comments: {
        Row: {
          content: string
          content_type: string
          created_at: string
          id: string
          parent_comment_id: string | null
          updated_at: string
          user_id: string
          video_id: string
        }
        Insert: {
          content: string
          content_type?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          updated_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          content?: string
          content_type?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          updated_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_comments_video_id_video_posts_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "video_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      video_dislikes: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: []
      }
      video_gifts: {
        Row: {
          created_at: string
          from_user_id: string
          gift_id: string
          id: string
          message: string | null
          to_user_id: string | null
          video_id: string
        }
        Insert: {
          created_at?: string
          from_user_id: string
          gift_id: string
          id?: string
          message?: string | null
          to_user_id?: string | null
          video_id: string
        }
        Update: {
          created_at?: string
          from_user_id?: string
          gift_id?: string
          id?: string
          message?: string | null
          to_user_id?: string | null
          video_id?: string
        }
        Relationships: []
      }
      video_likes: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: []
      }
      video_play_rewards_daily: {
        Row: {
          created_at: string
          id: string
          reward_date: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reward_date?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reward_date?: string
          user_id?: string
          video_id?: string
        }
        Relationships: []
      }
      video_posts: {
        Row: {
          audio_song_id: string | null
          comment_count: number
          content_type: string
          created_at: string
          description: string | null
          dislike_count: number
          expires_at: string | null
          gift_count: number
          id: string
          is_libtube: boolean
          is_short: boolean
          like_count: number
          likes_count: number
          song_id: string | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string
          user_id: string
          video_url: string
          view_count: number
          visibility: string
        }
        Insert: {
          audio_song_id?: string | null
          comment_count?: number
          content_type?: string
          created_at?: string
          description?: string | null
          dislike_count?: number
          expires_at?: string | null
          gift_count?: number
          id?: string
          is_libtube?: boolean
          is_short?: boolean
          like_count?: number
          likes_count?: number
          song_id?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
          video_url: string
          view_count?: number
          visibility?: string
        }
        Update: {
          audio_song_id?: string | null
          comment_count?: number
          content_type?: string
          created_at?: string
          description?: string | null
          dislike_count?: number
          expires_at?: string | null
          gift_count?: number
          id?: string
          is_libtube?: boolean
          is_short?: boolean
          like_count?: number
          likes_count?: number
          song_id?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
          video_url?: string
          view_count?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_posts_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_coins_to_user:
        | {
            Args: {
              coin_amount: number
              description_param?: string
              related_album_id_param?: string
              related_playlist_id_param?: string
              related_song_id_param?: string
              related_user_id_param?: string
              target_user_id: string
              transaction_type_param: string
            }
            Returns: boolean
          }
        | {
            Args: {
              amount_param: number
              description_param?: string
              user_id_param: string
            }
            Returns: number
          }
      cast_battle_vote: {
        Args: { p_battle_id: string; p_voted_song_id: string }
        Returns: boolean
      }
      claim_daily_reward: { Args: never; Returns: Json }
      cleanup_old_video_posts: { Args: never; Returns: undefined }
      deduct_coins_from_user:
        | {
            Args: {
              coin_amount: number
              description_param?: string
              related_album_id_param?: string
              related_playlist_id_param?: string
              related_song_id_param?: string
              related_user_id_param?: string
              target_user_id: string
              transaction_type_param: string
            }
            Returns: boolean
          }
        | {
            Args: {
              amount_param: number
              description_param?: string
              user_id_param: string
            }
            Returns: boolean
          }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_playlist_view: {
        Args: { p_playlist_id: string }
        Returns: undefined
      }
      increment_promotion_clicks: {
        Args: { promotion_id: string }
        Returns: undefined
      }
      increment_promotion_views: {
        Args: { promotion_id: string }
        Returns: undefined
      }
      increment_video_view: { Args: { p_video_id: string }; Returns: undefined }
      request_payout: {
        Args: { p_amount: number; p_details?: Json; p_method?: string }
        Returns: string
      }
      reward_video_play: { Args: { p_video_id: string }; Returns: boolean }
      send_video_gift: {
        Args: { p_gift_id: string; p_message?: string; p_video_id: string }
        Returns: boolean
      }
      settle_battle: { Args: { p_battle_id: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "creator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "creator", "user"],
    },
  },
} as const
