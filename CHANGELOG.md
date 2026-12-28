# Changelog

## [1.2.1] - 2026-12-28
### Fixed
- Sidebar open button now works on the first click — previously failed due to a MV3 service worker race condition where the background worker was not yet awake to receive the message

## [1.2.0] - 2024-12-24
### Added
- Side panel support — open PocketClip as a persistent sidebar
- Edit items inline by double-clicking
- Horizontal scroll on list items with floating action buttons
- Sticky portfolio footer link
- localStorage → chrome.storage.local migration for data persistence
- MIT License and open source setup

### Changed
- Redesigned UI with clean minimal purple theme
- Switched to chrome.storage.local for cross-view data sync
- Improved copy button with green confirmation feedback
- Restructured project into src/ and assets/ folders

### Fixed
- CSP violation from inline onclick handlers
- Extension icon not showing in chrome://extensions

## [1.1.0] - 2025-01-10
### Added
- Copy and delete functionality for list items

### Changed
- UI improvements

## [1.0.0] - 2024-02-26
### Added
- Initial release
- Save tab URLs
- Save text snippets
- Delete all items
