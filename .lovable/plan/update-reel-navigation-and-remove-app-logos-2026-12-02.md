# Update reel navigation and remove app logos

Make the reel page’s search field replace its top navigation, prevent the upload action from covering reel controls, and remove app-logo images from the app’s visible pages.

## What will change
- Remove the shared app logo from the standard navigation, login screen, and splash screen while preserving navigation controls and page titles.
- Remove the standard top navigation from the reel page and place its search field at the top as the page header.
- Move the existing upload action beside the reel search field so it no longer covers reel controls. A separate download button is not included unless the user clarifies that request.

## Technical details
- Update the shared navigation and the affected page headers only; preserve existing reel search, upload, and bottom navigation behavior.
- No data or account behavior changes.
