// Exercise the actual waiting-room renderer with synthetic monitor snapshots.
// Install Playwright as for mobile-footer.browser.cjs; build dist/index.html before running.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright');

async function main() {
  const engine = process.env.BROWSER_ENGINE || 'chromium';
  const browser = await playwright[engine].launch({
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    ...(engine === 'chromium' ? { args: ['--no-sandbox', '--disable-dev-shm-usage'] } : {})
  });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const file = path.resolve(process.argv[2] || 'dist/index.html');
    await page.goto(pathToFileURL(file).href + '#display=layout-test');
    await page.locator('#displayView').waitFor();
    let cases = 0;
    for (const [width, height] of [[320,568], [390,844], [760,760], [761,900], [844,390], [1024,768], [1360,900]]) {
      await page.setViewportSize({ width, height });
      for (const count of [1,2,3,4]) {
        for (const number of ['001', '4444', '55555', '999999']) {
          await page.evaluate(({count, number}) => {
            const counterName = 'W'.repeat(24);
            window.postMessage({ type: 'queue-board-state', snapshot: {
              schemaVersion: 1, sessionId: 'layout-test', language: 'ja', title: 'お呼びしています',
              issuanceClosed: true, ended: false, waitingCount: 5, showWaitingCount: true, recentCallCount: 1,
              current: Array.from({length: count}, (_, i) => ({ticketId: 'ticket'+i, counterId: 'counter'+i, number, counterName, callCount: 1})),
              recent: [{number, counterName}]
            } }, '*');
          }, {count, number});
          await page.waitForFunction(({count, number}) => {
            const cards = document.querySelectorAll('.display-call-number');
            return cards.length === count && cards[0].textContent === number;
          }, {count, number}, {polling: 10});
          const problems = await page.evaluate(() => {
            const failures = [];
            const rect = el => el.getBoundingClientRect();
            const range = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
            const fits = (small,big) => small.left >= big.left - 1 && small.right <= big.right + 1;
            const digits = document.querySelectorAll('.display-call-number');
            for (const el of digits) {
              if (!fits(range(el), rect(el))) failures.push('call number clipped');
            }
            const chip = document.querySelector('.display-recent-chip');
            if (!fits(rect(chip), rect(document.querySelector('#displayRecentSection')))) failures.push('recent call outside section');
            for (const el of chip.children) if (!fits(range(el), rect(chip))) failures.push('recent call text clipped');
            const title = range(document.querySelector('#displayBoardTitle'));
            const sync = rect(document.querySelector('#displayBoardSync'));
            if (title.right > sync.left && title.top < sync.bottom && title.bottom > sync.top) failures.push('title overlaps sync status');
            if (innerWidth <= 520 && sync.top < title.bottom - 1) failures.push('phone header must stack regardless of installed fonts');
            if (document.documentElement.scrollWidth > innerWidth) failures.push('page overflows');
            return failures;
          });
          assert.deepEqual(problems, [], engine + ' ' + width + 'x' + height + ', ' + count + ' calls, ' + number);
          cases++;
        }
      }
    }
    console.log(engine + ': ' + cases + ' rendered display-number layouts passed');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
