# Queue Board

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-queue-board/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-queue-board/actions/workflows/deploy-pages.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) · [日本語](README.ja.md)

Give each visitor a number, then call the next person to an available counter. One browser handles up to four counters sharing a queue. No account, server or customer details needed.

**[Open Queue Board](https://ttomohisa.github.io/htmlapps-queue-board/)** · [Download an offline copy from Releases](https://github.com/ttomohisa/htmlapps-queue-board/releases/latest)

[![The operator’s screen: issuing numbers and calling visitors to a counter](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-queue-board/)

## Run a reception

1. Choose the starting number and how many counters are open. For a single counter starting at 001, leave the defaults and start reception. Counter names, the chime and waiting-room display settings are optional.
2. When a visitor arrives, choose **Issue 001** (or the number shown). Hand out the number under **Last ticket issued**. The number on the button is for the *next* visitor. If they already have a paper ticket, enter that number manually instead. Printing a sheet of tickets **does not** add anyone to the queue.
3. At a free counter, choose **Call 001** (or the number shown). All counters draw from the front of the same queue. Call again if they did not hear, mark them absent if they have left, or mark them complete when served. A returning visitor can be moved from the absent list to the end of the line.
4. For an audience screen, open the waiting-room display and move that window to an external monitor. It shows the number and counter, without the operator controls. Use **one operator tab**. Two operator tabs can overwrite each other’s changes. For visitors, use the display button in that tab rather than opening another operator. The display window must use the **same browser profile on the same device**.
5. Open **Manage reception** and end reception when the queue is finished. This saves a summary. Reset is different: it discards the active reception. Cancel either confirmation to keep working.

The chime is optional. Fullscreen and keeping the display awake depend on browser support. Numbers range from 0 to 999999; the automatic sequence stops at the limit rather than wrapping around. While issuance is open, unused numbers can still be added manually.

[See the waiting-room screen with a number and its counter](assets/display-en.png).

### Enter paper tickets you have already handed out

Handed out 101 through 120 at the door? Open **Add a range of paper tickets**, enter 101 and 120, then **Review range**. Check that it shows **20** tickets before choosing **Add to queue**. Cancel to leave the queue unchanged. They are added to the back of the line in number order; the last ticket issued at the desk does not change.

The range includes both ends. Use 1–6 digits per number, from 0 to 999999, and at most 1000 tickets per batch. If any number is already in this reception, **nothing is added** (001 and 1 are the same number). Enter only ranges you actually handed out; automatic issuance skips numbers already used. Use **Undo** immediately if you added the wrong batch. It restores the previous queue and next number only if the batch is still untouched and no later issuance has intervened; it never partly rolls it back.

### Stop issuing without ending the day

When the last ticket has been handed out, choose **Manage reception → Close ticket issuance**. This blocks new numbers, including manual and paper-ticket entries, but does not clear the line. Keep calling, returning absent visitors and completing tickets as usual. The waiting-room display asks people who already have tickets to stay. **Reopen ticket issuance** continues from the same next number. **End reception** is for when you have finished serving people.

### Announce the ticket number and counter

If visitors cannot see the board, enable **Announce number and counter** in the optional settings before opening or under **Manage reception** once you have started. On a call or recall, it reads the ticket and the counter using a voice the browser identifies as installed locally for the current language (English or Japanese). The chime and voice are separate switches: enable both for both sounds, or turn the chime off for voice alone. Try a sample during setup. Only the operator device speaks; the waiting-room window does not speak a second time.

This option is off by default. Enable it again after reloading or resuming a reception. The app does not request microphone access, download voices or fall back to a remote voice. If there is no suitable voice or speech cannot play, use the display and the normal call chime (if enabled).

### At a small counter

On a phone, **Operate** is for issuing and calling; use the bottom **Queue** and **History** tabs for the lists. On desktop those lists have more room alongside the controls.

![An English-language reception on a phone](assets/screenshot-mobile-en.png)

The **?** in the header opens the instructions and notes. Close with ×, Esc or a click outside the dialog. Version, MIT license and the HTML build time (UTC) are at the end of Help. Switch languages with **JA / EN** without losing the active queue or the current CSV settings.

### Print paper tickets

Open the printer icon in the header. Choose the range, digits (1–6), ticket title, A4 or Letter paper and tickets per page (1–20). Check the preview before printing. You can prepare up to **1000 tickets per print job**, even before reception opens. Printing or cancelling the browser’s print dialog leaves the queue alone.

### Save a record

From History, export all tickets or just the current filter. Check the count and proposed filename; an empty selection cannot be exported. The end-of-reception summary always exports **all** tickets. The file is UTF-8 CSV with a BOM. The filename is shared between History and Summary for this reception; it and the export scope reset on reload or when a new reception starts. CSV is a report, not a restorable backup.

An active reception is saved in this browser and can be resumed after a reload. If the primary browser storage cannot be written, the app tries a local fallback. A newer saved copy is not discarded just because an older primary copy is available. Clearing site data, private browsing, storage restrictions or device failure can lose that copy. During end, reset or discard, ticket operations pause until the save finishes. If saving fails, keep the page open and retry. A typical reception is around 1000 tickets; a very large history uses more memory.

## Local processing and offline use

For offline use, download the readable HTML from the [latest release](https://github.com/ttomohisa/htmlapps-queue-board/releases/latest) and open it directly (`file://`). A smaller self-extracting HTML is also available. The hosted demo needs an initial page load; opening the display may load the same HTML again. Neither request carries the queue.

In WebKit-based browsers, the operator screen may issue tickets from a downloaded file while the separate waiting-room display receives no calls. Before opening reception, test one call using the HTTPS version, the same file served from localhost on this device, or a supported Chromium browser such as Chrome or Edge. Local data is not transferred when you change browser or address.

The **Fully local processing** badge appears only on desktop setup. Opening reception does not change where the queue is processed. The app has no runtime library downloads, external fonts, analytics or external API. Numbers, settings and history stay in this browser. The display uses `postMessage` and `BroadcastChannel` locally; it cannot sync to a phone or TV running its own browser. The app’s Content Security Policy includes `connect-src 'none'`. Chrome and Edge are the primary targets; Firefox and Safari are supported where practical. There is no SMS, online check-in, reservation or cloud backup.

## Development

Edit `src/index.template.html`; change release metadata in `app.config.json`. On Windows run `build-standalone.bat` (or run `build-standalone.ps1` with PowerShell). The outputs are `dist/index.html`, `dist/index.self-extract.html` and `queue-board.html` (the readable copy). Do not edit the generated HTML by hand.

Run repository checks with Node.js 24 and PowerShell; there is no app-side npm dependency:

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-powershell-syntax.ps1
pwsh -NoLogo -NoProfile -File .\scripts\check-repository.ps1
```

### What happens on merge

A version change in `app.config.json` on a push to `main` triggers publication after the build succeeds. The workflow tags that commit (for example, `v1.1.0`) and publishes a readable HTML, a self-extracting HTML, a ZIP and `SHA256SUMS.txt`. An existing tag pointing to a different commit is not overwritten. A PR or a manual test run does not publish a release. GitHub Pages deployment is a separate job; the app on browser-kitty.com is distributed separately.

[Offline test checklist](VERIFY_OFFLINE.md) · [Product specification](APP_SPEC.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Copyright © 2026 ttomohisa. [MIT License](LICENSE).

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard.
