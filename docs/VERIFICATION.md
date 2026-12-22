# Local verification

The Windows release was cloned from a local Git bundle under the desktop user's account. No remote is configured. Suggested public repository name is business-automation-lab. Publication is pending a separate decision.

## Checks

- Windows, Node 24.19.0, clean clone at 6d6684f. All 18 tests passed with node --test. The runtime has no third-party package dependencies.
- Ubuntu under WSL 2, Node 22.22.1, clean temporary clone at 7da9165. All 18 tests passed. The CLI server returned both API snapshots over loopback. Node 22 reported an experimental SQLite warning. Later changes were documentation, images and line endings.
- Local Chrome via Playwright 1.62.1. Desktop flow at 1280 pixels, narrow viewport checks at 360 pixels. Both tabs fit. This checks layout in Chrome, not physical phones. Existing local Playwright was used. The optional npm install command and a remote server or SSH tunnel were not tested. No Docker environment was available.
- SQLite test closed and reopened a file database. The failed write, processed event IDs and booking draft survived. Two writes using one version produced one success and one conflict. A reset left the other workflow intact.
- Simulated failures include a failed CRM write and an interrupted tab switch. A browser regression test reproduced stale controls after failed navigation. The fix removes them before the next page loads. The browser test also checks replay and failure banner colors, the post-retry label, approval, capacity controls and message eligibility.
- Eight actual browser screenshots and one 32-second GIF made from those screenshots. The GIF is a timed sequence of states. It has no audio.
- Source and Git history review covered tracked paths, authors, local paths, private identifiers, credential patterns and screenshot contents. Only synthetic examples, generic local author metadata and an example SSH destination were found. No credentials, real customer files, user-specific paths, external connectors or inherited project history were identified. This is a scoped review, not a security certification.

## Recheck

Run the README commands and inspect git status --short and git remote -v. Expect empty output for both in a clean local delivery. Browser capture mode intentionally replaces the screenshot files. Use the default mode for verification.
