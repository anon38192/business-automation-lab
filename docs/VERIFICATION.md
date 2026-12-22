# Local verification

## Outcome-first release

- Windows Node 24.19.0 and Ubuntu on WSL 2 Node 22.22.1 passed all 20 tests. The original 18 cover workflow rules, disk persistence, concurrent writes, resets and local request restrictions. Two new tests cover journal decisions, task identity and retries.
- Chrome with Playwright 1.62.1 ran both workflows at 360 × 800, 390 × 844 and 1280 × 800. The replay result, primary action and two log entries fit without scrolling. Additional 320 and 640 CSS pixel reflow checks covered the replay and approved booking. Desktop and phone captures use the same local fixtures.
- The browser checks Tab, Enter, keyboard focus after rendering, navigation state, control names, status region, horizontal fit, hidden history, failed navigation and retry. A separate Windows run launched node src/server.mjs from an export, stopped it and reopened the same SQLite file. The pending retry, invoice replay and booking draft worked after restart.
- Review cases included opening the access request before the invoice, a follow-up before its original message, a pending write while another action runs, locked offer terms, the third booking at full price, a fully booked day and consent checks.
- The screenshots are real local browser states. The silent GIF uses ten mobile captures at 3.2 seconds each. It skips intermediate actions. The synthetic week is fixed. Counters in the journal are sequence numbers.

## Limits

The viewport checks use desktop Chrome. They do not establish physical phone, screen reader or real buyer usability. A proposed follow-up is to show the replay for five seconds to five new viewers and check whether four can identify the repeat, task count and journal. No participants were recruited.

No live integrations or public server were tested. The Linux tests ran locally in WSL. Remote SSH transfer and forwarding, Docker and the optional npm install command were not tested.

## Recheck

Run the README test and optional browser commands. The default browser run uses an in-memory database. Capture mode replaces images. Check git status and inspect the screenshots before release.
