const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '..', process.env.QUEUE_BOARD_SOURCE || 'src/index.template.html'), 'utf8');
const start = source.indexOf('      function createNumberAnnouncer(');
const end = source.indexOf('      function updateNumberVoiceControls(', start);
const ja = { name: 'Local', lang: 'ja-JP', localService: true };
const en = { name: 'Local', lang: 'en-GB', localService: true };
const remote = { name: 'Cloud', lang: 'ja-JP', localService: false, default: true };
function fixture() {
  assert.ok(start >= 0 && end > start, 'production announcer factory is present');
  const f = { lang: 'ja', voices: [remote, en, ja], spoken: [], cancelled: 0, errors: 0, valid: new Set(['a','b']) };
  const env = { SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    speechSynthesis: { getVoices: () => f.voices, speak: u => f.spoken.push(u), cancel: () => f.cancelled++ },
    setTimeout: fn => { f.timer = fn; return 1; }, clearTimeout() {} };
  f.a = vm.runInNewContext('(' + source.slice(start, end).trim() + ')')(env, () => f.lang, key => !key || f.valid.has(key), () => f.errors++, (n,c) => f.lang === 'ja' ? n + '番の方、' + c + 'へお越しください。' : 'Number ' + n + ', please go to ' + c + '.');
  f.env = env; return f;
}
test('opt-in only; explicit local voice matches language, number and counter; remote default is never used', () => {
  const f = fixture(); f.a.say(12,'窓口 2','a'); assert.equal(f.spoken.length,0);
  f.a.setEnabled(true); f.a.say(12,'窓口 2','a');
  assert.equal(f.spoken[0].voice,ja); assert.equal(f.spoken[0].lang,'ja-JP'); assert.equal(f.spoken[0].text,'12番の方、窓口 2へお越しください。');
  f.a.stop(); f.lang='en'; f.a.say(12,'Desk $&','a');
  assert.equal(f.spoken[1].voice,en); assert.equal(f.spoken[1].text,'Number 12, please go to Desk $&.');
});
test('missing, delayed, remote-only, wrong language and non-boolean voices never trigger default speech', () => {
  const f = fixture(); f.a.setEnabled(true);
  for(const list of [[],[remote],[en],[{...ja,localService:'true'}],[{...ja,localService:undefined}]]){
    f.voices=list; f.a.say(1,'Counter 1','a'); assert.equal(f.spoken.length,0);
  }
  f.voices=[ja]; f.a.say(2,'窓口 1','a'); assert.equal(f.spoken.length,1);
  f.spoken[0].onend(); f.voices=[]; f.a.say(3,'窓口 1','a'); assert.equal(f.spoken.length,1);
});
test('FIFO for different counters; pending recalls coalesce; no stale or disabled voice', () => {
  const f=fixture(); f.a.setEnabled(true); f.a.say(1,'A','a'); f.a.say(2,'B','b'); f.a.say(2,'B','b');
  assert.equal(f.spoken.length,1); f.spoken[0].onend(); assert.equal(f.spoken.length,2);
  f.a.say(1,'A','a'); f.valid.delete('a'); f.spoken[1].onend(); assert.equal(f.spoken.length,2);
  f.a.say(2,'B','b'); f.a.setEnabled(false); assert.equal(f.cancelled,1); f.spoken[2].onerror(); assert.equal(f.errors,0);
  f.a.say(3,'A','a'); assert.equal(f.spoken.length,3);
});
test('engine rejection and no-start timeout do not retry with a default voice; next explicit call can still succeed', () => {
  const f=fixture(); f.a.setEnabled(true); f.a.say(1,'A','a'); f.spoken[0].onerror({error:'not-allowed'});
  assert.equal(f.errors,1); assert.equal(f.spoken.length,1);
  f.a.say(2,'B','b'); f.timer(); assert.equal(f.errors,2); assert.equal(f.cancelled,1); assert.equal(f.spoken.length,2);
  f.a.say(3,'A','a'); assert.equal(f.spoken.length,3);
});
test('missing speech API or failed voice enumeration never sends text', () => {
  const f=fixture(); f.a.setEnabled(true); delete f.env.SpeechSynthesisUtterance; assert.equal(f.a.available(),false); f.a.say(1,'A','a');
  f.env.SpeechSynthesisUtterance = class {}; f.env.speechSynthesis.getVoices=()=>{throw Error('Unavailable')};
  f.a.say(1,'A','a'); assert.equal(f.spoken.length,0);
});

test('an engine that ignores selection never receives a default-voice utterance', () => {
  const f=fixture(); f.a.setEnabled(true);
  f.env.SpeechSynthesisUtterance = class { get voice(){ return null; } set voice(_){} };
  f.a.say(1,'A','a'); assert.equal(f.spoken.length,0); assert.equal(f.errors,1);
});
