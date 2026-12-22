# Two workflows for a local sales demonstration
A visitor chooses a Russian-language walkthrough and applies a synthetic event. The screen shows what changed, why, and an audit trail. No credentials or external services. Simulate a CRM failure explicitly and recover it. In the calendar, constrain offers to actual free places and separate consent checks from template approval. No sends.
Use pure synchronous workflow transitions, a loopback Node HTTP server and one SQLite snapshot per workflow. Persist the snapshot and its audit entries together. Use a version check for stale tabs. Reset starts a fresh scenario. Serve a small responsive HTML/CSS/JS interface without a build tool. One operator per local instance. English documentation and screenshots. Price monitoring and content/document workflows are future work.

## Outcome-first portfolio view

Show a single decision on a deep green field and a chronological record beside it, newest first. Show the real task number and distinguish a duplicate event from a new follow-up. Keep the pending retry reachable even if another case runs. The calendar uses a row of seats to explain capacity and a separate count for discounted bookings. The active offer locks its terms. Show details and alternate actions below the main flow.

Stack the result, action and two recent entries first on narrow screens. Test the replay at 360 × 800 and 390 × 844. Keep the current database compatible and avoid hidden writes on page load. Static README images should show the same states as the walkthrough.
