# Fix playback, reels, counts, and mobile screens

## What will change

- Make song comments visible on the song page and surface fetch errors instead of silently showing an empty list.
- Redesign Login and Top Charts for a more polished, touch-first mobile experience while keeping the existing account flows, chart data, search, and filters.
- Keep reels available until their creator deletes them; remove the 24-hour feed cutoff and hourly deletion, enforce a 60-second and 50-MB upload maximum, and show public reels on profile pages with playback previews.
- Show play totals beside songs in album and playlist views, show the album total, and keep playlist visit counts in sync after a visit.
- Keep the profile, notification, and theme controls grouped in the same right-hand corner on pages using the shared top bar.
- Explain that the profile’s “Listeners” number currently reads a stored `monthly_listeners` value; this app does not calculate monthly unique listeners today.

## Technical details

- Add a small shared reel-validation helper and focused tests for the exact 60-second and 50-MB boundaries.
- Use a Supabase migration to stop the scheduled cleanup from deleting reels, reject reel rows longer than 60 seconds, and add an atomic, authenticated song-play counter so listener playback can update protected song/album totals safely.
- Set the existing public `videos` bucket limit to 50 MB. This bucket is shared by the app’s video uploads; existing files are not changed or removed.
- Load only published, public non-Lib-Tube reels in profile sections; retain the app’s existing public/private visibility rules.
- Keep all visual styling on the existing theme tokens and preserve responsive behavior for desktop and mobile.

## Validation

- Run focused reel-limit tests and verify the build output.
- Check the login, charts, song comments, album/playlist counts, profile reels, and shared navigation in the preview.
- Confirm the scheduled reel cleanup no longer removes posts and the storage bucket enforces the requested upload cap.