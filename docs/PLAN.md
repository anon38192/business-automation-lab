# Business Automation Lab Implementation Plan

**Goal** Demonstrate two complete workflows offline with synthetic data.
**Architecture** Node 24, built-in SQLite, browser ES modules. No dependencies for running the app.
## Global constraints
No real data, credentials, sending, destructive task actions or public binding.
## Review focus
Replay after failure, independent requests, invalid operations, stale tabs, consent and offer caps.
### Task 1: Workflows
- [x] Write and run failing tests in test/crm.test.mjs and test/booking.test.mjs.
- [x] Implement src/crm.mjs and src/booking.mjs. Run node --test for passing transitions.
### Task 2: Persistence and viewer
- [x] Exercise local HTTP and restart in test/server.test.mjs before implementing src/server.mjs.
- [x] Build public/ viewer, check desktop and mobile interactions and capture three or more states each.
### Task 3: Delivery
- [x] Document commands and limitations, clone locally, test both flows, inspect tracked history and record results.

## Portfolio redesign implementation plan

**Goal** Make one decision and its evidence legible on a phone.
**Architecture** Preserve snapshot transitions. Add context to new CRM log records and fall back to original text for older records. Use native browser controls.
**Stack** Node, SQLite, HTML, CSS and JavaScript. See DESIGN.md.
- [ ] Check the baseline and add failing tests for actual task IDs and viewport behavior.
- [ ] Update the journal, main view, secondary controls and focus handling.
- [ ] Run Node and browser tests, inspect captures, update the README and verify a clean export.
