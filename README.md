# Business Automation Lab

Two local demos for a small business. A repeated message leaves one task in the queue. An approved discount stops after the agreed number of bookings. You can try both, see each decision in the log and start over.

**Personal portfolio demo.** The interface is in Russian. Every message, date and customer is fictional. Routing uses text rules, and messages use templates. All decisions run locally. The CRM, calendar and Telegram connections are simulated. No accounts, API keys, live data or outbound messages.

[Watch the 32-second walkthrough](docs/walkthrough.gif) · [See all eight screenshots](docs/screens/) · [Verification notes](docs/VERIFICATION.md)

| Request handling | Booking offers |
| --- | --- |
| ![An invoice and an access request reach different teams](docs/screens/crm-routing.png) | ![Only customers who qualify can have a message preview](docs/screens/booking-approved.png) |

## Run on a Windows PC

Use a current Node.js 24 release, a browser and a writable folder. Tested with Node 24.19.0 on Windows and Node 22.22.1 on Ubuntu. SQLite comes with Node. No npm install or build step. Git is optional if you extract a ZIP.

For a fresh copy, run the following in PowerShell from a writable parent folder. Skip the first two commands if you already opened PowerShell in the extracted ZIP folder containing this README.

```powershell
git clone https://github.com/anon38192/business-automation-lab.git
cd business-automation-lab
node --version
node --test
node src/server.mjs
```

Expect 18 tests to pass. The server prints `Business Automation Lab  http://127.0.0.1:4173`. Open [the local app](http://127.0.0.1:4173) in your browser. Leave the terminal open. Stop with Ctrl+C. If the port is busy, set `$env:PORT='4174'` before starting and use the new port displayed. Some Node releases print an experimental SQLite warning.

## Run on a private Linux server

Use an unprivileged account with Node 24, Git and SSH access. This example transfers only committed files from your local repository. Replace `demo@server.example` with your own SSH destination. Choose a new directory for the first install. The app always listens on loopback.

Use a Git clone for this step. From PowerShell in the project folder, with Git and OpenSSH installed, run

```powershell
git archive --format=tar.gz -o "$env:TEMP/lab-release.tar.gz" HEAD
scp "$env:TEMP/lab-release.tar.gz" demo@server.example:lab-release.tar.gz
ssh demo@server.example
```

In that SSH session run

```sh
set -e
node --version
mkdir -m 700 business-automation-lab
cd business-automation-lab
tar -xzf ../lab-release.tar.gz
node --test
node src/server.mjs
```

Keep it running. In a second PC terminal run

```powershell
ssh -N -L 127.0.0.1:4173:127.0.0.1:4173 demo@server.example
```

Open the same local URL. Stop both sessions with Ctrl+C when finished. To restart, reconnect, run `cd business-automation-lab && node src/server.mjs` and reopen the tunnel. There is no public deployment, authentication layer or Docker requirement. The Linux app was tested in WSL. Remote SSH transfer and forwarding were not tested.

## Walkthrough 1 · Requests

Open **Обращения**. Use **Сбросить демо** to reset this tab's synthetic data and history. Each module has its own reset.

1. Click **Проверить** on **Новая заявка**, then on the repeat. Both carry event-101. [One invoice task remains](docs/screens/crm-replay.png).
2. Process the follow-up. Its distinct event adds the Friday note to task 17. Process the separate request. [Technical support gets task 18](docs/screens/crm-routing.png).
3. Click **Вызвать сбой**. The simulated write fails before a task is saved. [The pending item and error stay visible](docs/screens/crm-error.png). Refresh or restart, then click **Повторить**. [One new task appears](docs/screens/crm-retry.png). Another replay adds only a log entry.
4. Try the sixth message. An unknown topic goes to **Ручной разбор** for review.

The invoice, document and access categories are computed from Russian words. A fixed synthetic request key links related messages. There is no language model or automatic inference of conversation context. The first processed event for a request opens its task even if a follow-up arrives first.

## Walkthrough 2 · Available places

Open **Запись и акции**. The calendar uses a fixed example week in January 2027.

1. [Look for days below 50% occupancy](docs/screens/booking-week.png). Choose Monday. Pick 15% for two bookings, then **Подготовить пост**. [Review the template](docs/screens/booking-draft.png). You can discard the draft.
2. Select **Согласовать пост**. Nothing is sent. Click **+ Тестовая запись** once. [One discounted place remains](docs/screens/booking-approved.png). Click twice more. [The third booking has no discount](docs/screens/booking-cap.png).
3. Expand **Пример сообщения** for a qualifying customer. Only two of four have both consent and at least 60 days since their last visit. No text is produced for the others.

The lab permits one offer at a time, discounts of 5%, 10% or 15%, and one to three places within capacity. Approval rechecks availability. A booking uses a discount only on the approved date while places remain. The example counts bookings, not unique people.

## How it works

- `public/` contains the browser interface. It sends fixed scenario IDs and numeric choices to the same local origin.
- `src/crm.mjs` and `src/booking.mjs` hold independent rules and fixtures.
- `src/server.mjs` uses Node HTTP and SQLite. A single conditional update saves the module state, log and revision together. Stale commands receive HTTP 409 and the current snapshot. Check the refreshed view before trying again.
- `data/lab.sqlite` is created on first start and excluded from Git. All tabs share it. A reset replaces only that module's snapshot. There is no individual task delete operation.

For a short local demo only. Logs grow until reset. The database is local and unencrypted. Use only synthetic inputs. A simulated retry does not establish real-world delivery guarantees. Do not expose this service publicly or connect customer systems.

## Optional browser check

Core tests use only Node. The optional smoke test needs Chrome and Playwright. From the project root on Windows with Chrome installed, use a separate temporary directory for the package. This optional install needs registry access.

```powershell
$qa = Join-Path $env:TEMP 'lab-browser-qa'
npm install --prefix $qa --ignore-scripts --no-audit --no-fund playwright@1.62.1
$env:NODE_PATH = Join-Path $qa 'node_modules'
node tools/preview.cjs
```

Expect `Desktop and mobile checks passed`. Add `--capture` to replace the eight screenshots. This check uses an in-memory database. It leaves local demo sessions intact.

## Planned only

3. Price and stock monitoring with a daily management report.
4. Document checks and article planning with conversion feedback.

Neither module is implemented. No real client results are claimed.

## License

This source-visible portfolio project has no open-source license. No additional permission to reuse, modify or redistribute the project is granted. GitHub platform terms and applicable law still apply.
