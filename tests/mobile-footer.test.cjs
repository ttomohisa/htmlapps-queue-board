const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/index.template.html'),'utf8');
test('informational footer hides at the existing smartphone breakpoint',()=>{assert.ok(/@media \(max-width:\s*600px\)[^{]*\{\s*body > footer, \.queue-intro \{ display:none;/.test(source));assert.equal((source.match(/<footer data-bk-footer>/g)||[]).length,1);});
