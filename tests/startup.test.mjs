import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../bootstrap.js',import.meta.url),'utf8');
async function run(loadGame){const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,textContent:''});return nodes.get(id);};let removed=false,timeout,redirect;
 const sandbox={loadGame,URL,Date,navigator:{userAgent:'iPad test browser'},location:{href:'https://example.test/?v=old',replace(url){redirect=url;}},document:{getElementById:node,documentElement:{classList:{remove(){removed=true;}}}},setTimeout(fn){timeout=fn;return 1;},clearTimeout(){}};
 vm.runInNewContext(source.replace("import('./app.js?v=0.17.2')",'loadGame()'),sandbox);await new Promise(resolve=>setImmediate(resolve));return {nodes,node,get removed(){return removed;},timeout,get redirect(){return redirect;}};}
test('startup reveals the menu only after the real module resolves',async()=>{const g=await run(()=>Promise.resolve());assert.equal(g.removed,true);assert.equal(g.node('boot-panel').hidden,true);});
test('failed module shows exact error and device details without revealing overlapping controls',async()=>{const g=await run(()=>Promise.reject(Error('Failed to fetch module')));assert.equal(g.removed,false);assert.equal(g.node('boot-panel').hidden,false);assert.match(g.node('boot-diagnostics').textContent,/Failed to fetch module/);assert.match(g.node('boot-diagnostics').textContent,/iPad test browser/);g.node('boot-reload').onclick({preventDefault(){}});assert.match(g.redirect,/v=0.17.2/);assert.match(g.redirect,/retry=/);});
test('slow startup offers recovery and can still succeed later',async()=>{let resolve;const g=await run(()=>new Promise(r=>resolve=r));g.timeout();assert.match(g.node('boot-title').textContent,/longer/);resolve();await new Promise(r=>setImmediate(r));assert.equal(g.node('boot-panel').hidden,true);});
test('HTML defaults never display setup over game selection, even without JavaScript',()=>{const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/<section class="welcome" id="welcome" hidden/);assert.match(html,/<html[^>]+class="booting"/);assert.match(html,/bootstrap.js\?v=0.17.2/);});
