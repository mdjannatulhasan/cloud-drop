# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-02

### Breaking

- React components moved to `cloud-drop/react`. The main `cloud-drop` entry no longer imports React, so vanilla
  projects no longer need it installed. Change `import { CloudDrop } from 'cloud-drop'` to
  `import { CloudDrop } from 'cloud-drop/react'`.
- `CloudDropFile.abortController` was removed; use `cancelUpload(id)`.
- `useCloudDrop` no longer returns the unused `containerRef`.

### Added

- `method: 'PUT'` sends the raw file, and `endpoint` can be a function returning a URL per file, so presigned
  S3/R2/GCS URLs work.
- `autoUpload`, `fieldName`, `withCredentials` options in the core (`autoUpload` was React-only).
- `onChange` event, `browse()` method; `addFiles` and `browse` in the React hook and render props.
- Failed and cancelled uploads can be retried (Retry button in the default UI).
- `accept: ['*/*']` accepts everything.
- Keyboard access to the drop zone; progress bar and errors announced to screen readers.
- CommonJS build, `exports` map, UMD build for `<script>` tags, `cloud-drop/style.css`.
- Unit tests, CI, and an example upload server (`node examples/server.mjs`).

### Fixed

- File names and error messages were inserted into the page as HTML: a file named like
  `<img src=x onerror=...>.png` ran script in the page. They are now escaped.
- `require('cloud-drop')` failed: `main` pointed to a file that was not built.
- `import ... from 'cloud-drop/react'`, as shown in the README, did not resolve.
- The default UI was unstyled unless you found and imported the stylesheet; the styles are now added automatically.
- `<CloudDrop />` with the default UI rendered nothing.
- Event props on `<CloudDrop />` (`onComplete`, `onError`, ...) were never called.
- The React component lost its files and recreated the uploader on every render when `accept` was an inline array.
- `isUploading` in React could stay `true` after uploads finished.
- Cancelling an upload reported it as failed (`onError`, status `error`).
- After a cancel, uploading the same file again was aborted immediately.
- Files rejected by validation were reported with an empty file object and not shown in the UI.
- `multiple: false` still accepted several files.
- Picking the same file twice in a row did nothing.
- Lint crashed on a missing ESLint config name.

## [0.1.1] - 2025-09-01

- Package renamed from `clouddrop` to `cloud-drop`.

## [0.1.0] - 2025-09-01

- First release.
