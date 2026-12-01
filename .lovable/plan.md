# Implementation Plan

Delivered in three batches. I'll ship batch 1, verify, then move to batch 2 and 3. This keeps risk contained and lets you review each area before the next lands.

---

## Batch 1 — Creator Studio ownership of all content edits

Goal: Profile page becomes read-only for creator content. All create/edit/delete/rename actions live in Creator Studio, with clear separation between reels, shorts, and full Lib-Tube videos.

**Profile page changes**
- Remove inline edit / delete / rename controls for songs, albums, playlists, reels, shorts, and full videos on `src/pages/Profile.tsx` and `src/components/ProfileSections.tsx`.
- When the viewer is the profile owner, replace those inline actions with a single "Manage in Creator Studio" button on each section header that routes to the matching Creator Studio tab.
- Keep public actions (play, like, share, follow) untouched.

**Creator Studio changes**
- Split `src/pages/creator/CreatorSongs.tsx` list into three clear tabs / sub-pages: **Full videos**, **Shorts**, **Reels** (new file `CreatorVideos.tsx` if needed, or tabs within existing page — will pick whichever matches the current file layout after reading).
- Each tab shows only its content type and exposes: rename (title/description), edit metadata, replace thumbnail, delete.
- Add matching entries to `CreatorLayout.tsx` sidebar.
- Confirm album and playlist management already live in `CreatorAlbums.tsx` / `CreatorPlaylists.tsx`; add any missing edit/delete affordances.

---

## Batch 2 — Media, thumbnails, comments, charts split

**Auto first-frame thumbnails**
- `src/lib/videoThumbnail.ts` already has `captureFirstFrame`. Wire it into every upload path that currently allows submitting without a thumbnail: `UploadModal.tsx`, `LibTubeUpload.tsx`, and the reels upload flow. If the user leaves the thumbnail empty, capture the first frame client-side and upload it to storage before insert.

**Charts page — split Lib-Tube vs Shorts**
- In `src/pages/Charts.tsx`, filter the existing "Top Lib-Tube" section to `is_short = false` (or equivalent field — will confirm from `songs`/`videos` schema) and add a new **Top Shorts** section below it.

**Shorts vs Lib-Tube comments**
- On the shorts play page (`LibTubeShorts.tsx`), scope `CommentSection` to a distinct `content_type` (e.g. `'short'`) so shorts comments don't share the row set with the full-video page (`LibTubeVideo.tsx`, `content_type: 'video'`). Requires a small migration if `comments` currently keys only on `song_id`/`video_id` — will confirm schema first and add a `content_type` column + index if needed.

---

## Batch 3 — Rooms cover, Lib-Tube search, unified notifications

**Listening room cover photo**
- Add `cover_url` column to the rooms table (migration).
- Add cover upload on room creation modal and an editable cover in the room settings sheet (owner-only). Uses existing storage bucket pattern.
- Display cover on room cards and room detail header.

**Lib-Tube homepage search**
- Wire the existing search input on `src/pages/LibTube.tsx` to `useUnifiedSearch` (already present in codebase) and filter the visible video grid by title/creator.

**Unified notifications**
- Audit `NotificationDropdown.tsx`, `Notifications.tsx`, and `useRealtimeSupportNotifications.tsx` so all three read from the same `notifications` table with the same query shape and same channel name. Remove any duplicate/legacy notification source. Nav bell count and `/notifications` page will always match.

---

## Technical notes

- Schema touches (Batch 2 & 3): a `content_type` column on `comments` if not present, and `cover_url` on the rooms table. Both go through migration tool with GRANT + RLS.
- No design system changes — reuses existing tokens, glass cards, and Creator Studio layout.
- I'll read the relevant files at the start of each batch rather than all upfront, so edits stay accurate to current code.

Reply to approve and I'll start Batch 1.
