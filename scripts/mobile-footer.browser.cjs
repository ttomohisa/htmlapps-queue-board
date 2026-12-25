// Focused informational-footer regression, not a release certification.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const cfg={"slug": "queue-board", "bp": 600, "badge": "localBadge", "nav": ".mobile-session-nav"};
const evidence=path.resolve('test-results/mobile-footer');
// Check rendered geometry, including clipping by an ancestor (isVisible alone misses it).
async function auditHeader(page, label) {
  assert.equal(await page.locator('header #versionBadge').count(), 0, label + ': header has no version badge');
  const name = page.locator('#brandName');
  const clipped = await name.evaluate(el => {
    const range = document.createRange(); range.selectNodeContents(el);
    const text = range.getBoundingClientRect(), group = el.closest('.brand').getBoundingClientRect();
    const actions = document.querySelector('.header-actions').getBoundingClientRect();
    return text.left < group.left - 1 || text.right > actions.left + 1 || text.right > innerWidth || text.bottom > group.bottom + 1;
  });
  assert.equal(clipped, false, label + ': full application name fits');
  const help = page.locator('#helpButton svg');
  assert.equal(await help.isVisible(), true, label + ': Help icon visible');
  assert.ok(await help.evaluate(svg => {
    const paths = [...svg.querySelectorAll('path')], shape = paths.map(p => p.getAttribute('d')).join(' ');
    return /[aAcC]/.test(shape) && paths.some(p => /[hH]\.01/.test(p.getAttribute('d')) && getComputedStyle(p).strokeLinecap === 'round') && svg.getBBox().width > 0;
  }), label + ': question-mark curve and painted dot, not information icon');
  const shield = page.locator('.local-badge svg');
  if (await shield.count()) {
    assert.ok(await shield.evaluate(svg => [...svg.querySelectorAll('path')].some(p => /^M12 3 5 6/.test(p.getAttribute('d')))), label + ': local-processing shield');
  }
}

async function main(){
 fs.mkdirSync(evidence,{recursive:true});const browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH} : {});
 try{for(const language of ['ja','en'])for(const [width,height,touch]of [[1360,900,false],[821,900,false],[820,900,false],[cfg.bp+1,568,false],[cfg.bp,568,false],[320,568,false],[360,640,false],[390,844,false],[393,252,false],[844,390,true]]){
 const context=await browser.newContext({viewport:{width,height},locale:language,reducedMotion:'reduce',hasTouch:touch});
 const page=await context.newPage(),errors=[],requests=[],label=`${language}-${width}x${height}${touch?'-coarse':''}`;
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 try{
 await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
 await page.locator('#helpButton').waitFor();
 if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#languageButton').click();
 await page.locator('#setupView').waitFor();
 const badge=page.locator('[data-i18n="'+cfg.badge+'"]');
 assert.equal((await badge.textContent()).trim(),language==='ja'?'完全ローカル処理':'Fully local processing');
 const phone=width<=820||(touch&&height<=520);
 assert.equal(await badge.isVisible(),!phone,label+': desktop privacy shield');
 assert.equal(await page.locator('body > footer').isVisible(),page.viewportSize().width > 820,label+': footer');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': page width');
 const launch=await page.locator('#setupForm button[type="submit"]').boundingBox();
 if(height>=568) assert.ok(launch&&launch.y+launch.height<=height,label+': start without scrolling');
 assert.equal(await page.locator('.setup-options').getAttribute('open'),null,label+': optional setup folded');
 if([1360,320].includes(width))await page.screenshot({path:path.join(evidence,label+'.png')});
 await auditHeader(page, label);
        await page.locator('#helpButton').click();
        const visibleHelpText = await page.locator('#helpDialog').innerText();
        assert.doesNotMatch(visibleHelpText, /(?:EN\s*\/\s*JA|JA\s*[\/／]\s*EN|ヘッダーのEN|Use EN in the header)/, label + ': redundant language instructions removed');
        assert.match(visibleHelpText, language === 'ja' ? /待ち列・呼び出し状態・履歴の絞り込み・CSVの保存範囲とファイル名/ : /queue and call state, History filters, CSV scope, and the filename/i, label + ': useful adjacent Help guidance retained');

 await page.locator('#helpDialog .build-details > summary').click();
 assert.equal(await page.locator('#buildVersion').innerText(),'v'+require('../app.config.json').version,label+': actual version');
 assert.match(await page.locator('#builtAt').innerText(),/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/,label+': embedded build UTC');
 await page.locator('#helpDialog .dialog-body').evaluate(el=>{el.scrollTop=el.scrollHeight;});
 const bounds=await page.locator('#builtAt').evaluate(el=>{el.scrollIntoView({block:'end'});const range=document.createRange(),t=el.firstChild;range.setStart(t,t.textContent.length-1);range.setEnd(t,t.textContent.length);const r=range.getBoundingClientRect();let top=0,bottom=innerHeight;for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(s.overflowY)){const b=p.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);}}return{top:r.top,bottom:r.bottom,clipTop:top,clipBottom:bottom};});
 assert.ok(bounds.top>=bounds.clipTop-1&&bounds.bottom<=bounds.clipBottom+1,label+': About build time reachable '+JSON.stringify(bounds));
 const header=await page.locator('#helpDialog .dialog-header').boundingBox();assert.ok(header&&header.y>=0&&header.y+header.height<=height,label+': Help header visible');
 await page.keyboard.press('Escape');assert.equal(await page.locator('#helpDialog').isVisible(),false,label+': Escape closes Help');
 await page.locator('#helpButton').click();
 const dialog=await page.locator('#helpDialog').boundingBox();
 if(dialog.x>=2){await page.mouse.click(dialog.x-2,dialog.y+2);assert.equal(await page.locator('#helpDialog').isVisible(),false,label+': outside closes');await page.locator('#helpButton').click();}
 await page.locator('#closeHelpButton').click();assert.equal(await page.locator('#helpDialog').isVisible(),false,label+': close');
 assert.deepEqual(errors,[],label+': runtime errors');assert.deepEqual(requests,[],label+': external requests');console.log('PASS '+label);
 }catch(error){await page.screenshot({path:path.join(evidence,'failure-'+label+'.png')}).catch(()=>{});throw error;}finally{await context.close();}
 }}finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
