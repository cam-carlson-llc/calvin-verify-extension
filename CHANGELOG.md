# Changelog

All notable changes to the CalvinVerify browser extension are listed here. Versions follow [Semantic Versioning](https://semver.org).

## [0.5.0] - 2026-12-31

### Added

- **Check this page** checks the images that have loaded on the open page and lists the ones with a signed record. It runs only when you press it.
- **Recent checks** keeps your last 20 results on your device, without the files, until you clear them. Checks in Incognito windows aren't added.
- **Copy summary** and **Save report** let you keep or share a result.
- **Allowed sites** lists the sites you gave access to, so you can remove them.
- A missing record now comes with common reasons for it.

### Changed

- The toolbar icon opens the panel but no longer closes it.

### Fixed

- A download that never ends now stops at the size limit, or when you start another check.

### Security

- A web page can no longer use made-up clicks to choose which image is checked.

## [0.3.0] - 2026-12-30

First version with public source code.

- Right-click an image, video or audio player and choose **Check with CalvinVerify** to see its signed content record in a side panel.
- Drop media or files onto the side panel to check them.
- When the copy on a page has no signed record, a larger version that the page offers is checked too.
