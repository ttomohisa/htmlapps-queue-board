'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.template.html'), 'utf8');
const source = html.slice(html.indexOf('      function renderCounters('), html.indexOf('      function createTicketRow('));
function render(ticket, waiting, transitioning=false) {
  function element() {return {dataset:{}, children:[], append(...children){this.children.push(...children)}, replaceChildren(){this.children=[]}, setAttribute(){}, contains(){return false}}}
  const grid=element();
  const sandbox={$:()=>grid, document:{createElement:element,activeElement:null},session:{counters:[{id:'c1',name:'Reception'}]},
    currentTicket:()=>ticket,sessionTransition:transitioning,translate:(key,v)=>v?key+':'+v.number:key,
    createActionButton:(action,counter,label,icon,className)=>({action,label,className}),
    iconCall:()=>'',iconRecall:()=>'',iconComplete:()=>'',iconAbsent:()=>'',iconDelete:()=>''};
  vm.runInNewContext(source+'\nrenderCounters('+JSON.stringify(waiting)+')',sandbox);
  function descend(el) {return [el,...(el.children||[]).flatMap(descend)]}
  return descend(grid).filter(el=>el.action);
}
test('idle counter offers only the next waiting number and disables it for an empty queue', ()=>{
  assert.deepEqual(render(null,[]).map(b=>b.action),['call']);
  assert.equal(render(null,[])[0].disabled,true);
  const [call]=render(null,[{displayNumber:'007'},{displayNumber:'008'}]);
  assert.equal(call.disabled,false); assert.match(call.label,/007/);
});
test('in-service counter prioritizes completion and preserves secondary operations', ()=>{
  const buttons=render({displayNumber:'007'},[]);
  assert.deepEqual(buttons.map(b=>b.action),['complete','recall','absent','delete']);
  assert.match(buttons[0].className,/primary/);
  assert.ok(buttons.slice(1).every(b=>!b.className.includes('primary')));
  assert.ok(render({displayNumber:'007'},[],true).every(b=>b.disabled));
});
test('session management is separate from issuing and records remain in the same reception', ()=>{
  const section=html.slice(html.indexOf('<section class="operator-shell"'),html.indexOf('<section class="queue-card history-shell"'));
  const management=section.match(/<details class="session-management"[^>]*>[\s\S]*?<\/details>/)?.[0]||'';
  for(const id of ['toggleSoundButton','endSessionButton','resetButton']) assert.ok(management.includes('id="'+id+'"'));
  assert.ok(section.indexOf('id="issueButton"')<section.indexOf('id="waitingCount"'));
});
