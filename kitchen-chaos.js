import {segmentHitsCircle} from './game-core.js?v=0.17.0';
export const COUNTER_TOP=.684;
export const KITCHEN_COLORS=['#fa61af','#36cbed','#ffd348','#b99aff'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const positions=[.09,.25,.41,.57,.73,.89];
export function swatterPoint(hand){return {x:hand.x,y:hand.y};}
export function kitchenHit(hand,target,now,aspect){
 if(now-hand.seen>350||hand.confidence<.45)return false;
 if(target.entry&&target.entry.age<(target.entry.type==='climb'?target.entry.duration*.35:.4))return false;
 const p=hand.prev,valid=p&&now-p.time<250&&(hand.direct||Math.hypot(hand.x-p.x,hand.y-p.y)<.25);
 const moving=valid&&Math.hypot((hand.x-p.x)*aspect,hand.y-p.y)>.006;
 if(!moving&&!(hand.direct&&hand.tap))return false;
 const b={x:hand.x*aspect,y:hand.y},a=valid?{x:p.x*aspect,y:p.y}:b;
 return segmentHitsCircle(a,b,{x:target.x*aspect,y:target.y},target.r+.045);
}
export function bugEntrance(kind,food,random=Math.random,previous=-1){
 if(kind===0){
  const route=previous<0?Math.floor(random()*4):(previous+1+Math.floor(random()*3))%4;
  const from=route===0?{x:.08+random()*.84,y:-.12}:route===1?{x:-.12,y:.22+random()*.28}:route===2?{x:1.12,y:.22+random()*.28}:{x:.3+random()*.5,y:.24+random()*.12};
  return {type:['fly-top','fly-left','fly-right','fly-window'][route],route,from,to:{x:clamp(food.x+(random()-.5)*.32,.09,.91),y:.76},control:{x:.12+random()*.76,y:.2+random()*.25},duration:3.6+random()*1.6,age:0};
 }
 if(random()<.75){const x=.08+random()*.84;return {type:'climb',from:{x,y:COUNTER_TOP+.09},to:{x:clamp(x+(random()-.5)*.12,.08,.92),y:.77},duration:2.3+random()*.5,age:0};}
 return null;
}
export function entrancePoint(entry){const t=clamp(entry.age/entry.duration,0,1),a=entry.from,b=entry.to;
 if(entry.type==='climb'){const peak=COUNTER_TOP-.105;if(t<.6){const q=t/.6;return {x:a.x,y:a.y+(peak-a.y)*(1-(1-q)**2)};}const q=(t-.6)/.4;return {x:a.x+(b.x-a.x)*q,y:peak+(b.y-peak)*q*q};}
 const q=1-t;return {x:q*q*a.x+2*q*t*entry.control.x+t*t*b.x,y:q*q*a.y+2*q*t*entry.control.y+t*t*b.y};
}
export class KitchenChaos{
 constructor(random=Math.random){this.random=random;this.lastFlyRoute=-1;this.clock=0;this.nextBug=.35;this.serial=0;this.saved=0;this.stolen=0;this.messes=0;this.swatted=0;this.bugs=[];this.effects=[];this.crumbs=[];this.stains=[];this.handCooldown=new Map();this.food=positions.map((x,i)=>({id:i,x,y:.835+(i%2)*.055,kind:i+3,r:.065,state:'ready',wait:0,owner:null}));}
 spawn(){const free=this.food.filter(f=>f.state==='ready'&&f.owner===null);if(!free.length)return;
  const f=free[Math.floor(this.random()*free.length)],kind=this.serial%3,side=this.random()<.5?-1:1;
  const b={id:++this.serial,kind,x:side<0?-.09:1.09,y:kind===0?.25+this.random()*.25:.76+this.random()*.08,r:kind===0?.062:kind===1?.062:.049,side,food:f.id,state:'approach',life:0,speed:.065+this.random()*.022,seed:this.random()*6.28};
  b.entry=bugEntrance(kind,f,this.random,this.lastFlyRoute);
  if(b.entry){if(kind===0)this.lastFlyRoute=b.entry.route;Object.assign(b,entrancePoint(b.entry));}
  f.owner=b.id;this.bugs.push(b);
 }
 splash(x,y,kind){const color=['#ef719e','#ce8b4d','#e94c51','#f2b849','#e65d36','#f37099'][kind-3]||'#f4be57';
  this.stains.push({x,y,color,life:0,seed:this.random()*6});this.stains=this.stains.slice(-22);
  for(let i=0;i<22;i++){const a=this.random()*Math.PI*2,s=.06+this.random()*.3;this.crumbs.push({x,y,vx:Math.cos(a)*s,vy:-.15-Math.abs(Math.sin(a))*s,life:0,color,noodle:kind===7&&i%3===0,seed:this.random()*6});}this.crumbs=this.crumbs.slice(-180);
 }
 update(dt,hands,now,aspect=16/9,people=1){this.clock+=dt;const events=[];
  for(const f of this.food){if(f.wait>0){f.wait=Math.max(0,f.wait-dt);if(f.wait===0){f.state='ready';f.owner=null;}}}
  if(this.clock>=this.nextBug&&this.bugs.filter(b=>b.state!=='dizzy').length<Math.min(10,4+people*2)){this.spawn();this.nextBug=this.clock+Math.max(.65,1.8-clamp(people,1,4)*.25)+this.random()*.35;}
  for(const b of this.bugs){b.life+=dt;
   if(b.state==='dizzy'){b.x+=b.side*dt*.15;b.y-=dt*.16;continue;}
   const f=this.food[b.food];
   if(b.state==='approach'){
    if(f.state!=='ready'){if(f.owner===b.id)f.owner=null;b.state='dizzy';b.life=0;continue;}
    if(b.entry&&b.entry.age<b.entry.duration){b.entry.age=Math.min(b.entry.duration,b.entry.age+dt);Object.assign(b,entrancePoint(b.entry));continue;}
    const dx=f.x-b.x,dy=(f.y-.025)-b.y,d=Math.hypot(dx,dy),speed=b.speed*(b.kind===0?1.6:1);
    if(d<.025){b.state='carry';b.life=0;f.state='carried';}
    else{const step=Math.min(d,speed*dt);b.x+=dx/d*step;b.y+=dy/d*step;}
   }else if(b.state==='carry'){
    b.x+=b.side*dt*b.speed*.85;
    if(b.kind===0)b.y+=(.32-b.y)*Math.min(1,dt*1.4);
    if(b.x<-.1||b.x>1.1){b.state='gone';this.stolen++;f.state='missing';f.wait=1.6;f.owner=null;events.push({type:'stolen',x:clamp(b.x,.08,.92),y:b.y,text:'Sneaky snack thief!'});}
   }
  }
  for(const h of hands){if(this.clock<(this.handCooldown.get(h.id)||0))continue;
   const hit=this.bugs.find(b=>['approach','carry'].includes(b.state)&&b.x>.025&&b.x<.975&&kitchenHit(h,b,now,aspect));
   if(hit){const f=this.food[hit.food],carried=hit.state==='carry';hit.state='dizzy';hit.life=0;this.swatted++;this.saved++;f.owner=null;
    if(carried){f.state='returning';f.wait=.65;this.effects.push({kind:'rescue',food:f.kind,x:hit.x,y:hit.y,toX:f.x,toY:f.y,life:0});}
    this.effects.push({kind:'bonk',x:hit.x,y:hit.y,life:0});events.push({type:'save',x:hit.x,y:hit.y,text:carried?'Snack rescued! +10':'Saved! +10'});this.handCooldown.set(h.id,this.clock+.16);continue;
   }
   const f=this.food.find(f=>f.state==='ready'&&kitchenHit(h,{...f,r:.045},now,aspect));
   if(f){f.state='smashed';f.wait=4;this.messes++;this.splash(f.x,f.y,f.kind);events.push({type:'mess',x:f.x,y:f.y,text:['SPLAT!','Oops… delicious!','Glorious mess!'][this.messes%3]});this.handCooldown.set(h.id,this.clock+.2);}
  }
  this.bugs=this.bugs.filter(b=>b.state!=='gone'&&(b.state!=='dizzy'||b.life<.8));
  for(const p of this.crumbs){p.life+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*.55;}this.crumbs=this.crumbs.filter(p=>p.life<1.15);
  this.effects=this.effects.filter(e=>{e.life+=dt;return e.life<(e.kind==='rescue'?.65:.7);}).slice(-32);
  this.stains=this.stains.filter(s=>{s.life+=dt;return s.life<12;});
  for(const [id,t] of this.handCooldown)if(this.clock-t>2)this.handCooldown.delete(id);
  return events;
 }
}
const ready=i=>i?.complete&&i.naturalWidth>0;
function oval(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fill();}
export function kitchenSprite(c,art,index,x,y,size,flip=false,angle=0,sy=1){if(!ready(art.kitchenSprites))return;c.save();c.translate(x,y);c.rotate(angle);c.scale(flip?-1:1,sy);const cell=art.kitchenSprites.naturalWidth/3;c.drawImage(art.kitchenSprites,(index%3)*cell,Math.floor(index/3)*cell,cell,cell,-size/2,-size/2,size,size);c.restore();}
export function drawKitchenBackground(c,w,h,art){if(ready(art.kitchen))c.drawImage(art.kitchen,0,0,w,h);else{c.fillStyle='#b8d3ba';c.fillRect(0,0,w,h);}}
export function drawKitchenCounter(c,w,h,art){if(ready(art.kitchen)){const img=art.kitchen,top=COUNTER_TOP;c.drawImage(img,0,img.naturalHeight*top,img.naturalWidth,img.naturalHeight*(1-top),0,h*top,w,h*(1-top));}else{c.fillStyle='#e5ac71';c.fillRect(0,h*COUNTER_TOP,w,h*(1-COUNTER_TOP));}}
function sparkle(c,x,y,r){c.fillStyle='#ffda50';c.strokeStyle='#8e5c27';c.lineWidth=1.5;c.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,d=j%2?r*.45:r;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}c.closePath();c.fill();c.stroke();}
export function drawKitchenObjects(c,w,h,art,k,reduced=false){
 for(const s of k.stains){c.save();c.globalAlpha=Math.min(.72,(12-s.life)/2);for(let j=0;j<9;j++){const a=j*2.4+s.seed;oval(c,s.x*w+Math.cos(a)*h*.045,s.y*h+Math.sin(a)*h*.022,h*(j%2?.016:.025),h*.009,s.color);}c.restore();}
 const foodSize=Math.min(w*.18,h*.23);
 for(const f of k.food){if(f.state==='missing'||f.state==='carried'||f.state==='returning')continue;const smashed=f.state==='smashed';oval(c,f.x*w,f.y*h+foodSize*.27,foodSize*.4,foodSize*.09,'#70432a28');
  kitchenSprite(c,art,f.kind,f.x*w,f.y*h+(smashed?foodSize*.2:0),foodSize,false,smashed?-.08:0,smashed?.3:1);
 }
 for(const b of k.bugs){const dizzy=b.state==='dizzy',s=b.r*h*2.9,bob=reduced?0:Math.sin(k.clock*(b.kind===0?10:16)+b.seed)*h*(b.kind===0?.008:.003),flip=b.state==='approach'?k.food[b.food].x<b.x:b.side<0;
  c.save();c.globalAlpha=dizzy?1-b.life/.8:b.entry?.type==='fly-window'?Math.min(1,b.entry.age/.6):1;
  // Emerging crawlers are occluded by the counter until their whole body clears its back edge.
  if(!dizzy&&b.entry?.type==='climb'&&b.entry.age/b.entry.duration<.6){c.beginPath();c.rect(0,0,w,h*COUNTER_TOP);c.clip();}
  if(b.kind!==0&&(!b.entry||b.entry.age>=b.entry.duration))oval(c,b.x*w,b.y*h+s*.34,s*.28,s*.055,'#60371926');
  kitchenSprite(c,art,b.kind,b.x*w,b.y*h+bob,s,flip,dizzy?(reduced?0:b.life*9):Math.sin(k.clock*8+b.seed)*(reduced?0:.035));
  if(b.state==='carry')kitchenSprite(c,art,k.food[b.food].kind,b.x*w+(flip?-1:1)*s*.3,b.y*h-s*.25,s*.67);
  if(b.kind===2&&!dizzy)kitchenSprite(c,art,2,b.x*w+(flip?1:-1)*s*.45,b.y*h+bob,s*.7,flip);
  if(dizzy)for(let j=0;j<3;j++){const a=k.clock*5+j*2.094;sparkle(c,b.x*w+Math.cos(a)*s*.45,b.y*h-s*.4+Math.sin(a)*s*.13,7);}
  c.restore();
 }
 for(const e of k.effects){if(e.kind==='rescue'){const t=clamp(e.life/.65,0,1);kitchenSprite(c,art,e.food,(e.x+(e.toX-e.x)*t)*w,(e.y+(e.toY-e.y)*t-Math.sin(t*Math.PI)*.1)*h,foodSize*(.6+.4*t));}else{c.save();c.globalAlpha=1-e.life/.7;const r=h*(.02+e.life*.06);for(let j=0;j<7;j++){const a=j*2.4;oval(c,e.x*w+Math.cos(a)*r,e.y*h+Math.sin(a)*r,r*.6,r*.6,'#fff9e7');}c.restore();}}
 for(const p of k.crumbs){c.save();c.globalAlpha=1-p.life/1.15;if(p.noodle){c.strokeStyle='#ffc74b';c.lineWidth=4;c.beginPath();c.moveTo(p.x*w,p.y*h);c.quadraticCurveTo(p.x*w+20,p.y*h-25,p.x*w+32,p.y*h+8);c.stroke();}else oval(c,p.x*w,p.y*h,3+Math.sin(p.seed)*1.5,3,p.color);c.restore();}
}
export function drawKitchenSwatter(c,w,h,art,hand,now,reduced=false){
 const slot=(hand.trailSlot??0)%4,x=hand.x*w,y=hand.y*h,p=hand.prev;
 const angle=reduced||!p?-.2:clamp((hand.x-p.x)*9,-.65,.65)-.2;
 c.save();c.translate(x,y);c.rotate(angle);
 // Paddle center is the collision center; handle extends below the tracked wrist.
 if(ready(art.swatters)){const cell=art.swatters.naturalWidth/2,size=h*.24;c.drawImage(art.swatters,(slot%2)*cell,Math.floor(slot/2)*cell,cell,cell,-size/2,-size*.25,size,size);}
 else{c.strokeStyle=KITCHEN_COLORS[slot];c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(0,h*.12);c.stroke();oval(c,0,0,h*.045,h*.05,KITCHEN_COLORS[slot]);}
 if(p&&now-p.time<250){c.strokeStyle=KITCHEN_COLORS[slot];c.globalAlpha=.6;c.lineWidth=3;c.beginPath();c.arc(0,0,h*.06,.2,1.4);c.stroke();}c.restore();
}
