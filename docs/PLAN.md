# Business Automation Lab Implementation Plan

**Goal** Demonstrate two complete workflows offline with synthetic data.
**Architecture** Node 24, built-in SQLite, browser ES modules. No dependencies for running the app.
## Global constraints
No real data, credentials, sending, destructive task actions or public binding.
## Review focus
Replay after failure, independent requests, invalid operations, stale tabs, consent and offer caps.
### Task 1: Workflows
- [ ] Write and run failing tests in test/crm.test.mjs and test/booking.test.mjs.
- [ ] Implement src/crm.mjs and src/booking.mjs. Run node --test for passing transitions.
### Task 2: Persistence and viewer
- [ ] Exercise local HTTP and restart in test/server.test.mjs before implementing src/server.mjs.
- [ ] Build public/ viewer, check desktop and mobile interactions and capture three or more states each.
### Task 3: Delivery
- [ ] Document commands and limitations, clone locally, test both flows, inspect tracked history and record results.
