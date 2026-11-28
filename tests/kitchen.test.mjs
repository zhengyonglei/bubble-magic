import test from 'node:test';
import assert from 'node:assert/strict';
import {KitchenChaos,kitchenHit,drawKitchenBackground,drawKitchenCounter,drawKitchenObjects,drawKitchenSwatter,COUNTER_TOP} from '../kitchen-chaos.js';
const hand=(x,y,now=1000)=>({id:'p:15',x,y,seen:now,confidence:1,prev:{x:x-.03,y,time:now-50}});
function target(k,state='approach'){const f=k.food[0];f.owner=99;if(state==='carry')f.state='carried';const b={id:99,kind:0,x:.4,y:.45,r:.06,side:1,food:0,state,life:0,speed:.07,seed:0};k.bugs=[b];k.nextBug=100;return b;}
test('camera swats require fresh movement; swept contact is forgiving but not teleports',()=>{
 const t={x:.5,y:.4,r:.05};assert.equal(kitchenHit(hand(.5,.4),t,1000,16/9),true);
 assert.equal(kitchenHit({...hand(.5,.4),prev:{x:.5,y:.4,time:950}},t,1000,16/9),false);
 assert.equal(kitchenHit(hand(.5,.4),t,1500,16/9),false);
 assert.equal(kitchenHit({...hand(.8,.4),prev:{x:.2,y:.4,time:950}},t,1000,16/9),false);
 assert.equal(kitchenHit({...hand(.8,.4),direct:true,prev:{x:.2,y:.4,time:950}},t,1000,16/9),true);
 assert.equal(kitchenHit({...hand(.5,.4),prev:null,direct:true,tap:true},t,1000,16/9),true);
});
test('two hands swat a carrying bug only once and food visibly returns before restocking',()=>{
 const k=new KitchenChaos(()=>.4),b=target(k,'carry');const e=k.update(.01,[hand(b.x,b.y),{...hand(b.x,b.y),id:'p:16'}],1000);
 assert.equal(e.filter(e=>e.type==='save').length,1);assert.equal(k.saved,1);assert.equal(k.stolen,0);assert.equal(k.food[0].state,'returning');assert.ok(k.effects.some(e=>e.kind==='rescue'));
 k.update(.7,[],1700);assert.equal(k.food[0].state,'ready');assert.equal(k.saved,1);
});
test('approaching thieves are stopped without losing food and untouched thieves steal and restock',()=>{
 const k=new KitchenChaos(()=>.4);const b=target(k);k.update(.01,[hand(b.x,b.y)],1000);assert.equal(k.food[0].state,'ready');assert.equal(k.food[0].owner,null);
 const theft=new KitchenChaos(()=>.4);target(theft,'carry').x=1.099;theft.update(.1,[],1000);assert.equal(theft.stolen,1);assert.equal(theft.food[0].state,'missing');theft.update(2,[],3000);assert.equal(theft.food[0].state,'ready');assert.equal(theft.stolen,1);
});
test('food smashes make a visible mess without subtracting score or repeatedly triggering',()=>{
 const k=new KitchenChaos(()=>.5);k.nextBug=100;const f=k.food[0];k.update(.01,[hand(f.x,f.y)],1000);assert.equal(k.messes,1);assert.equal(k.saved,0);assert.equal(k.stolen,0);assert.equal(f.state,'smashed');assert.ok(k.crumbs.length>0);assert.ok(k.stains.length>0);
 k.update(.5,[hand(f.x,f.y,1500)],1500);assert.equal(k.messes,1);k.update(4,[],5500);assert.equal(f.state,'ready');
});
test('bug types, free-food reservations and long-round resource limits remain bounded',()=>{
 const k=new KitchenChaos(()=>.4),types=new Set();for(let i=0;i<3000;i++){k.update(.1,[],i*100,16/9,4);k.bugs.forEach(b=>types.add(b.kind));assert.ok(k.bugs.length<=12);assert.ok(k.effects.length<=32);assert.ok(k.crumbs.length<=180);const owners=k.food.map(f=>f.owner).filter(x=>x!==null);assert.equal(new Set(owners).size,owners.length);}
 assert.equal(types.size,3);assert.ok(k.stolen>6);
});
test('production layers cover camera below counter and draw objects and swatter afterwards',()=>{
 const calls=[],ctx=new Proxy({drawImage(img,...args){calls.push({img,args});}},{get:(o,key)=>key in o?o[key]:()=>{}}),art={kitchen:{complete:true,naturalWidth:1672,naturalHeight:941},kitchenSprites:{complete:true,naturalWidth:900},swatters:{complete:true,naturalWidth:640}},camera={fixture:true};
 drawKitchenBackground(ctx,1280,720,art);ctx.drawImage(camera,0,0,1280,720);drawKitchenCounter(ctx,1280,720,art);drawKitchenObjects(ctx,1280,720,art,new KitchenChaos());drawKitchenSwatter(ctx,1280,720,art,hand(.5,.8),1000);
 assert.equal(calls[1].img,camera);assert.equal(calls[2].img,art.kitchen);assert.equal(calls[2].args[5],720*COUNTER_TOP);assert.equal(calls.at(-1).img,art.swatters);
});

test('flies vary entrance directions and curve into reachable landings before grabbing food',async()=>{
 const {bugEntrance,entrancePoint}=await import('../kitchen-chaos.js');const seen=new Set();let prev=-1;
 for(let i=0;i<24;i++){const e=bugEntrance(0,{x:.5},()=>.3,prev);assert.notEqual(e.route,prev);prev=e.route;seen.add(e.type);assert.ok(e.duration>=3.6);e.age=e.duration;const end=entrancePoint(e);assert.ok(end.x>=.09&&end.x<=.91);assert.equal(end.y,.76);e.age=e.duration/2;const mid=entrancePoint(e);assert.ok(Math.abs(mid.y-(e.from.y+e.to.y)/2)>.01);}
 assert.equal(seen.size,4);
});
test('crawlers climb at varied counter positions and cannot be hit while hidden',async()=>{
 const {bugEntrance,entrancePoint}=await import('../kitchen-chaos.js');const a=bugEntrance(1,{x:.5},()=>.2),b=bugEntrance(2,{x:.5},()=>.7);assert.equal(a.type,'climb');assert.equal(b.type,'climb');assert.ok(Math.abs(a.from.x-b.from.x)>.3);
 const t={...entrancePoint(a),r:.06,entry:a};assert.equal(kitchenHit(hand(t.x,t.y),t,1000,16/9),false);a.age=a.duration*.6;assert.ok(entrancePoint(a).y<COUNTER_TOP-.09);a.age=a.duration;assert.equal(entrancePoint(a).y,.77);
});
test('entrance animation completes before pickup and normal swat and rescue remain available',()=>{
 const k=new KitchenChaos(()=>.3);k.spawn();k.nextBug=100;const b=k.bugs[0],f=k.food[b.food];
 for(let i=0;i<20;i++)k.update(.1,[],i*100);assert.equal(b.state,'approach');assert.equal(f.state,'ready');assert.ok(b.entry.age<b.entry.duration);
 const e=k.update(.01,[hand(b.x,b.y,2100)],2100);assert.equal(e.filter(e=>e.type==='save').length,1);assert.equal(k.saved,1);assert.equal(f.owner,null);
});
