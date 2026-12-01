# Remove selected app features

Remove the requested daily coin claim, Lib-Tube, listening rooms, and collaboration features from the app’s user-facing experience.

## What will change
- Remove the daily coin reward card from Home without changing the wallet or creator coin features.
- Remove Lib-Tube video, upload, and Shorts pages and their links, including video/Shorts displays in profiles, charts, leaderboards, and saved-video pages.
- Remove room and collaboration pages and links from Home, desktop/mobile navigation, and Creator Social; keep unrelated creator social tools such as Battles, Stories, Feed, and Fan Club.
- Keep general feed/story video posts and reels, treating “video and shorts” as the Lib-Tube video and Shorts features.

## Technical details
- Remove affected route imports and route declarations, feature-only navigation entries, and page-specific data/UI code.
- Do not delete stored user content or alter database schemas.
