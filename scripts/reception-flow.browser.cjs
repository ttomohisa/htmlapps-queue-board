// Test the interactions between paper batches, the issuance gate and local announcements.
// The speech boundary is synthetic; this does not certify installed voices or audio hardware.
'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

async function reveal(locator) {
  for (const panel of await locator.locator('xpath=ancestor::details').all()) {
    if (await panel.getAttribute('open') === null) await panel.locator(':scope > summary').click();
  }
}
async function flow(browser, url, locale, width) {
  const context = await browser.newContext({locale, viewport:{width,height:820}, reducedMotion:'reduce'});
  const errors = [], foreign = [];
  context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  context.on('request', req => { if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== url) foreign.push(req.url()); });
  await context.addInitScript(() => {
    const target = new EventTarget();
    window.voiceCalls = [];
    window.localVoicesPresent = true;
    const languages = ['ja-JP', 'en-US'];
    const voice = (lang, localService) => ({
      lang, localService, default:!localService,
      voiceURI:(localService?'device:':'cloud:')+lang, name:(localService?'Device ':'Cloud ')+lang,
    });
    const cloud = languages.map(lang => voice(lang,false)), device = languages.map(lang => voice(lang,true));
    target.getVoices = () => window.localVoicesPresent ? [...cloud,...device] : cloud;
    target.cancel = () => {};
    target.speak = utterance => {
      window.voiceCalls.push({text:utterance.text, local:utterance.voice?.localService, lang:utterance.voice?.lang});
      queueMicrotask(() => { utterance.onstart?.(); utterance.onend?.(); });
    };
    Object.defineProperty(window, 'speechSynthesis', {value:target, configurable:true});
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {value:class {constructor(text){this.text=text;}}, configurable:true});
  });
  try {
    const p = await context.newPage(); p.setDefaultTimeout(7000);
    const q = s => p.locator(s);
    const badge = () => q('.queue-intro .local-badge').isVisible();
    const count = async (selector, expected) => assert.equal((await q(selector).textContent()).trim(), String(expected), selector);
    const first = a => q('[data-counter-id="counter-1"][data-counter-action="'+a+'"]');
    await p.goto(url); await q('#setupView').waitFor();
    if (await p.locator('html').getAttribute('lang') !== locale) await q('#languageButton').click();
    assert.equal(await badge(),width>600,'privacy badge on desktop setup only');
    await q('#printTicketsButton').click(); await q('#printView').waitFor();
    assert.equal(await badge(),false,'print editor');
    await q('#closePrintViewButton').click(); await q('#setupView').waitFor();
    assert.equal(await badge(),width>600,'back to setup');
    await q('#setupForm button[type=submit]').click();
    await q('#operatorView').waitFor();
    assert.equal(await badge(),false,'no privacy banner during reception');
    await q('#issueButton').click(); await count('#lastIssuedNumber','001');
    const a=q('#batchStart'), b=q('#batchEnd'), batch=q('#batchReview');
    await reveal(a); await a.fill('005'); await b.fill('007');
    await batch.click(); await q('#appConfirmCancel').click(); await count('#issuedCount',1);
    await batch.click(); await q('#appConfirmOk').click(); await count('#issuedCount',4);
    await count('#lastIssuedNumber','001');
    await a.fill('006'); await b.fill('008'); await batch.click(); await q('#batchError').waitFor(); await count('#issuedCount',4);
    const popup=p.waitForEvent('popup'); await q('#openDisplayButton').click();
    const display=await popup; await display.locator('#displayView').waitFor();
    assert.equal(await display.locator('.local-badge').isVisible(),false,'no banner in waiting room');
    await p.bringToFront();
    const toggle=q('#toggleIssuanceButton'); await reveal(toggle); await toggle.click();
    assert.equal(await q('#issueButton').isDisabled(),true);
    assert.equal(await q('#manualNumber').isDisabled(),true);
    assert.equal(await batch.isDisabled(),true);
    await display.locator('#displayIssuanceNotice').waitFor();
    await first('call').click();
    await display.locator('#displayCurrentGrid').getByText('001',{exact:true}).waitFor();
    assert.deepEqual(await p.evaluate(()=>window.voiceCalls), [], 'voice is off initially');
    const enable=q('#sessionVoiceEnabled'); await reveal(enable); await enable.click();
    await first('recall').click(); await p.waitForFunction(()=>window.voiceCalls.length>0);
    const said=await p.evaluate(()=>window.voiceCalls.at(-1));
    assert.equal(said.local,true); assert.ok(said.lang.startsWith(locale)); assert.ok(said.text.length>3);
    assert.deepEqual(await display.evaluate(()=>window.voiceCalls), [], 'do not speak a second time on the waiting-room display');
    await p.evaluate(()=>{window.localVoicesPresent=false; window.speechSynthesis.dispatchEvent(new Event('voiceschanged'));});
    const before=await p.evaluate(()=>window.voiceCalls.length);
    await first('recall').click();
    assert.equal(await p.evaluate(()=>window.voiceCalls.length),before,'never use the default remote voice');
    await p.waitForFunction(()=>document.querySelector('#saveStatus').dataset.state==='saved');
    await display.close(); await p.reload(); await q('#recoveryView').waitFor();
    assert.equal(await badge(),false,'saved reception recovery');
    await q('#resumeSessionButton').click();
    assert.equal(await q('#issueButton').isDisabled(),true,'the issuance gate survives recovery');
    await count('#issuedCount',4); await count('#waitingCount',3);
    await reveal(toggle); await toggle.click(); await q('#issueButton').click();
    await count('#lastIssuedNumber','002'); await count('#issuedCount',5);
    const history = width<=600 ? q('[data-mobile-tab="history"]') : q('#openHistoryButton');
    await history.click(); await q('#historyView').waitFor();
    assert.equal(await badge(),false,'history');
    if(width<=600) await q('[data-mobile-tab="operate"]').click(); else await q('#historyBackButton').click();
    const end=q('#endSessionButton'); await reveal(end); await end.click(); await q('#appConfirmOk').click();
    await q('#summaryView').waitFor(); assert.equal(await badge(),false,'end of reception');
    await q('#newSessionButton').click(); await q('#setupView').waitFor();
    assert.equal(await badge(),width>600,'new setup');
    assert.deepEqual(errors,[]); assert.deepEqual(foreign,[]);
    console.log('PASS integrated reception: '+locale+' '+width+'px; checked batch, gate, recovery, display and local speech');
  } finally { await context.close(); }
}
async function main() {
  const html=readFileSync(path.resolve(__dirname,'../dist/index.html'));
  const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    const url='http://127.0.0.1:'+server.address().port;
    for (const locale of ['ja','en']) for (const width of [320,1280]) await flow(browser,url,locale,width);
  } finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
