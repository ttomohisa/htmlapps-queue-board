// Real operator and display windows; mock only voice availability and delivery, not real-world audibility.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const file = pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href;
async function run(browser, lang, width) {
  const ctx = await browser.newContext({ locale:lang, viewport:{ width,height:800 }, reducedMotion:'reduce' });
  try {
    await ctx.addInitScript(() => {
      const mock = window.audioProbe = { voices:[], calls:[], tones:0, cancelled:0, reject:false };
      const engine = new EventTarget();
      engine.getVoices = () => mock.voices;
      engine.speak = u => {
        mock.calls.push({ text:u.text, voice:u.voice.name, local:u.voice.localService, lang:u.lang });
        if(mock.reject) u.onerror({error:'not-allowed'}); else { u.onstart?.(); u.onend?.(); }
      };
      engine.cancel = () => mock.cancelled++;
      Object.defineProperty(window,'speechSynthesis',{value:engine});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){ this.text=text; }}});
      const osc = window.AudioContext.prototype.createOscillator;
      window.AudioContext.prototype.createOscillator = function(...args) { mock.tones++; return osc.apply(this,args); };
    });
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    const errors = [], remote = [];
    ctx.on('page', p => p.on('pageerror', e=>errors.push(e.message)));
    page.on('pageerror', e=>errors.push(e.message));
    ctx.on('request', r => { if(/^https?:/.test(r.url())) remote.push(r.url()); });
    await page.goto(file);
    if(await page.locator('html').getAttribute('lang') !== lang) await page.click('#languageButton');
    await page.click('.setup-options summary');
    const local = [{name:'Remote default',lang:lang+'-XX',localService:false,default:true},
      {name:'Local English',lang:'en-GB',localService:true},{name:'Local Japanese',lang:'ja-JP',localService:true}];
    async function publish(voices) { await page.evaluate(v => {window.audioProbe.voices=v; window.speechSynthesis.dispatchEvent(new Event('voiceschanged'));}, voices); }
    const voice = page.locator('#setupVoiceEnabled'), checked = ()=>voice.isChecked();
    assert.equal(await checked(),false); assert.equal(await voice.isDisabled(),true);
    await publish(local.slice(0,1)); assert.equal(await voice.isDisabled(),true);
    await publish(local); assert.equal(await voice.isDisabled(),false);
    await page.locator('#counterCount').selectOption('2');
    await page.locator('#counterNameFields input').first().fill('Desk $&');
    await voice.check(); await page.click('#previewChimeButton');
    const calls = ()=>page.evaluate(()=>window.audioProbe.calls);
    const sample = lang === 'ja' ? '12番の方、Desk $&へお越しください。' : 'Number 12, please go to Desk $&.';
    assert.deepEqual((await calls()).map(c=>c.text),[sample]);
    await page.locator('#setupForm button[type=submit]').click();
    await page.click('.session-management summary');
    assert.equal(await page.isChecked('#sessionVoiceEnabled'),true);
    await page.click('.session-management summary');
    let display;
    if(width>600) {
      const opened=page.waitForEvent('popup'); await page.click('#openDisplayButton'); display=await opened; await display.locator('#displayView').waitFor();
    }
    await page.click('#issueButton'); await page.click('#issueButton');
    const panel=page.locator('#countersGrid .counter-card').first(), button=a=>panel.locator('[data-counter-action="'+a+'"]');
    await button('call').click();
    assert.equal((await calls())[1].text, sample.replace('12','1'));
    if(display) {
      await display.waitForFunction(()=>document.querySelector('#displayCurrentGrid')?.textContent.includes('001'));
      assert.deepEqual(await display.evaluate(()=>window.audioProbe.calls),[]);
    }
    await button('recall').click(); assert.equal((await calls()).length,3);
    await page.click('#languageButton'); assert.equal((await calls()).length,3);
    await button('recall').click(); assert.equal((await calls()).at(-1).lang,lang==='ja'?'en-GB':'ja-JP');
    await publish(local.slice(0,1)); const tones = await page.evaluate(()=>window.audioProbe.tones);
    await button('recall').click(); assert.equal((await calls()).length,4); assert.ok(await page.evaluate(()=>window.audioProbe.tones)>tones);
    await publish(local); await page.evaluate(()=>{window.audioProbe.reject=true;}); await button('recall').click();
    assert.match(await page.locator('#sessionVoiceNote').textContent(),/Could not|できませんでした/);
    await page.evaluate(()=>{window.audioProbe.reject=false;}); await button('recall').click();
    assert.match(await page.locator('#sessionVoiceNote').textContent(),/Uses an English|端末内の日本語/);
    await page.click('.session-management summary'); await page.uncheck('#sessionVoiceEnabled'); await page.click('.session-management summary');
    await button('recall').click(); assert.equal((await calls()).length,6);
    assert.ok((await calls()).every(c=>c.local===true));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#saveStatus[data-state="saved"]').waitFor();
    await page.reload(); await page.locator('#resumeSessionButton').click();
    await page.click('.session-management summary');
    assert.equal(await page.isChecked('#sessionVoiceEnabled'),false);
    assert.deepEqual(await calls(),[]); assert.deepEqual(errors,[]); assert.deepEqual(remote,[]);
    console.log(lang,width,'PASS: local-only JA/EN; display silent; fallback, recovery and narrow layout');
  } finally { await ctx.close(); }
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try { for(const lang of ['ja','en']) for (const width of [320,1280]) await run(browser,lang,width); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
