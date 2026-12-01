# Xenco Music Streaming Platform - Technical Documentation
#best music
## Table of Contents

1. [Overview](#1-overview)
2. [Technology Stack](#2-technology-stack)
3. [Database Schema](#3-database-schema)
4. [Database Functions](#4-database-functions)
5. [Row-Level Security Policies](#5-row-level-security-policies)
6. [Application Architecture](#6-application-architecture)
7. [Feature Modules](#7-feature-modules)
8. [User Roles & Permissions](#8-user-roles--permissions)
9. [Coin Economy System](#9-coin-economy-system)
10. [API & Edge Functions](#10-api--edge-functions)
11. [Storage Buckets](#11-storage-buckets)

---

## 1. Overview

**Xenco** is a full-featured music streaming platform that enables:
- Music discovery and streaming
- Artist/creator profiles and content management
- In-app virtual currency (Xenco Coins) for supporting artists and promotions
- Social features (follows, likes, comments)
- Playlist and album management
- Admin moderation and analytics

---

## 2. Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite |
| UI Components | shadcn/ui, Radix UI, Tailwind CSS |
| State Management | React Context, TanStack React Query |
| Routing | React Router DOM v6 |
| Backend | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| Realtime | Supabase Realtime Subscriptions |
| Charts | Recharts |
| Animations | Framer Motion (via Tailwind Animate) |
| Forms | React Hook Form + Zod |

---

## 3. Database Schema

### 3.1 Core Tables

#### **profiles**
Stores user profile information (extends Supabase auth.users).

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | - | Primary key (matches auth.users.id) |
| username | text | Yes | - | Unique username |
| full_name | text | Yes | - | Display name |
| artist_name | text | Yes | - | Artist/stage name |
| bio | text | Yes | - | Biography |
| avatar_url | text | Yes | - | Profile picture URL |
| cover_image_url | text | Yes | - | Banner image URL |
| user_handle | text | Yes | - | @handle |
| label | text | Yes | - | Record label |
| hometown | text | Yes | - | Location |
| website_link | text | Yes | - | Personal website |
| instagram | text | Yes | - | Instagram handle |
| facebook | text | Yes | - | Facebook URL |
| youtube | text | Yes | - | YouTube channel |
| tiktok | text | Yes | - | TikTok handle |
| total_plays | integer | Yes | 0 | Aggregate play count |
| monthly_listeners | integer | Yes | 0 | Monthly unique listeners |
| created_at | timestamptz | No | now() | Record creation |
| updated_at | timestamptz | No | now() | Last update |

---

#### **songs**
Main table for music tracks.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner (FK → profiles.id) |
| title | text | No | - | Song title |
| artist | text | Yes | - | Artist name |
| album | text | Yes | - | Album name (legacy) |
| album_id | uuid | Yes | - | FK → albums.id |
| audio_url | text | Yes | - | Audio file URL |
| cover_url | text | Yes | - | Cover art URL |
| genre | text | Yes | - | Music genre |
| duration | integer | Yes | - | Duration in seconds |
| play_count | integer | Yes | 0 | Total plays |
| is_featured | boolean | Yes | false | Featured flag |
| created_at | timestamptz | Yes | now() | Created timestamp |
| updated_at | timestamptz | Yes | now() | Updated timestamp |

**Relationships:**
- `songs.user_id` → `profiles.id`
- `songs.album_id` → `albums.id`

---

#### **albums**
Music albums/collections.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner (FK → profiles.id) |
| title | text | No | - | Album title |
| description | text | Yes | - | Album description |
| cover_url | text | Yes | - | Cover art URL |
| genre | text | Yes | - | Music genre |
| release_date | timestamptz | Yes | - | Release date |
| play_count | integer | Yes | 0 | Aggregate plays |
| created_at | timestamptz | Yes | now() | Created timestamp |
| updated_at | timestamptz | Yes | now() | Updated timestamp |

---

#### **playlists**
User-created playlists.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Owner (FK → profiles.id) |
| name | text | No | - | Playlist name |
| description | text | Yes | - | Playlist description |
| cover_url | text | Yes | - | Cover image URL |
| is_public | boolean | Yes | true | Visibility flag |
| created_at | timestamptz | Yes | now() | Created timestamp |
| updated_at | timestamptz | Yes | now() | Updated timestamp |

---

#### **playlist_songs**
Junction table linking playlists to songs.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| playlist_id | uuid | No | - | FK → playlists.id |
| song_id | uuid | No | - | FK → songs.id |
| position | integer | No | - | Order in playlist |
| created_at | timestamptz | Yes | now() | Added timestamp |

---

### 3.2 Social Tables

#### **follows**
User follow relationships.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| follower_id | uuid | No | - |
| following_id | uuid | No | - |
| created_at | timestamptz | Yes | now() |

---

#### **likes**
Song likes.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| user_id | uuid | No | - |
| song_id | uuid | No | - |
| created_at | timestamptz | Yes | now() |

---

#### **comments**
Song comments (supports threading).

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| user_id | uuid | No | - |
| song_id | uuid | No | - |
| content | text | No | - |
| parent_comment_id | uuid | Yes | - |
| created_at | timestamptz | No | now() |
| updated_at | timestamptz | No | now() |

---

#### **comment_likes**
Likes on comments.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| user_id | uuid | No | - |
| comment_id | uuid | No | - |
| created_at | timestamptz | No | now() |

---

### 3.3 Analytics Tables

#### **plays**
Track individual play events.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| song_id | uuid | No | - | Song played |
| user_id | uuid | Yes | - | User who played |
| ip_address | inet | Yes | - | Client IP |
| duration_listened | integer | Yes | 0 | Seconds listened |
| created_at | timestamptz | No | now() | Play timestamp |

---

#### **downloads**
Track song downloads.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| user_id | uuid | No | - |
| song_id | uuid | No | - |
| created_at | timestamptz | No | now() |

---

### 3.4 Monetization Tables

#### **coin_balances**
User virtual currency balances.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Unique user reference |
| balance | numeric | No | 0.00 | Current balance |
| total_earned | numeric | No | 0.00 | Lifetime earnings |
| total_spent | numeric | No | 0.00 | Lifetime spending |
| created_at | timestamptz | Yes | now() | Created timestamp |
| updated_at | timestamptz | Yes | now() | Updated timestamp |

---

#### **coin_transactions**
Ledger of all coin movements.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | User involved |
| amount | numeric | No | - | Transaction amount |
| transaction_type | text | No | - | Type (earn_*, spend_*) |
| description | text | Yes | - | Human-readable note |
| related_user_id | uuid | Yes | - | Related user (for tips) |
| related_song_id | uuid | Yes | - | Related song |
| related_album_id | uuid | Yes | - | Related album |
| related_playlist_id | uuid | Yes | - | Related playlist |
| created_at | timestamptz | Yes | now() | Transaction timestamp |

**Transaction Types:**
- `earn_support` - Received support/tip
- `earn_stream` - Earned from streams
- `spend_support` - Sent support/tip
- `spend_promotion` - Paid for promotion

---

#### **supports**
Artist support/tip records.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| from_user_id | uuid | No | - |
| to_user_id | uuid | No | - |
| amount | numeric | No | - |
| message | text | Yes | - |
| song_id | uuid | Yes | - |
| album_id | uuid | Yes | - |
| playlist_id | uuid | Yes | - |
| created_at | timestamptz | Yes | now() |

---

#### **promotions**
Content promotion campaigns.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Creator |
| content_type | text | No | - | 'song', 'album', 'playlist' |
| content_id | uuid | No | - | Reference to content |
| duration_days | integer | No | - | Campaign length |
| coin_cost | numeric | No | - | Amount paid |
| status | text | Yes | 'active' | pending/active/rejected/expired |
| start_date | timestamptz | Yes | now() | Start time |
| end_date | timestamptz | No | - | End time |
| views | integer | Yes | 0 | View count |
| clicks | integer | Yes | 0 | Click count |
| created_at | timestamptz | Yes | now() | Created timestamp |

---

### 3.5 Moderation Tables

#### **reports**
Content/user reports.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| reporter_user_id | uuid | No | - |
| reported_content_type | text | No | - |
| reported_content_id | uuid | No | - |
| reason | text | No | - |
| description | text | Yes | - |
| status | text | Yes | 'pending' |
| admin_notes | text | Yes | - |
| resolved_by | uuid | Yes | - |
| resolved_at | timestamptz | Yes | - |
| created_at | timestamptz | Yes | now() |

---

#### **notifications**
User notifications.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Recipient |
| type | text | No | - | Notification type |
| message | text | No | - | Notification text |
| from_user_id | uuid | Yes | - | Sender (if applicable) |
| song_id | uuid | Yes | - | Related song |
| playlist_id | uuid | Yes | - | Related playlist |
| is_read | boolean | Yes | false | Read status |
| created_at | timestamptz | No | now() | Created timestamp |

**Notification Types:**
- `support` - Received support/tip
- `thank_you` - Thank you message
- `follow` - New follower
- `like` - Song liked
- `comment` - New comment
- `promotion` - Promotion update
- `system` - System notification

---

### 3.6 Authorization Tables

#### **user_roles**
Role assignments for users.

| Column | Type | Nullable | Default |
|--------|------|----------|---------|
| id | uuid | No | gen_random_uuid() |
| user_id | uuid | No | - |
| role | app_role | No | - |
| created_at | timestamptz | Yes | now() |

**app_role Enum:**
- `admin` - Platform administrator
- `creator` - Content creator
- `user` - Regular user

---

## 4. Database Functions

### 4.1 handle_new_user()
**Trigger:** `AFTER INSERT ON auth.users`

Automatically creates a profile record when a new user registers.

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, username, full_name)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'username',
    NEW.raw_user_meta_data ->> 'full_name'
  );
  RETURN NEW;
END;
$$;
```

---

### 4.2 update_updated_at_column()
**Trigger:** `BEFORE UPDATE` on various tables

Automatically updates the `updated_at` timestamp.

```sql
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

---

### 4.3 has_role()
**Purpose:** Check if a user has a specific role.

```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
```

---

### 4.4 add_coins_to_user()
**Purpose:** Add coins to a user's balance and create transaction record.

```sql
CREATE OR REPLACE FUNCTION public.add_coins_to_user(
  target_user_id uuid,
  coin_amount numeric,
  transaction_type_param text,
  related_user_id_param uuid DEFAULT NULL,
  related_song_id_param uuid DEFAULT NULL,
  related_album_id_param uuid DEFAULT NULL,
  related_playlist_id_param uuid DEFAULT NULL,
  description_param text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_balance NUMERIC;
  current_total_earned NUMERIC;
BEGIN
  -- Ensure balance record exists
  INSERT INTO coin_balances (user_id, balance, total_earned, total_spent)
  VALUES (target_user_id, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  -- Get and update balance
  SELECT balance, total_earned INTO current_balance, current_total_earned
  FROM coin_balances WHERE user_id = target_user_id;

  UPDATE coin_balances SET 
    balance = current_balance + coin_amount,
    total_earned = current_total_earned + coin_amount,
    updated_at = now()
  WHERE user_id = target_user_id;

  -- Create transaction record
  INSERT INTO coin_transactions (
    user_id, amount, transaction_type,
    related_user_id, related_song_id, related_album_id,
    related_playlist_id, description
  ) VALUES (
    target_user_id, coin_amount, transaction_type_param,
    related_user_id_param, related_song_id_param, related_album_id_param,
    related_playlist_id_param, description_param
  );

  RETURN TRUE;
END;
$$;
```

---

## 5. Row-Level Security Policies

### 5.1 Policy Overview by Table

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| profiles | Everyone | Own | Own | ✗ |
| songs | Everyone | Own | Own | Own |
| albums | Everyone | Own | Own | Own + Admin |
| playlists | Public/Own | Own | Own | Own |
| plays | Everyone | Everyone | ✗ | ✗ |
| likes | Everyone | Own | ✗ | Own |
| follows | Everyone | Own | ✗ | Own |
| comments | Everyone | Own | Own | Own |
| notifications | Own | System | Own | ✗ |
| coin_balances | Own + Admin | Own | Own | ✗ |
| coin_transactions | Own + Admin | System | ✗ | ✗ |
| supports | Own (sent/received) + Admin | Own | ✗ | ✗ |
| promotions | Own + Active + Admin | Own | Own + Admin | Admin |
| reports | Own + Admin | Own | Admin | Admin |
| user_roles | Own + Admin | Admin | Admin | Admin |

---

## 6. Application Architecture

### 6.1 Directory Structure

```
src/
├── components/           # Reusable UI components
│   ├── ui/              # shadcn/ui primitives
│   └── ...              # Feature components
├── contexts/            # React Context providers
│   ├── AudioContext.tsx # Audio playback state
│   └── AuthContext.tsx  # Authentication state
├── hooks/               # Custom React hooks
├── integrations/        # External service clients
│   └── supabase/        # Supabase client & types
├── lib/                 # Utility functions
├── pages/               # Route components
│   ├── admin/           # Admin portal pages
│   └── creator/         # Creator dashboard pages
└── assets/              # Static assets
```

### 6.2 Key Contexts

**AudioContext:**
- Global audio playback management
- Playlist queue
- Play count tracking (30-second threshold)
- Coin rewards for listening

**AuthContext:**
- User authentication state
- Login/logout/signup
- Session management

---

## 7. Feature Modules

### 7.1 User Features
- **Browse:** Discover music by genre, trending, featured
- **Search:** Full-text search across songs, albums, artists
- **Playlists:** Create, edit, share playlists
- **Downloads:** Track downloaded songs
- **Following:** Follow artists, see their updates
- **Comments:** Comment on songs with threading

### 7.2 Creator Features
- **Dashboard:** Overview of stats and earnings
- **Song Management:** Upload, edit, delete songs
- **Album Management:** Create and manage albums
- **Promotions:** Promote songs for featured placement
- **Supporters:** View supporters and send thank you messages
- **Coin History:** View earning and spending history

### 7.3 Admin Features
- **Dashboard:** Platform-wide statistics
- **User Management:** View, modify, ban users
- **Content Management:** Manage songs, albums, playlists
- **Reports:** Handle user reports
- **Promotions:** View all promotions
- **Coin Economy:** Monitor coin circulation

---

## 8. User Roles & Permissions

### 8.1 Role Hierarchy

| Role | Access Level |
|------|--------------|
| user | Basic platform access |
| creator | User + creator dashboard, content upload |
| admin | Full platform access, moderation tools |

### 8.2 Role Checks

Roles are checked via the `has_role()` database function and the `useAdminCheck` hook in React.

---

## 9. Coin Economy System

### 9.1 Earning Coins
- **Streaming:** Artists earn coins when their songs are played (30s+ threshold)
- **Support:** Receive tips from other users

### 9.2 Spending Coins
- **Support Artists:** Tip creators you enjoy
- **Promotions:** Pay to feature content

### 9.3 Promotion Pricing
| Duration | Cost |
|----------|------|
| 10 Hours | 5.00 coins |
| 24 Hours | 12.00 coins |
| 7 Days | 84.00 coins |
| 2 Weeks | 168.00 coins |
| 1 Month | 360.00 coins |

---

## 10. API & Edge Functions

### 10.1 send-promotion-email
**Path:** `/functions/v1/send-promotion-email`
**Method:** POST

Sends email notifications for promotion status changes.

**Request Body:**
```json
{
  "userId": "uuid",
  "promotionId": "uuid",
  "songTitle": "string",
  "songCover": "string",
  "status": "approved" | "rejected"
}
```

---

## 11. Storage Buckets

| Bucket | Public | Purpose |
|--------|--------|---------|
| profile-images | Yes | User avatars |
| cover-images | Yes | Profile banners |
| song-covers | Yes | Song/album artwork |
| audio-files | Yes | Music audio files |

---

## Entity Relationship Diagram

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     profiles    │     │      songs      │     │     albums      │
├─────────────────┤     ├─────────────────┤     ├─────────────────┤
│ id (PK)         │◄────│ user_id (FK)    │     │ id (PK)         │
│ username        │     │ id (PK)         │────►│ user_id (FK)    │
│ full_name       │     │ title           │     │ title           │
│ artist_name     │     │ album_id (FK)───┼────►│ cover_url       │
│ avatar_url      │     │ audio_url       │     │ genre           │
│ bio             │     │ cover_url       │     │ release_date    │
└────────┬────────┘     │ genre           │     └─────────────────┘
         │              │ play_count      │
         │              │ is_featured     │
         │              └────────┬────────┘
         │                       │
         │              ┌────────▼────────┐     ┌─────────────────┐
         │              │      plays      │     │      likes      │
         │              ├─────────────────┤     ├─────────────────┤
         ├─────────────►│ song_id (FK)    │     │ user_id (FK)    │
         │              │ user_id (FK)    │     │ song_id (FK)    │
         │              │ duration_listened│     └─────────────────┘
         │              └─────────────────┘
         │
         │              ┌─────────────────┐     ┌─────────────────┐
         │              │    playlists    │     │ playlist_songs  │
         │              ├─────────────────┤     ├─────────────────┤
         ├─────────────►│ user_id (FK)    │◄────│ playlist_id (FK)│
         │              │ id (PK)         │     │ song_id (FK)    │
         │              │ name            │     │ position        │
         │              │ is_public       │     └─────────────────┘
         │              └─────────────────┘
         │
         │              ┌─────────────────┐     ┌─────────────────┐
         │              │   coin_balances │     │coin_transactions│
         │              ├─────────────────┤     ├─────────────────┤
         ├─────────────►│ user_id (FK)    │     │ user_id (FK)    │
         │              │ balance         │     │ amount          │
         │              │ total_earned    │     │ transaction_type│
         │              │ total_spent     │     │ related_song_id │
         │              └─────────────────┘     └─────────────────┘
         │
         │              ┌─────────────────┐     ┌─────────────────┐
         │              │    supports     │     │   promotions    │
         │              ├─────────────────┤     ├─────────────────┤
         ├─────────────►│ from_user_id    │     │ user_id (FK)    │
         │              │ to_user_id      │     │ content_id      │
         │              │ amount          │     │ content_type    │
         │              │ message         │     │ coin_cost       │
         │              │ song_id (FK)    │     │ status          │
         │              └─────────────────┘     │ duration_days   │
         │                                      └─────────────────┘
         │
         │              ┌─────────────────┐     ┌─────────────────┐
         │              │     follows     │     │   user_roles    │
         │              ├─────────────────┤     ├─────────────────┤
         ├─────────────►│ follower_id     │     │ user_id (FK)    │
         └─────────────►│ following_id    │     │ role (enum)     │
                        └─────────────────┘     └─────────────────┘
```

---

## Appendix A: CHECK Constraints

### notifications.type
```sql
CHECK (type IN ('support', 'thank_you', 'follow', 'like', 'comment', 'promotion', 'system'))
```

### promotions.status
```sql
CHECK (status IN ('pending', 'active', 'rejected', 'expired'))
```

---

## Appendix B: Indexes

Recommended indexes for performance:
- `songs(user_id)`
- `songs(album_id)`
- `plays(song_id, created_at)`
- `likes(song_id)`
- `follows(follower_id, following_id)`
- `coin_transactions(user_id, created_at)`
- `notifications(user_id, is_read)`

---

*Document Version: 1.0*
*Generated: January 2026*
*Platform: Xenco Music Streaming*
