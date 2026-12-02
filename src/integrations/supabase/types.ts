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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      activity_feed: {
        Row: {
          activity_type: string
          content: Json | null
          created_at: string
          id: string
          related_album_id: string | null
          related_playlist_id: string | null
          related_song_id: string | null
          related_user_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          content?: Json | null
          created_at?: string
          id?: string
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          user_id: string
        }
        Update: {
          activity_type?: string
          content?: Json | null
          created_at?: string
          id?: string
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_feed_related_album_id_fkey"
            columns: ["related_album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_feed_related_playlist_id_fkey"
            columns: ["related_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_feed_related_song_id_fkey"
            columns: ["related_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_feed_related_user_id_fkey"
            columns: ["related_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_feed_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      albums: {
        Row: {
          cover_url: string | null
          created_at: string | null
          description: string | null
          genre: string | null
          id: string
          is_published: boolean
          play_count: number | null
          release_date: string | null
          scheduled_at: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          is_published?: boolean
          play_count?: number | null
          release_date?: string | null
          scheduled_at?: string | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          is_published?: boolean
          play_count?: number | null
          release_date?: string | null
          scheduled_at?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "albums_user_id_fkey"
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
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "battle_votes_battle_id_fkey"
            columns: ["battle_id"]
            isOneToOne: false
            referencedRelation: "battles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_votes_voted_song_id_fkey"
            columns: ["voted_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      battles: {
        Row: {
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          is_settled: boolean
          prize_pool: number
          song_a_id: string
          song_a_votes: number
          song_b_id: string
          song_b_votes: number
          starts_at: string
          status: string
          vote_cost: number
          winner_song_id: string | null
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          is_settled?: boolean
          prize_pool?: number
          song_a_id: string
          song_a_votes?: number
          song_b_id: string
          song_b_votes?: number
          starts_at?: string
          status?: string
          vote_cost?: number
          winner_song_id?: string | null
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          is_settled?: boolean
          prize_pool?: number
          song_a_id?: string
          song_a_votes?: number
          song_b_id?: string
          song_b_votes?: number
          starts_at?: string
          status?: string
          vote_cost?: number
          winner_song_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "battles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battles_song_a_id_fkey"
            columns: ["song_a_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battles_song_b_id_fkey"
            columns: ["song_b_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battles_winner_song_id_fkey"
            columns: ["winner_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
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
          created_at: string | null
          id: string
          total_earned: number
          total_spent: number
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string | null
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string | null
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          related_album_id: string | null
          related_playlist_id: string | null
          related_song_id: string | null
          related_user_id: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          related_album_id?: string | null
          related_playlist_id?: string | null
          related_song_id?: string | null
          related_user_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_related_album_id_fkey"
            columns: ["related_album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coin_transactions_related_playlist_id_fkey"
            columns: ["related_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coin_transactions_related_song_id_fkey"
            columns: ["related_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      collaboration_responses: {
        Row: {
          collaboration_id: string
          created_at: string
          id: string
          message: string | null
          responder_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          collaboration_id: string
          created_at?: string
          id?: string
          message?: string | null
          responder_id: string
          status?: string
        }
        Update: {
          collaboration_id?: string
          created_at?: string
          id?: string
          message?: string | null
          responder_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "collaboration_responses_collaboration_id_fkey"
            columns: ["collaboration_id"]
            isOneToOne: false
            referencedRelation: "collaborations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collaboration_responses_responder_id_fkey"
            columns: ["responder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      collaborations: {
        Row: {
          collab_type: string
          created_at: string
          creator_id: string
          demo_song_name: string | null
          demo_song_url: string | null
          description: string | null
          genre: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collab_type?: string
          created_at?: string
          creator_id: string
          demo_song_name?: string | null
          demo_song_url?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          collab_type?: string
          created_at?: string
          creator_id?: string
          demo_song_name?: string | null
          demo_song_url?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collaborations_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
            foreignKeyName: "comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_comments_song_id"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_comments_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_verifications: {
        Row: {
          created_at: string
          full_legal_name: string
          id: string
          id_document_url: string | null
          national_id_number: string
          phone: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_url: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_legal_name: string
          id?: string
          id_document_url?: string | null
          national_id_number: string
          phone: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_legal_name?: string
          id?: string
          id_document_url?: string | null
          national_id_number?: string
          phone?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_rewards: {
        Row: {
          current_streak: number
          last_claimed_date: string | null
          longest_streak: number
          total_claims: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          last_claimed_date?: string | null
          longest_streak?: number
          total_claims?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_claimed_date?: string | null
          longest_streak?: number
          total_claims?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discover_cards: {
        Row: {
          created_at: string
          description: string | null
          emoji: string
          id: string
          is_active: boolean
          link_path: string
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          is_active?: boolean
          link_path: string
          position?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          is_active?: boolean
          link_path?: string
          position?: number
          title?: string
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
        ComputedFields: never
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
            foreignKeyName: "fk_downloads_song_id"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_downloads_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_event_deliveries: {
        Row: {
          created_at: string
          event_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      fan_club_members: {
        Row: {
          coins_paid: number
          fan_club_id: string
          id: string
          joined_at: string
          tier: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_paid?: number
          fan_club_id: string
          id?: string
          joined_at?: string
          tier?: string
          user_id: string
        }
        Update: {
          coins_paid?: number
          fan_club_id?: string
          id?: string
          joined_at?: string
          tier?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_club_members_fan_club_id_fkey"
            columns: ["fan_club_id"]
            isOneToOne: false
            referencedRelation: "fan_clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fan_club_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_clubs: {
        Row: {
          artist_id: string
          bronze_perks: string[] | null
          bronze_price: number
          created_at: string
          description: string | null
          gold_perks: string[] | null
          gold_price: number
          id: string
          name: string
          silver_perks: string[] | null
          silver_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          bronze_perks?: string[] | null
          bronze_price?: number
          created_at?: string
          description?: string | null
          gold_perks?: string[] | null
          gold_price?: number
          id?: string
          name: string
          silver_perks?: string[] | null
          silver_price?: number
          updated_at?: string
        }
        Update: {
          artist_id?: string
          bronze_perks?: string[] | null
          bronze_price?: number
          created_at?: string
          description?: string | null
          gold_perks?: string[] | null
          gold_price?: number
          id?: string
          name?: string
          silver_perks?: string[] | null
          silver_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_clubs_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_catalog: {
        Row: {
          created_at: string
          emoji: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          position: number
          price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          position?: number
          price: number
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          position?: number
          price?: number
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string | null
          id: string
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          song_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listen_history: {
        Row: {
          duration_listened: number | null
          id: string
          listened_at: string
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duration_listened?: number | null
          id?: string
          listened_at?: string
          song_id: string
          user_id: string
        }
        Update: {
          duration_listened?: number | null
          id?: string
          listened_at?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_listen_history_song_id"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_listen_history_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listening_rooms: {
        Row: {
          cover_url: string | null
          created_at: string
          current_song_id: string | null
          ends_at: string | null
          host_id: string
          id: string
          is_active: boolean
          is_public: boolean
          max_participants: number
          name: string
          participant_count: number
          started_at: string | null
          starts_at: string | null
          ticket_price: number
          tickets_settled: boolean
          tip_goal_amount: number
          tip_goal_current: number
          tip_goal_title: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          current_song_id?: string | null
          ends_at?: string | null
          host_id: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          max_participants?: number
          name: string
          participant_count?: number
          started_at?: string | null
          starts_at?: string | null
          ticket_price?: number
          tickets_settled?: boolean
          tip_goal_amount?: number
          tip_goal_current?: number
          tip_goal_title?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          current_song_id?: string | null
          ends_at?: string | null
          host_id?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          max_participants?: number
          name?: string
          participant_count?: number
          started_at?: string | null
          starts_at?: string | null
          ticket_price?: number
          tickets_settled?: boolean
          tip_goal_amount?: number
          tip_goal_current?: number
          tip_goal_title?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listening_rooms_current_song_id_fkey"
            columns: ["current_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listening_rooms_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          content_id: string | null
          content_type: string | null
          created_at: string
          from_user_id: string | null
          id: string
          is_read: boolean | null
          message: string
          playlist_id: string | null
          song_id: string | null
          title: string | null
          type: string
          user_id: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          from_user_id?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          playlist_id?: string | null
          song_id?: string | null
          title?: string | null
          type: string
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
          is_read?: boolean | null
          message?: string
          playlist_id?: string | null
          song_id?: string | null
          title?: string | null
          type?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_notifications_from_user_id"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_notifications_playlist_id"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_notifications_song_id"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_notifications_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          account_name: string
          account_number: string
          admin_notes: string | null
          amount: number
          created_at: string
          id: string
          method: string
          processed_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          admin_notes?: string | null
          amount: number
          created_at?: string
          id?: string
          method: string
          processed_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          processed_at?: string | null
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
          invited_by: string | null
          playlist_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          playlist_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          playlist_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_collaborators_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_songs: {
        Row: {
          created_at: string | null
          id: string
          playlist_id: string
          position: number
          song_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          playlist_id: string
          position: number
          song_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          playlist_id?: string
          position?: number
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_songs_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_songs_song_id_fkey"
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
          created_at: string | null
          description: string | null
          id: string
          is_collaborative: boolean
          is_public: boolean | null
          name: string
          updated_at: string | null
          user_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_collaborative?: boolean
          is_public?: boolean | null
          name: string
          updated_at?: string | null
          user_id: string
          view_count?: number
        }
        Update: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_collaborative?: boolean
          is_public?: boolean | null
          name?: string
          updated_at?: string | null
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plays: {
        Row: {
          created_at: string
          duration_listened: number | null
          id: string
          reel_id: string | null
          song_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_listened?: number | null
          id?: string
          reel_id?: string | null
          song_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          duration_listened?: number | null
          id?: string
          reel_id?: string | null
          song_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_plays_song_id"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_plays_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plays_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "video_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          artist_name: string | null
          avatar_url: string | null
          bio: string | null
          cover_image_url: string | null
          created_at: string
          facebook: string | null
          favorite_genres: string[]
          full_name: string | null
          hometown: string | null
          id: string
          instagram: string | null
          is_verified: boolean
          label: string | null
          monthly_listeners: number | null
          onboarding_completed: boolean
          preferred_languages: string[]
          tiktok: string | null
          total_plays: number | null
          updated_at: string
          user_handle: string | null
          username: string | null
          website_link: string | null
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          artist_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          cover_image_url?: string | null
          created_at?: string
          facebook?: string | null
          favorite_genres?: string[]
          full_name?: string | null
          hometown?: string | null
          id: string
          instagram?: string | null
          is_verified?: boolean
          label?: string | null
          monthly_listeners?: number | null
          onboarding_completed?: boolean
          preferred_languages?: string[]
          tiktok?: string | null
          total_plays?: number | null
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
          cover_image_url?: string | null
          created_at?: string
          facebook?: string | null
          favorite_genres?: string[]
          full_name?: string | null
          hometown?: string | null
          id?: string
          instagram?: string | null
          is_verified?: boolean
          label?: string | null
          monthly_listeners?: number | null
          onboarding_completed?: boolean
          preferred_languages?: string[]
          tiktok?: string | null
          total_plays?: number | null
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
          clicks: number | null
          coin_cost: number
          content_id: string
          content_type: string
          created_at: string | null
          duration_days: number
          end_date: string
          id: string
          start_date: string | null
          status: string | null
          user_id: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          clicks?: number | null
          coin_cost: number
          content_id: string
          content_type: string
          created_at?: string | null
          duration_days: number
          end_date: string
          id?: string
          start_date?: string | null
          status?: string | null
          user_id: string
          views?: number | null
        }
        Update: {
          clicks?: number | null
          coin_cost?: number
          content_id?: string
          content_type?: string
          created_at?: string | null
          duration_days?: number
          end_date?: string
          id?: string
          start_date?: string | null
          status?: string | null
          user_id?: string
          views?: number | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          admin_notes: string | null
          created_at: string | null
          description: string | null
          id: string
          reason: string
          reported_content_id: string
          reported_content_type: string
          reporter_user_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          reason: string
          reported_content_id: string
          reported_content_type: string
          reporter_user_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          reason?: string
          reported_content_id?: string
          reported_content_type?: string
          reporter_user_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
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
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "room_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "listening_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_participants: {
        Row: {
          id: string
          joined_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "listening_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_tickets: {
        Row: {
          amount_paid: number
          created_at: string
          id: string
          refunded: boolean
          refunded_at: string | null
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          created_at?: string
          id?: string
          refunded?: boolean
          refunded_at?: string | null
          room_id: string
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          id?: string
          refunded?: boolean
          refunded_at?: string | null
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_tickets_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "listening_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_tips: {
        Row: {
          amount: number
          created_at: string
          host_id: string
          id: string
          message: string | null
          room_id: string
          tipper_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          host_id: string
          id?: string
          message?: string | null
          room_id: string
          tipper_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          host_id?: string
          id?: string
          message?: string | null
          room_id?: string
          tipper_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_tips_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "listening_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      song_collaborators: {
        Row: {
          id: string
          invited_at: string
          invited_by: string
          responded_at: string | null
          song_id: string
          split_percent: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invited_at?: string
          invited_by: string
          responded_at?: string | null
          song_id: string
          split_percent: number
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          invited_at?: string
          invited_by?: string
          responded_at?: string | null
          song_id?: string
          split_percent?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_collaborators_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      songs: {
        Row: {
          album: string | null
          album_id: string | null
          artist: string | null
          audio_url: string | null
          cover_url: string | null
          created_at: string | null
          duration: number | null
          genre: string | null
          id: string
          is_featured: boolean | null
          is_published: boolean
          play_count: number | null
          scheduled_at: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          album_id?: string | null
          artist?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string | null
          duration?: number | null
          genre?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean
          play_count?: number | null
          scheduled_at?: string | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          album?: string | null
          album_id?: string | null
          artist?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string | null
          duration?: number | null
          genre?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean
          play_count?: number | null
          scheduled_at?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "songs_user_id_fkey"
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
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "stories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supports: {
        Row: {
          album_id: string | null
          amount: number
          created_at: string | null
          from_user_id: string
          id: string
          message: string | null
          playlist_id: string | null
          song_id: string | null
          to_user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          amount: number
          created_at?: string | null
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
          created_at?: string | null
          from_user_id?: string
          id?: string
          message?: string | null
          playlist_id?: string | null
          song_id?: string | null
          to_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supports_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supports_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supports_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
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
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "video_bookmarks_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "video_posts"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
            foreignKeyName: "video_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "video_comments"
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
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "video_dislikes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "video_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      video_gifts: {
        Row: {
          amount: number
          created_at: string
          gift_id: string
          id: string
          message: string | null
          recipient_id: string
          sender_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          gift_id: string
          id?: string
          message?: string | null
          recipient_id: string
          sender_id: string
          video_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          gift_id?: string
          id?: string
          message?: string | null
          recipient_id?: string
          sender_id?: string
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
        ComputedFields: never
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
          coins_awarded: number
          creator_id: string
          id: string
          reward_date: string
          updated_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          coins_awarded?: number
          creator_id: string
          id?: string
          reward_date?: string
          updated_at?: string
          viewer_id: string
        }
        Update: {
          coins_awarded?: number
          creator_id?: string
          id?: string
          reward_date?: string
          updated_at?: string
          viewer_id?: string
        }
        Relationships: []
      }
      video_posts: {
        Row: {
          age_restricted: boolean
          allow_comments: boolean
          allow_downloads: boolean
          audio_song_id: string | null
          caption: string | null
          category: string | null
          coins_earned: number
          comment_count: number
          created_at: string
          description: string | null
          dislike_count: number
          duration: number
          gift_count: number
          id: string
          is_libtube: boolean
          is_short: boolean
          language: string | null
          like_count: number
          monetization_ads: boolean
          monetization_tips: boolean
          notify_subscribers: boolean
          scheduled_at: string | null
          song_volume: number
          status: string
          tags: string[]
          thumbnail_url: string | null
          title: string | null
          user_id: string
          video_url: string
          video_volume: number
          view_count: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          age_restricted?: boolean
          allow_comments?: boolean
          allow_downloads?: boolean
          audio_song_id?: string | null
          caption?: string | null
          category?: string | null
          coins_earned?: number
          comment_count?: number
          created_at?: string
          description?: string | null
          dislike_count?: number
          duration?: number
          gift_count?: number
          id?: string
          is_libtube?: boolean
          is_short?: boolean
          language?: string | null
          like_count?: number
          monetization_ads?: boolean
          monetization_tips?: boolean
          notify_subscribers?: boolean
          scheduled_at?: string | null
          song_volume?: number
          status?: string
          tags?: string[]
          thumbnail_url?: string | null
          title?: string | null
          user_id: string
          video_url: string
          video_volume?: number
          view_count?: number
          visibility?: string
        }
        Update: {
          age_restricted?: boolean
          allow_comments?: boolean
          allow_downloads?: boolean
          audio_song_id?: string | null
          caption?: string | null
          category?: string | null
          coins_earned?: number
          comment_count?: number
          created_at?: string
          description?: string | null
          dislike_count?: number
          duration?: number
          gift_count?: number
          id?: string
          is_libtube?: boolean
          is_short?: boolean
          language?: string | null
          like_count?: number
          monetization_ads?: boolean
          monetization_tips?: boolean
          notify_subscribers?: boolean
          scheduled_at?: string | null
          song_volume?: number
          status?: string
          tags?: string[]
          thumbnail_url?: string | null
          title?: string | null
          user_id?: string
          video_url?: string
          video_volume?: number
          view_count?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_posts_audio_song_id_fkey"
            columns: ["audio_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_coins_to_user: {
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
      cancel_ticketed_room: { Args: { p_room_id: string }; Returns: number }
      cast_battle_vote: {
        Args: { p_battle_id: string; p_voted_song_id: string }
        Returns: boolean
      }
      claim_daily_reward: { Args: Record<PropertyKey, never>; Returns: Json }
      cleanup_old_video_posts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      deduct_coins_from_user: {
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
      distribute_song_coins: {
        Args: {
          p_amount: number
          p_related_user?: string
          p_song_id: string
          p_type: string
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
      invite_song_collaborator: {
        Args: { p_song_id: string; p_split_percent: number; p_username: string }
        Returns: string
      }
      is_verified_creator: { Args: { _user_id: string }; Returns: boolean }
      publish_scheduled_releases: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      purchase_room_ticket: { Args: { p_room_id: string }; Returns: boolean }
      record_song_play: { Args: { p_song_id: string }; Returns: boolean }
      request_payout: {
        Args: {
          p_account_name: string
          p_account_number: string
          p_amount: number
          p_method: string
        }
        Returns: string
      }
      respond_song_collaboration: {
        Args: { p_accept: boolean; p_id: string }
        Returns: boolean
      }
      reward_video_play: { Args: { p_video_id: string }; Returns: boolean }
      send_video_gift: {
        Args: { p_gift_id: string; p_message?: string; p_video_id: string }
        Returns: boolean
      }
      settle_battle: { Args: { p_battle_id: string }; Returns: boolean }
      start_ticketed_room: { Args: { p_room_id: string }; Returns: boolean }
      tip_room_host: {
        Args: { p_amount: number; p_message?: string; p_room_id: string }
        Returns: boolean
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
