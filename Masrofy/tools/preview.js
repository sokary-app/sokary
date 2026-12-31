// Drives the page in Chromium with a stand-in for the native side, checks the
// sums, and saves screenshots. Usage: node tools/preview.js <output folder>
const {chromium}=require('playwright'),assert=require('assert'),path=require('path');
const out=process.argv[2]||'.',page0='file://'+path.join(__dirname,'../app/src/main/assets/index.html');
const mock=seed=>{
  const st=seed||{settings:{},items:[],budgets:{}};window.calls=[];window.st=st;
  const srt=()=>st.items.sort((a,b)=>b.at-a.at);
  const N={all:()=>JSON.stringify({...st,items:srt(),overlay:!!st.ov,dark:!!st.dark,version:'1.0'}),put:(k,v)=>{st.settings[k]=v},
    save:j=>{const i=JSON.parse(j);st.items=st.items.filter(x=>x.id!==i.id);st.items.push(i);return true},remove:id=>{st.items=st.items.filter(x=>x.id!==id)},
    budget:(k,v)=>{st.budgets[k]=v;return true},bubble:on=>{st.ov=on;st.settings.eyes=on?'1':'0';setTimeout(refresh)}};
  window.Native=new Proxy({},{get:(_,k)=>(...a)=>{calls.push([k,...a]);return N[k]&&N[k](...a)}})};
const NOW=new Date(2026,11,18,16,20).getTime(),D=864e5;
const seed=()=>{const names=[['لبن','groc',45],['عيش فينو','bread',20],['فراخ','meat',210],['طماطم وخيار','veg',65],['كهربا','bills',480],['بنزين','move',300],['مسحوق غسيل','clean',185],['جبنة رومي','groc',160],['دوا الضغط','health',240],['درس الماث','edu',350],['موز','veg',40],['لبن','groc',45],['لحمة','meat',420],['بيتزا','eat',260]];
  const items=[];let n=0;for(let d=0;d<175;d++)for(let j=0;j<(d%3?1:2);j++){const x=names[(n*5+d)%names.length];items.push({id:'seed'+n++,amount:x[2]*100+(d%4)*500,name:x[0],cat:x[1],at:NOW-d*D-j*36e5-14e5})}
  return{settings:{done:'1',look:'day',sex:'m'},items,budgets:{'2026-07':700000}}};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(s,o={})=>{const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844}});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.clock.install({time:NOW});await p.addInitScript(mock,s);await p.goto(page0+(o.q?'?q':''));await p.clock.runFor(o.splash?0:2500);await p.waitForTimeout(500);return p};
  const shot=async(p,n)=>{if(!/^(sw|mv|splash)/.test(n))await p.waitForTimeout(650);await p.screenshot({path:`${out}/${n}.png`})};
  const tests={
  async first(){let p=await open(null);await shot(p,'w1');await p.click('[data-wiz="1"]');assert.equal(await p.locator('#wv').count(),0,'the wording must be chosen first');await p.click('[data-sex="f"]');assert((await p.innerText('h2')).includes('بيكي'));await p.click('[data-wiz="1"]');await p.click('[data-wiz="2"]');assert.equal(await p.locator('#wv').count(),1,'empty budget must not pass');
  await p.click('[data-sum="6000"]');assert.equal(await p.inputValue('#wv'),'6000');await p.fill('#wv','٨٠٠٠');assert.equal(await p.inputValue('#wv'),'8000');await shot(p,'w2');await p.click('[data-wiz="2"]');await p.click('[data-day="25"]');await shot(p,'w3');await p.click('[data-wiz="3"]');await shot(p,'w4');await p.click('[data-act="wb"]');await p.clock.runFor(100);await p.click('[data-wiz="4"]');
  assert.deepEqual(await p.evaluate(()=>st.budgets),{'2026-11':800000});assert(await p.locator('.home.g0').count());await shot(p,'empty');
  // record
  await p.click('.add');await p.click('[data-act="ok"]');assert(await p.isVisible('#ae'));
  await p.fill('#av','45.5');await p.fill('#nv','اللبن');assert.equal(await p.getAttribute('[aria-pressed=true][data-pick]','data-pick'),'groc');await p.click('[data-act="ok"]');
  assert.equal(await p.evaluate(()=>st.items[0].amount),4550);assert((await p.innerText('.big')).includes('7,954.5'));
  // take it straight back out, then in again
  assert((await p.innerText('.came')).includes('اللبن'));await p.click('[data-act="undo"]');assert.equal(await p.evaluate(()=>st.items.length),0);assert.equal(await p.innerText('.big'),'8,000');
  await p.click('.add');await p.fill('#av','45.5');await p.click('[data-act="ok"]');await p.clock.runFor(8000);assert.equal(await p.locator('.came').count(),0,'the arrival must leave by itself');
  // wrong name must stay text; a rare kind still shows its window
  await p.click('.add');await p.fill('#av','10');await p.fill('#nv','<img src=x onerror=alert(1)>');await p.click('[data-act="all15"]');assert.equal(await p.locator('[data-pick]').count(),15);await p.click('[data-pick="fun"]');await p.click('[data-date="1"]');await p.click('[data-act="ok"]');assert.equal(await p.locator('#app img').count(),0);
  await p.clock.runFor(8000);await p.click('.last');await p.clock.runFor(100);await p.click('[data-act="del"]');assert.equal(await p.evaluate(()=>st.items.length),1);await p.click('#toast button');assert.equal(await p.evaluate(()=>st.items.length),2);
  await p.click('.add');await p.fill('#av','9000');await p.click('[data-act="ok"]');assert(await p.locator('.home.over.g3').count());await p.clock.runFor(9000);await shot(p,'over')},
  // touch feedback: one per press, and the right one
  async feel(){const p=await open(seed()),felt=async f=>{await p.evaluate(()=>{calls.length=0});await f();return p.evaluate(()=>calls.filter(c=>c[0]==='feel').map(c=>c[1]).join())};
  const feels=async(want,f)=>assert.equal(await felt(f),want);
  await feels('tap',()=>p.click('.ctl [data-go="stats"]'));await feels('',()=>p.click('[data-mon="-1"]'));await feels('',()=>p.click('[data-mk="2026-12"]'));await p.click('.top [data-go="home"]');
  await feels('tap',()=>p.click('.add'));await feels('no',()=>p.click('[data-act="ok"]'));await feels('pick',()=>p.click('[data-pick="veg"]'));await feels('',()=>p.click('[data-pick="veg"]'));await p.fill('#av','5');await feels('done',()=>p.click('[data-act="ok"]'));
  await p.clock.runFor(8000);await p.click('.add');await p.fill('#av','6000');await feels('heavy',()=>p.click('[data-act="ok"]'));
  await p.clock.runFor(8000);await p.click('.last');await feels('heavy',()=>p.click('[data-act="del"]'));await feels('done',()=>p.click('#toast button'));
  await feels('tap',()=>p.click('.top [data-go="set"]'));await feels('off',()=>p.click('[data-sw="sound"]'));await feels('on',()=>p.click('[data-sw="sound"]'));await feels('',()=>p.click('[data-seg="look"][data-v="night"]'));await feels('',()=>p.click('[data-act="start"]'));await feels('',()=>p.click('[data-day="5"]'));await p.click('[data-act="budget"]');await p.fill('#bv','');await feels('',()=>p.click('[data-act="budgetOk"]'));await p.fill('#bv','7500');await feels('',()=>p.click('[data-act="budgetOk"]'))},
  // the sky and the shutters follow the money, and never go back up while it falls
  async sky(){for(const[left,g]of[[1,0],[.82,0],[.57,1],[.3,2],[.02,2],[0,3]]){const s=left<1?[{id:'a1',amount:Math.round(7e5*(1-left)),name:'لحمة',cat:'meat',at:NOW-18e5}]:[];const p=await open({settings:{done:'1',look:'day',sex:'m'},items:s,budgets:{'2026-01':700000}});assert(await p.locator('.home.g'+g).count(),'sky at '+left);await shot(p,'k'+Math.round(left*100));
    if(left===1)assert(await p.evaluate(()=>{for(let q=1,b=-1;q>=0;q-=.01){const v=shut(Math.max(0,q));if(v<b)return false;b=v}return true}));await p.context().close()}},
  // a full history
  async full(){const p=await open(seed());await shot(p,'home');const total=await p.evaluate(()=>{const a=+new Date(2026,11,1);return st.items.filter(i=>i.at>=a).reduce((n,i)=>n+i.amount,0)});
  await p.click('[data-go="stats"]');await shot(p,'stats0');assert.equal(await p.evaluate(()=>sum(by(of(mon)).map(x=>({amount:x[1]})))),total);assert((await p.innerText('.facts')).includes((total/100).toLocaleString('en-US')));
  const few=await p.locator('[data-cat]').count();await p.click('[data-act="rest"]');assert.equal(await p.locator('[data-cat]').count(),await p.evaluate(()=>by(of(mon)).length));assert(few===4);await p.screenshot({path:out+'/stats.png',fullPage:true});
  await p.click('[data-mon="-1"]');await p.screenshot({path:out+'/stats2.png',fullPage:true});
  await p.click('[data-cat] >> nth=0');assert.equal(await p.locator('.only').count(),1);await shot(p,'only');await p.click('.only');await p.click('[data-mon="1"]');assert(await p.evaluate(()=>document.querySelector('.ctl').getBoundingClientRect().bottom<=innerHeight),'buttons must stay in reach');await shot(p,'list');
  await p.click('[data-act="seek"]');await p.fill('#find','فراخ');await shot(p,'find');const hit=await p.evaluate(()=>st.items.filter(i=>/فراخ/.test(i.name)||i.cat==='meat').reduce((n,i)=>n+i.amount,0));assert((await p.innerText('#sum b')).startsWith((hit/100).toLocaleString('en-US')));await p.click('[data-act="seek"]');
  await p.click('.add');await p.clock.runFor(100);await p.fill('#av','65');await p.fill('#nv','طماطم');await p.waitForTimeout(400);await shot(p,'add');await p.evaluate(()=>setInsets(32,0,24,0,310));assert(await p.evaluate(()=>document.querySelector('[data-act=ok]').getBoundingClientRect().bottom<=innerHeight-310),'save hidden by the keyboard');await p.evaluate(()=>setInsets(0,0,0,0,0));await p.click('[data-act="ok"]');await p.waitForTimeout(700);await shot(p,'came');await p.clock.runFor(8000);
  await p.click('[data-go="set"]');await shot(p,'set0');await p.click('[data-sw="bubble"]');await p.clock.runFor(100);await p.waitForTimeout(500);await p.screenshot({path:out+'/set.png',fullPage:true});await p.click('[data-act="budget"]');await p.waitForTimeout(400);await shot(p,'budget');await p.click('[data-act="shut"]');await p.click('[data-act="start"]');await p.waitForTimeout(400);await shot(p,'start');await p.click('[data-act="shut"]');
  await p.click('[data-act="csv"]');assert((await p.evaluate(()=>calls.filter(c=>c[0]==='saveFile')[0][3])).startsWith('\ufeffالتاريخ'));
  assert.equal(await p.evaluate(()=>goBack()),true);assert.equal(await p.evaluate(()=>goBack()),false)},
  async dark(){const d=seed();d.settings.look='night';const p=await open(d);await shot(p,'dark');await p.click('[data-go="stats"]');await p.screenshot({path:out+'/dark2.png',fullPage:true});await p.click('.top [data-go="home"]');await p.click('[data-go="list"]');await shot(p,'dark4');await p.click('.add');await p.waitForTimeout(400);await shot(p,'dark3');await p.click('[data-act="cancel"]');await p.click('[data-go="home"]');await p.click('[data-go="set"]');await shot(p,'dark5')},
  async small(){const p=await open(seed(),{w:320,h:568}),fits=async n=>{await shot(p,n);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'sideways overflow '+n)};await fits('small');await p.click('.add');await p.clock.runFor(400);await p.waitForTimeout(400);await fits('small2');await p.click('[data-act="cancel"]');await p.click('[data-go="stats"]');await fits('small3');await p.click('.top [data-go="home"]');await p.click('[data-go="set"]');await fits('small4')},
  async quick(){const p=await open(seed(),{q:1});await p.waitForTimeout(300);await shot(p,'quick');assert(await p.evaluate(()=>$('sheet').scrollWidth<=innerWidth&&document.querySelector('.sh').getBoundingClientRect().left>=0),'quick entry cut at the side');await p.fill('#av','12');await p.click('[data-act="ok"]');await p.clock.runFor(1500);assert(await p.evaluate(()=>calls.some(c=>c[0]==='close')))},
  // swipes: home to its two sides, month to month, and down to close
  async swipe(){const p=await open(seed()),m=()=>p.evaluate(()=>mon),drag=async(x,y,dx,dy,n)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/2,y+dy/2,{steps:4});await p.mouse.move(x+dx,y+dy,{steps:4});if(n)await shot(p,n);await p.mouse.up();await p.waitForTimeout(550)};
  await drag(200,450,-30,0);assert(await p.locator('.home').count(),'a short swipe must go back');await drag(200,450,20,150);assert(await p.locator('.home').count());
  await drag(200,450,-120,0,'sw1');assert.equal(await p.evaluate(()=>tab),'list');assert(await p.isHidden('#sheet'));
  await drag(200,450,120,0);assert.equal(await m(),'2026-12','no month after this one');await drag(200,450,-120,0,'sw2');assert.equal(await m(),'2026-11');assert(await p.isHidden('#sheet'),'a swipe must not open what is under it');await drag(200,450,120,0);assert.equal(await m(),'2026-12');
  await p.click('.ctl [data-go="home"]');await drag(200,450,120,0);assert.equal(await p.evaluate(()=>tab),'stats');await drag(200,300,-120,0);assert.equal(await m(),'2026-11');assert.equal(await p.evaluate(()=>tab),'stats');await p.click('.top [data-go="home"]');
  await p.click('.add');await p.waitForTimeout(400);await p.evaluate(()=>{closeSheet();document.querySelector('.bye').getAnimations()[0].pause()});assert(await p.evaluate(()=>[...document.querySelectorAll('.bye clipPath')].every(c=>c.id)),'the falling house must keep its shutters in place');await p.evaluate(()=>document.querySelector('.bye').remove());await p.click('.add');await p.waitForTimeout(400);await drag(120,60,0,160,'sw3');assert(await p.isHidden('#sheet'));assert.equal(await p.locator('.bye').count(),0,'the closed page must go');
  await p.click('.add');await p.fill('#av','65');await p.waitForTimeout(400);await drag(120,60,0,160);assert.equal(await p.inputValue('#av'),'65','typed text must stay');await p.click('[data-act="cancel"]');
  await p.click('[data-go="set"]');await p.click('[data-act="budget"]');await p.waitForTimeout(400);await drag(200,60,0,160);assert(await p.isHidden('#pop'));
  // stills of a page on its way in
  await p.click('.top [data-go="home"]');await p.evaluate(()=>{go('stats');document.getAnimations().forEach(a=>{a.pause();a.currentTime=110})});await shot(p,'mv1');await p.evaluate(()=>{go('home');go('list');month('2026-11');document.getAnimations().forEach(a=>{a.pause();a.currentTime=60})});await shot(p,'mv2')},
  async still(){const c=await b.newContext({reducedMotion:'reduce'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(mock,seed());await p.goto(page0);await p.waitForTimeout(900);await p.click('.add');await p.click('[data-act="cancel"]');assert.equal(await p.locator('.bye').count(),0);assert(await p.locator('.home').count())},
  // someone who updates is asked once how to be spoken to
  async who(){const d=seed();delete d.settings.sex;const p=await open(d);assert(await p.isVisible('#who'));await shot(p,'who');await p.click('[data-sex="f"]');await p.waitForTimeout(500);assert(await p.isHidden('#pop'));await p.click('[data-go="set"]');assert((await p.innerText('[data-act="who"]')).includes('أنثى'));await p.click('[data-act="who"]');await p.waitForTimeout(500);await p.click('[data-sex="m"]');assert((await p.innerText('[data-act="who"]')).includes('ذكر'));
  const q=await open(null,{w:320,h:568});await shot(q,'who2');assert(await q.evaluate(()=>[...document.querySelectorAll('.gnd button')].every(b=>b.getBoundingClientRect().bottom<=innerHeight)),'first page cut on a small phone')},
  // the month in weeks, Friday to Thursday
  async weeks(){const T=(y,m,d)=>new Date(y,m,d,1).getTime(),mk=(start,items)=>({settings:{done:'1',look:'day',sex:'m',start},items,budgets:{'2026-01':440000}}),it=(n,v,at)=>({id:'wk0'+n,amount:v,name:'x',cat:'groc',at});
  // December 2026 starts on a Tuesday; the 18th is a Friday
  let p=await open(mk('1',[it(1,50000,T(2026,11,2)),it(2,120000,T(2026,11,11)),it(3,20000,T(2026,11,18))])),w=await p.evaluate(()=>weeks());
  assert.deepEqual(w.map(x=>x.n),[3,7,7,7,7]);assert(w.every((x,i)=>!i||new Date(x.a).getDay()===5));assert.equal(w.filter(x=>x.cur).length,1);
  assert.deepEqual(w.map(x=>x.plan),[42400,99400,99400,99400,99400]);assert(await p.evaluate(()=>{const n=Date.now;let ok=true;for(let d=0;d<800;d+=3){Date.now=()=>+new Date(2026,0,1+d,12);const w=weeks(),b=budget(now());ok=ok&&(Math.abs(sum(w.map(x=>({amount:x.plan})))-b)<=(w.every(x=>x.n===7)?400:0))&&w.every(x=>x.plan>0)&&w.filter(x=>x.cur).length===1}Date.now=n;return ok}),'the weeks must add up to the month');assert.deepEqual(await p.locator('.strip b').allInnerTexts(),['424','994','994','994','994']);assert.equal(await p.innerText('.strip .cur b'),'994');assert.deepEqual((await p.locator('.strip u').allInnerTexts()).map(x=>x.trim()),['500','0','1,200','200','0']);
  await shot(p,'wk1');await p.click('.strip');await shot(p,'wk2');await p.click('[data-act="shut"]');
  p=await open(mk('1',[it(1,230000,T(2026,11,18))]),{w:320,h:568});w=await p.evaluate(()=>weeks());assert(w[3].cur&&w[3].spent>w[3].plan);assert.equal(w[4].plan,99400,'a week keeps its amount whatever is spent');await p.click('.strip');await shot(p,'wk3');assert(await p.evaluate(()=>{const e=document.querySelector('#pop .body').getBoundingClientRect();return e.bottom<=innerHeight+1&&e.top>=document.querySelector('#pop .left').getBoundingClientRect().bottom}),'weeks cut on a small phone')},
  async splash(){const p=await open(seed(),{splash:1});await shot(p,'splash')}};
  // Each works on pages of its own, so they run side by side.
  const bad=(await Promise.all(Object.entries(tests).map(([n,f])=>f().then(()=>0,e=>{console.error(n+':',e);return 1})))).some(Boolean);
  await b.close();assert.deepEqual(errs,[]);if(bad)process.exit(1);console.log('all checks passed');
})().catch(e=>{console.error(e);process.exit(1)});
