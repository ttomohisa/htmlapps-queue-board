# Verify Queue Board offline

These are checks to run, not a claim that every browser, printer or device has passed.

1. Build with `build-standalone.bat` or PowerShell. Copy the readable `dist/index.html` to a clean folder; it must work without companion assets. Open that file directly, turn off network access in the browser, then reload.
2. Complete setup with defaults. Issue 001 and 002. Call 001 at the first counter, recall it, mark it absent, and return it to the waiting queue. The next call must be 002; 001 comes after it. Repeat with two counters and confirm neither can claim an already-called ticket.
3. Add an unused number manually; try the same number twice. The second attempt must explain the problem without adding a duplicate. Cancel end/reset and confirm the waiting, current and absent numbers are unchanged.
4. Reload while reception is active. Resume and verify the same numbers, counter assignments and settings. Switching JA / EN must not change the queue. Clear test data only in the fresh test profile.
5. Open the waiting-room display from the operator screen. Call and recall a number and check the other window. Close and reopen it. Calls should still reach the display without internet or a second device. A browser that blocks pop-ups may require allowing the new window. Also test a direct file in WebKit: issuing tickets on the operator screen can work even if no calls reach the other window. If that happens, record the browser and protocol; start a separate test reception over HTTPS or on localhost on the same device, or repeat in a supported Chromium browser. Do not expect the earlier queue to appear under a different URL or browser.
6. On a phone-size viewport (including 320 px), issue and call from Operate, open Queue and History, then return. Check headings in both languages, the last row above the fixed navigation and keyboard access. Confirm Help closes with ×, Esc and an outside click and that its build date shows UTC.
7. Export all tickets and a nonempty History filter. Inspect the suggested name, exported row count and non-ASCII text; an empty filter must not download a file. End reception, then check that Summary exports all tickets.
8. Prepare paper tickets, open print preview and cancel. The active queue must not change. Check A4 and Letter page breaks separately; browser/PDF preview does not verify physical printer margins.
9. Inspect the network log and the console. There should be no external API, font, analytics or asset requests. Repeat from `dist/index.self-extract.html`: the loader should clear, the app icon should match, and the app should work offline without decompression or CSP errors.

The GitHub Pages version needs an initial download and may request the same HTML for the display window. Use a local HTML file to verify cold starts without any network. Browser support for fullscreen, audio output and screen wake lock varies: if an option is unavailable, the queue must still work. There is no device pairing or WebRTC flow in Queue Board.

See [README](README.md) / [日本語README](README.ja.md) for the operator's guide, and [APP_SPEC.md](APP_SPEC.md) for the expected queue behavior.
