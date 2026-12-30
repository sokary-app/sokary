// Drives the page in Chromium with a stand-in for the native side, checks the
// sums, and saves screenshots. Usage: node tools/preview.js <output folder>
const {chromium}=require('playwright'),assert=require('assert'),path=require('path');
const out=process.argv[2]||'.',page0='file://'+path.join(__dirname,'../app/src/main/assets/index.html');
const mock=seed=>{
  const st=seed||{settings:{},items:[],budgets:{}};window.calls=[];window.st=st;
  const srt=()=>st.items.sort((a,b)=>b.at-a.at);
  const N={all:()=>JSON.stringify({...st,items:srt(),overlay:!!st.ov,dark:!!st.dark,version:'1.0'}),put:(k,v)=>{st.settings[k]=v},
    save:j=>{const i=JSON.parse(j);st.items=st.items.filter(x=>x.id!==i.id);st.items.push(i);return true},remove:id=>{st.items=st.items.filter(x=>x.id!==id)},
    budget:(k,v)=>{st.budgets[k]=v;return true},bubble:on=>{st.ov=on;st.settings.bubble=on?'1':'0';setTimeout(refresh)}};
  window.Native=new Proxy({},{get:(_,k)=>(...a)=>{calls.push([k,...a]);return N[k]&&N[k](...a)}})};
const NOW=new Date(2026,11,18,16,20).getTime(),D=864e5;
const seed=()=>{const names=[['لبن','groc',45],['عيش فينو','bread',20],['فراخ','meat',210],['طماطم وخيار','veg',65],['كهربا','bills',480],['بنزين','move',300],['مسحوق غسيل','clean',185],['جبنة رومي','groc',160],['دوا الضغط','health',240],['درس الماث','edu',350],['موز','veg',40],['لبن','groc',45],['لحمة','meat',420],['بيتزا','eat',260]];
  const items=[];let n=0;for(let d=0;d<175;d++)for(let j=0;j<(d%3?1:2);j++){const x=names[(n*5+d)%names.length];items.push({id:'seed'+n++,amount:x[2]*100+(d%4)*500,name:x[0],cat:x[1],at:NOW-d*D-j*36e5-14e5})}
  return{settings:{done:'1',look:'day'},items,budgets:{'2026-07':700000}}};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(s,o={})=>{const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.clock.install({time:NOW});await p.addInitScript(mock,s);await p.goto(page0+(o.q?'?q':''));await p.clock.runFor(o.splash?0:2500);await p.waitForTimeout(500);return p};
  const shot=(p,n)=>p.screenshot({path:`${out}/${n}.png`});
  // first run
  let p=await open(null);await shot(p,'w1');await p.click('[data-wiz="1"]');await p.click('[data-wiz="2"]');assert.equal(await p.locator('#wv').count(),1,'empty budget must not pass');
  await p.fill('#wv','٨٠٠٠');assert.equal(await p.inputValue('#wv'),'8000');await shot(p,'w2');await p.click('[data-wiz="2"]');await p.click('[data-day="25"]');await shot(p,'w3');await p.click('[data-wiz="3"]');await shot(p,'w4');await p.click('[data-act="wb"]');await p.clock.runFor(100);await p.click('[data-wiz="4"]');
  assert.deepEqual(await p.evaluate(()=>st.budgets),{'2026-11':800000});await shot(p,'empty');
  // record
  await p.click('.add');await p.click('[data-act="ok"]');assert(await p.isVisible('#ae'));
  await p.fill('#av','45.5');await p.fill('#nv','اللبن');assert.equal(await p.getAttribute('[aria-pressed=true][data-pick]','data-pick'),'groc');await p.click('[data-act="ok"]');
  assert.equal(await p.evaluate(()=>st.items[0].amount),4550);assert((await p.innerText('.left .big')).includes('7,954.5'));
  // wrong name must stay text
  await p.click('.add');await p.fill('#av','10');await p.fill('#nv','<img src=x onerror=alert(1)>');await p.click('[data-date="1"]');await p.click('[data-act="ok"]');assert.equal(await p.locator('#app img').count(),0);
  await p.click('.last');await p.clock.runFor(100);await p.click('[data-act="del"]');assert.equal(await p.evaluate(()=>st.items.length),1);await p.click('#toast button');assert.equal(await p.evaluate(()=>st.items.length),2);
  await p.click('.add');await p.fill('#av','9000');await p.click('[data-act="ok"]');assert(await p.locator('.home.over').count());await p.clock.runFor(3000);await shot(p,'over');
  // touch feedback: one per press, and the right one
  p=await open(seed());const felt=async f=>{await p.evaluate(()=>{calls.length=0});await f();return p.evaluate(()=>calls.filter(c=>c[0]==='feel').map(c=>c[1]).join())};
  const feels=async(want,f)=>assert.equal(await felt(f),want);
  await feels('',()=>p.click('#nav [data-go="home"]'));await feels('tap',()=>p.click('#nav [data-go="stats"]'));await feels('',()=>p.click('[data-mon="-1"]'));
  await feels('tap',()=>p.click('.add'));await feels('no',()=>p.click('[data-act="ok"]'));await feels('pick',()=>p.click('[data-pick="veg"]'));await feels('',()=>p.click('[data-pick="veg"]'));await p.fill('#av','5');await feels('done',()=>p.click('[data-act="ok"]'));
  await p.click('.add');await p.fill('#av','6000');await feels('heavy',()=>p.click('[data-act="ok"]'));
  await p.click('#nav [data-go="home"]');await p.click('.last');await feels('heavy',()=>p.click('[data-act="del"]'));await feels('done',()=>p.click('#toast button'));
  await p.click('#nav [data-go="set"]');await feels('off',()=>p.click('[data-sw="sound"]'));await feels('on',()=>p.click('[data-sw="sound"]'));await feels('',()=>p.click('[data-seg="look"][data-v="night"]'));await feels('',()=>p.click('[data-act="start"]'));await feels('',()=>p.click('[data-day="5"]'));await p.click('[data-act="budget"]');await p.fill('#bv','');await feels('',()=>p.click('[data-act="budgetOk"]'));await p.fill('#bv','7500');await feels('',()=>p.click('[data-act="budgetOk"]'));
  // a day's dot, and the coin's size at both ends
  p=await open(seed());await p.click('[data-dot]:not([disabled])');assert((await p.innerText('#dr')).includes('1 ديسمبر'));
  assert(await p.evaluate(()=>cutAt(.5)>99.9&&cutAt(.5)<100.1&&cutAt(.25)>cutAt(.75)));
  // a full history
  p=await open(seed());await shot(p,'home');const total=await p.evaluate(()=>{const a=+new Date(2026,11,1);return st.items.filter(i=>i.at>=a).reduce((n,i)=>n+i.amount,0)});
  await p.click('[data-go="stats"]');assert.equal(await p.evaluate(()=>sum(by(of(mon)).map(x=>({amount:x[1]})))),total);await p.screenshot({path:out+'/stats.png',fullPage:true});
  await p.click('[data-mon="-1"]');await p.screenshot({path:out+'/stats2.png',fullPage:true});
  await p.click('#nav [data-go="list"]');await shot(p,'list');await p.fill('#find','فراخ');await shot(p,'find');await p.fill('#find','');
  await p.click('.add');await p.clock.runFor(100);await p.fill('#av','65');await p.fill('#nv','طماطم');await p.waitForTimeout(400);await shot(p,'add');await p.click('[data-act="cancel"]');
  await p.click('[data-go="set"]');await p.click('[data-sw="bubble"]');await p.clock.runFor(100);await p.screenshot({path:out+'/set.png',fullPage:true});
  await p.click('[data-act="csv"]');assert((await p.evaluate(()=>calls.filter(c=>c[0]==='saveFile')[0][3])).startsWith('\ufeffالتاريخ'));
  assert.equal(await p.evaluate(()=>goBack()),true);assert.equal(await p.evaluate(()=>goBack()),false);
  const dark=seed();dark.settings.look='night';p=await open(dark);await shot(p,'dark');await p.click('[data-go="stats"]');await p.screenshot({path:out+'/dark2.png',fullPage:true});await p.click('.add');await shot(p,'dark3');
  p=await open(seed(),{w:320,h:568});await shot(p,'small');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'sideways overflow');await p.click('.add');await p.clock.runFor(100);await shot(p,'small2');
  p=await open(seed(),{q:1});await shot(p,'quick');await p.fill('#av','12');await p.click('[data-act="ok"]');await p.clock.runFor(1500);assert(await p.evaluate(()=>calls.some(c=>c[0]==='close')));
  p=await open(seed(),{splash:1});await shot(p,'splash');
  await b.close();assert.deepEqual(errs,[]);console.log('all checks passed');
})().catch(e=>{console.error(e);process.exit(1)});
