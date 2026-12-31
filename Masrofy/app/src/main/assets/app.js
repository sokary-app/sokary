'use strict';
const $=id=>document.getElementById(id),Q=location.search.startsWith('?q'),R=document.documentElement;
const CATS=[['groc','بقالة'],['veg','خضار وفاكهة'],['meat','لحوم وفراخ'],['bread','عيش ومخبوزات'],['clean','منظفات'],['bills','فواتير'],['move','مواصلات'],['health','أدوية وعلاج'],['eat','أكل بره'],['edu','مدارس ودروس'],['rent','إيجار وأقساط'],['wear','لبس'],['fix','أجهزة وصيانة'],['fun','خروج وهدايا'],['other','حاجات تانية']];
const CN=Object.fromEntries(CATS),cat=k=>CN[k]?k:'other';
// First words that give the kind away. What the user chose before always wins over this list.
const WORDS={
veg:'خضار فاكهه طماطم بطاطس بصل توم خيار جزر فلفل كوسه بتنجان باذنجان ملوخيه بسله فاصوليا سبانخ كرنب قرنبيط خس جرجير بقدونس كزبره ليمون موز تفاح برتقال يوسفي مانجا مانجو عنب بطيخ شمام جوافه فراوله كمتري خوخ مشمش رمان تين بلح كنتالوب',
meat:'لحمه لحم فراخ فرخه بانيه كفته كبده سجق بسطرمه لانشون سمك جمبري تونه بط حمام ارانب استيك برجر مفروم اوراك صدور جزار فسيخ رنجه',
bread:'عيش خبز فينو توست بقسماط كرواسون باتيه مخبز فطير قرص كيك جاتوه حلويات بسبوسه كنافه',
clean:'صابون مسحوق منظف منظفات كلور ديتول برسيل اريال تايد مناديل اسفنج شامبو معجون مكنسه ممسحه فنيك معطر داوني بريل فيري ليفه حفاضات بامبرز',
bills:'كهربا كهرباء نور ميه مياه غاز انبوبه فاتوره نت انترنت تليفون موبايل رصيد كارت شحن باقه اشتراك',
rent:'ايجار قسط اقساط جمعيه صيانه_العماره بواب',
move:'بنزين سولار تاكسي اوبر كريم مواصلات ميكروباص اتوبيس مترو قطر توكتوك جراج زيت_عربيه عربيه',
health:'دوا دواء ادويه علاج دكتور صيدليه كشف تحاليل تحليل اشعه بنادول مسكن فيتامين حقنه انسولين مضاد',
edu:'مدرسه مدارس درس دروس كتاب كتب كراسه كراريس كشكول اقلام قلم حضانه مصاريف جامعه سنتر ملزمه شنطه_مدرسه',
eat:'مطعم بيتزا كشري شاورما كنتاكي ماكدونالدز ماك دليفري طلبات فول طعميه كافيه قهوه_بره حواوشي كريب',
wear:'قميص بنطلون فستان جزمه كوتشي شراب جاكيت تيشيرت عبايه طرحه هدوم لبس بيجامه شبشب ملابس',
fix:'سباك كهربائي نجار نقاش صيانه تصليح تلاجه غساله بوتاجاز خلاط مكواه لمبه لمبات مروحه تكييف سخان شاشه',
fun:'هديه هدايا سينما خروجه لعبه لعب ملاهي نادي رحله مصيف عيديه سبوع',
groc:'لبن جبنه زبادي بيض رز سكر شاي زيت سمنه زبده مكرونه عدس دقيق ملح بهارات قهوه نسكافيه صلصه مربي عسل حلاوه لوبيا شيبسي بسكوت شوكولاته عصير بيبسي كولا قشطه خل بقاله سوبرماركت كارفور تموين'};
const norm=s=>s.toLowerCase().replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
const DICT={};for(const k in WORDS)for(const w of WORDS[k].split(' '))DICT[norm(w.replace(/_/g,' '))]=k;
const AR='يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' '),DAYS='الأحد الاثنين الثلاثاء الأربعاء الخميس الجمعة السبت'.split(' ');
const DAY=864e5,MAX=1e9;

/* ---------- data ---------- */
let D={settings:{},items:[],budgets:{},things:[]},raw='';
let tab='home',mon='',find='',seek=false,flt='',pick=-1,rest=false,limit=80,wiz=null,ed=null,saved=null;
const pull=()=>{const s=Native.all();if(s===raw)return false;raw=s;const o=JSON.parse(s);D={...o,settings:o.settings||{},items:o.items||[],budgets:o.budgets||{},things:o.things||[]};return true};
const S=(k,d)=>D.settings[k]===undefined?d:D.settings[k];
const start=()=>Math.max(1,Math.min(28,+S('start',1)||1));
const p2=n=>String(n).padStart(2,'0'),kOf=(y,m)=>{const d=new Date(y,m,1);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
const keyOf=t=>{const d=new Date(t);return kOf(d.getFullYear(),d.getMonth()-(d.getDate()<start()?1:0))};
const shift=(k,n)=>{const[y,m]=k.split('-');return kOf(+y,+m-1+n)};
const range=k=>{const[y,m]=k.split('-');return[+new Date(+y,m-1,start()),+new Date(+y,+m,start())]};
const now=()=>keyOf(Date.now());
const fixed=k=>{const ks=Object.keys(D.budgets).sort();if(!ks.length)return 0;let v=D.budgets[ks[0]];for(const x of ks)if(x<=k)v=D.budgets[x];return v};
const things=k=>D.things.filter(t=>t.kind===k),extras=(k=now())=>{const[a,z]=range(k);return things('extra').filter(x=>x.at>=a&&x.at<z)};
const budget=k=>{const b=fixed(k);return b&&b+sum(extras(k))};
const inside=(a,b)=>D.items.filter(i=>i.at>=a&&i.at<b),of=k=>inside(...range(k));
const sum=l=>l.reduce((n,i)=>n+i.amount,0);
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d},apart=(a,b)=>Math.round((day0(b)-day0(a))/DAY);
const by=l=>{const m={};for(const i of l){const c=cat(i.cat);m[c]=(m[c]||0)+i.amount}return Object.entries(m).sort((a,b)=>b[1]-a[1])};
// The fixed expenses of this month. One added after its day has passed begins next month, unless it is paid in this one.
const bills=()=>{const k=now(),[y,m]=k.split('-'),l=of(k);return things('bill').map(b=>({...b,due:+new Date(+y,m-1+(b.day<start()?1:0),b.day),paid:l.find(i=>i.bill===b.id)})).filter(b=>b.paid||b.due>=day0(b.at)).sort((a,b)=>a.due-b.due)};
const billNamed=n=>norm(n)&&bills().find(b=>!b.paid&&norm(b.name)===norm(n));
// What a purchase takes from daily life: nothing for a fixed expense, but for what it cost above its usual amount.
const own=l=>{const m={};for(const b of things('bill'))m[b.id]=b.amount;return l.reduce((n,i)=>n+Math.max(0,i.amount-(m[i.bill]||0)),0)};
// The money for daily life this month and what went out of it. Same rules as Store.month().
const life=()=>{const k=now(),b=budget(k);return{free:b?b-sum(bills()):0,used:own(of(k))}};
const mood=(spent,b,el)=>{if(!b)return'ok';const r=spent/b;return r>=1?'over':r>=.85||(r>.3&&r>el+.15)?'care':'ok'};

/* ---------- words ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=p=>(p/100).toLocaleString('en-US',{maximumFractionDigits:2});
const count=(n,one,two,few)=>n===1?one:n===2?two:n+' '+(n>=3&&n<=10?few:one);
const cnt=n=>n?count(n,'حاجة واحدة','حاجتين','حاجات').replace(/^(\d\d+) حاجة واحدة$/,'$1 حاجة'):'مفيش حاجات';
const ago=t=>{const m=Math.max(0,Math.floor((Date.now()-t)/6e4));if(m<2)return'دلوقتي';if(m<60)return'من '+count(m,'دقيقة','دقيقتين','دقايق');const n=apart(t,Date.now());if(!n)return'من '+count(Math.floor(m/60),'ساعة','ساعتين','ساعات');return n===1?'امبارح':'من '+count(n,'يوم','يومين','أيام')};
const dm=t=>{const d=new Date(t);return d.getDate()+' '+AR[d.getMonth()]};
const dayName=t=>{const n=apart(t,Date.now());return n===0?'النهارده':n===1?'امبارح':DAYS[new Date(t).getDay()]+' '+dm(t)};
const monName=k=>{const[a,b]=range(k);if(start()===1){const d=new Date(a);return AR[d.getMonth()]+(d.getFullYear()===new Date().getFullYear()?'':' '+d.getFullYear())}return dm(a)+' – '+dm(b-DAY/2)};
const label=i=>i.name||CN[cat(i.cat)];
const ic=k=>`<svg class="ic" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const digits=s=>String(s).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/[,٬،\s]/g,'');
const piastres=s=>{const v=digits(s);if(!/^(\d+\.?\d*|\.\d+)$/.test(v))return 0;const n=Math.round(parseFloat(v)*100);return n>0&&n<=MAX?n:0};
const typed=e=>{const v=digits(e.value).replace(/[^\d.]/g,'');const[a,...b]=v.split('.');const w=a.slice(0,8)+(b.length?'.'+b.join('').slice(0,2):'');if(w!==e.value)e.value=w};

/* ---------- touch feedback ---------- */
// The sensations are listed in Feel.java. Only moves that matter have one, and settings have none but the switches and the way in.
const quiet=()=>tab==='set'&&!wiz&&$('sheet').hidden,feel=k=>{if(!quiet()||k==='on'||k==='off')Native.feel(k)};
const press=b=>{const d=b.dataset;if(b.getAttribute('aria-pressed')==='true'||b.hasAttribute('aria-current'))return;
  if('new'in d||d.go==='set'||(d.go&&b.closest('.ctl')))Native.feel('tap');else if(d.pick||d.date||d.day||d.sex)feel('pick')};

/* ---------- shell ---------- */
// The wording for a man or for a woman.
const her=()=>S('sex')==='f',y=(m,f)=>her()?f:m;
let tT;
window.toast=(t,undo)=>{const e=$('toast');e.innerHTML=`<span>${esc(t)}</span>`+(undo?`<button>${y('رجّعها','رجّعيها')}</button>`:'');if(undo)e.lastChild.onclick=()=>{e.className='';feel('done');undo()};e.className='on';clearTimeout(tT);tT=setTimeout(()=>e.className='',undo?5500:2600)};
window.setInsets=(t,r,b,l,k)=>{for(const[n,v]of[['t',t],['r',r],['b',k?0:b],['l',l],['k',k]])R.style.setProperty('--i'+n,v+'px');if(k)setTimeout(()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT')a.scrollIntoView({block:'nearest'})},60)};
const night=()=>{const l=S('look','auto');return l==='night'||(l==='auto'&&!!D.dark)};
// Dark clock on a light sky, dark buttons on a light wall.
const bars=()=>{const n=night(),up=!$('pop').hidden,sh=!$('sheet').hidden,g=stage(share());
  if(up)return Native.bars(true,!n);if(sh)return Native.bars(!Q&&g<2,!n);
  if(wiz)return Native.bars(true,!n&&(wiz.n===1||wiz.n===2));
  Native.bars(tab==='home'?g<2:!n&&!seek,seek&&tab==='list'&&!n)};
window.refresh=()=>{if(pull()||!Q)draw()};
window.goBack=()=>{if(!$('pop').hidden){act.shut();return true}if(!$('sheet').hidden){if(Q)return false;closeSheet();return true}if(wiz&&wiz.n>0){wiz.n--;way='wzr';draw();return true}if(!wiz&&seek){act.seek();return true}if(!wiz&&tab!=='home'){go('home');return true}if(saved){unsave();return true}return false};
// How the next page comes in, as a class on #app for one drawing only: from the right, the left, above, or home. See app.css.
let way='';
const go=t=>{way=t===tab?'':({list:'inr',stats:'inl',set:'ind',want:'ind'})[t]||'inh';tab=t;limit=80;pick=-1;rest=false;seek=false;find='';saved=null;if(t==='home'||t==='set'||t==='want')flt='';draw();scrollTo(0,0)};
const draw=()=>{
  R.className=(night()?'night':'')+(Q?' quick':'');$('app').className=way;way='';
  if(Q)return bars();
  if(!S('done')&&!wiz)wiz={n:0,start:1,fixed:''};
  if(wiz)welcome();else{
    if(!mon||mon>now())mon=now();
    $('app').innerHTML=({home,list,stats,set,want})[tab]();
    if(tab==='stats')wire();
    if(tab==='want')wantWire();
    if($('find'))$('find').oninput=e=>{find=e.target.value;limit=80;const o=sought();$('sum').innerHTML=o[0];$('found').innerHTML=o[1]};
  }
  bars()};
// The part of the month's money still left. With no amount set, the house is simply awake.
const share=(k=now())=>{const b=budget(k);if(b&&k===now()){const{free,used}=life();return free>0?Math.max(0,1-used/free):0}return b?Math.max(0,1-sum(of(k))/b):1};
const ib=(attr,icon,t)=>`<button class="ib" ${attr} aria-label="${t}">${ic(icon)}</button>`;
const headr=(t,b)=>`<header class="top"><h1>${t}</h1>${b}</header>`;
const ctl=()=>{const b=(t,i,n)=>tab===t?ib('data-go="home"','home','الرئيسية'):ib(`data-go="${t}"`,i,n);return`<nav class="ctl">${b('list','list','المشتريات')}<button class="add" data-new aria-label="${y('سجل','سجلي')} حاجة">${ic('plus')}</button>${b('stats','stats','الإحصائيات')}</nav>`};
const win=(on,k,c='')=>`<span class="wn ${on?'on':''} ${c}">${ic(k)}</span>`;
const roof=inner=>`<div class="roof"><svg viewBox="0 0 390 96" aria-hidden="true"><path class="rd" d="M286 0h32v60h-32Z"/><path class="rf" d="M10 84L58 14H332L380 84Z"/><path class="rl" d="M27 64H363M42 40H348"/></svg>${inner}</div>`;
const months=()=>`<div class="mon"><button data-mon="-1" aria-label="الشهر اللي قبله">${ic('prev')}</button><b>${monName(mon)}</b><button data-mon="1" aria-label="الشهر اللي بعده"${mon>=now()?' disabled':''}>${ic('next')}</button></div>`;

/* ---------- home ---------- */
const big=t=>`<span class="big${t.length>9?' s':t.length>6?' l':''}">${t}</span>`;
// The month's money, a week at a time, Friday to Thursday. The month's first and last weeks can be short and get less.
// A week's part depends on its days alone, never on what was spent. Whole weeks get the same; the short ones share the rest, so the parts add up to the month.
// Fixed expenses are set aside first. Money added to the month goes to the days from then on, so a week gone by keeps its part.
const weeks=()=>{const k=now(),[a,z]=range(k),all=life().free,add=extras(k),more=sum(add),b=Math.max(0,Math.min(all,all-more)),t=Date.now(),l=[];
  for(let x=a;x<z;){const e=Math.min(z,at(x,7-(new Date(x).getDay()+2)%7));l.push({a:x,e,n:apart(x,e),cur:t>=x&&t<e,past:t>=e,spent:own(inside(x,e))});x=e}
  const full=Math.round(b*7/apart(a,z)/100)*100,odd=l.filter(w=>w.n<7);let rest=b,days=odd.reduce((n,w)=>n+w.n,0);
  for(const w of l)if(w.n===7)rest-=w.plan=full;
  for(const w of odd){w.plan=days===w.n?rest:Math.round(rest*w.n/days/100)*100;rest-=w.plan;days-=w.n}
  for(const x of add){let sum=Math.round(x.amount*Math.max(0,all-b)/more),from=day0(x.at),left=apart(from,z);for(const w of l){const n=apart(Math.max(from,w.a),w.e);if(n<=0)continue;const v=n===left?sum:Math.round(sum*n/left/100)*100;w.plan+=v;sum-=v;left-=n}}
  return l};
const askWeeks=()=>{const d=(a,b)=>{const x=dm(a),y=dm(b);return a===b?x:new Date(a).getMonth()===new Date(b).getMonth()?new Date(a).getDate()+' – '+y:x+' – '+y};
  pop(over('أسبوع بأسبوع','من الجمعة للخميس',`<div class="wks">${weeks().map(w=>{const o=w.spent-w.plan,r=w.plan?Math.min(100,w.spent/w.plan*100):w.spent?100:0;
    return`<div class="wk${w.cur?' cur':w.past?' past':''}${o>0?' much':''}"><span><b>${w.cur?'الأسبوع ده':w.past?'خلص':'جاي'}</b>${d(w.a,at(w.e,-1))}</span><span><b>${w.cur||w.past?num(w.spent)+' من ':''}${num(w.plan)} ج</b>${w.cur||w.past?(o>0?'زيادة ':'فاضل ')+num(Math.abs(o))+' ج':count(w.n,'يوم واحد','يومين','أيام')}</span>${w.cur||w.past?`<i><u style="width:${r}%"></u></i>`:''}</div>`}).join('')}</div><p>مبلغ كل أسبوع ثابت على حسب أيامه، ومجموعهم مصروف الشهر${bills().length?' بعد الثابتة':''}.</p>`,'long'))};
const home=()=>{
  const k=now(),[a,z]=range(k),spent=sum(of(k)),b=budget(k),t=Date.now(),days=Math.max(1,apart(t,z)),m=mood(...pace()),left=b-spent,p=share(),g=stage(p),last=D.items[0],over=b&&left<=0,wait=b?bills().filter(x=>!x.paid):[],kept=sum(wait),next=wait.find(x=>apart(t,x.due)<=3);
  const say=!b?'اتصرف الشهر ده':over?'المصروف خلص، والبيت نام':p<=0?'اللي فاضل محجوز للثابتة':p<.25?y('خد','خدي')+' بالك، الليل قرّب':m==='care'?y('خد','خدي')+' بالك، الصرف أسرع من الشهر':spent?'فاضل في البيت':'البيت صاحي';
  const sub=!b?`<button class="chip" data-act="budget">${ic('wallet')}${y('حدد','حددي')} مصروف الشهر</button>`:over&&left<0?`${y('صرفت','صرفتي')} ${num(-left)} ج زيادة`:kept?`من ${num(b)} ج، و${num(kept)} محجوزين للثابتة`:spent?`من ${num(b)} ج`:'شهر جديد، بداية جديدة';
  const strip=b?`<button class="strip" data-act="weeks"><span>مصروف كل أسبوع${bills().length?' بعد الثابتة':''}، وتحته اللي اتصرف منه</span><span class="row">${weeks().map(w=>{const x=new Date(w.a).getDate(),e=new Date(at(w.e,-1)).getDate();
    return`<i class="${w.cur?'cur':w.past?'past':''}${w.spent>w.plan?' much':''}">${x===e?x:x+' – '+e}<b>${num(w.plan)}</b><u style="--w:${w.plan?Math.min(100,w.spent/w.plan*100):w.spent?100:0}%">${ic('cart')}${Math.round(w.spent/100).toLocaleString('en-US')}</u></i>`}).join('')}</span></button>`:'';
  const info=saved?`<div class="came"><b dir="auto">دخل البيت: ${esc(saved.name||CN[saved.cat])}</b><span>${num(saved.amount)} ج، ${CN[saved.cat]}</span></div><div class="after"><button class="ghost" data-act="undo">${y('رجّعها','رجّعيها')}</button><button class="btn" data-new>${ic('plus')}حاجة كمان</button></div>`
    :`<div class="info">${last?`<button class="last" data-edit="${last.id}"><span>آخر حاجة دخلت البيت</span><b dir="auto">${esc(label(last))}، ${num(last.amount)} ج</b></button>`:`<button class="last" data-new><span>أول حاجة في الشهر</span><b>${y('سجلها','سجليها')}</b></button>`}${next&&!over?`<button class="per due" data-pay="${next.id}"><span>${ic('bill')}${apart(t,next.due)<0?'متأخر من '+dm(next.due):apart(t,next.due)===0?'ميعاده النهارده':apart(t,next.due)===1?'ميعاده بكرة':'ميعاده '+dm(next.due)}</span><b dir="auto">${esc(next.name)}، ${num(next.amount)} ج</b></button>`:`<div class="per"><span>${over?'البيت يصحى بعد':'فاضل على الشهر'}</span><b>${count(days,'يوم واحد','يومين','أيام').replace(/^(\d\d+) يوم واحد$/,'$1 يوم')}</b></div>`}</div>${ctl()}`;
  return`<main class="scr fix home g${g} ${m}">${LAND(g)}${headr(dm(t),`<span class="fx"><button class="ib" data-go="want" aria-label="قايمة المشتريات">${ic('want')}${things('want').length?`<em class="dot">${things('want').length}</em>`:''}</button>${ib('data-go="set"','set','الضبط')}</span>`)}<div class="left"><span>${say}</span>${big(num(b?Math.max(0,left):spent))}<span>${sub}</span>${strip}</div><div class="yard">${HOUSE(p,saved?'got':'',saved?BAG(saved.cat):'')}</div><section class="gnd">${info}</section></main>`};
let sT;
const unsave=()=>{clearTimeout(sT);saved=null;draw()};
const arrive=i=>{go('home');saved=i;draw();clearTimeout(sT);sT=setTimeout(()=>{if(saved===i){saved=null;if($('sheet').hidden&&$('pop').hidden&&tab==='home')draw()}},7000)};

/* ---------- list: every day is a floor ---------- */
const item=(i,t)=>`<button class="it" data-edit="${i.id}">${win(0,cat(i.cat))}<span class="g"><b dir="auto">${esc(label(i))}</b><span>${t}</span></span><b class="v">${num(i.amount)} ج</b></button>`;
const list=()=>{
  if(seek)return search();
  let l=of(mon);if(flt)l=l.filter(i=>cat(i.cat)===flt);
  const tot={};for(const i of l){const d=day0(i.at);tot[d]=(tot[d]||0)+i.amount}
  let h=flt?`<button class="only" data-flt="">${ic(flt)}<b>${CN[flt]}</b><span>${num(sum(l))} ج</span>${ic('x')}</button>`:'',cur=0;
  for(const i of l.slice(0,limit)){const d=day0(i.at);if(d!==cur){h+=`<div class="floor"><span>${dayName(i.at)}</span><span>${num(tot[d])} ج</span></div>`;cur=d}h+=item(i,apart(i.at,Date.now())?CN[cat(i.cat)]:ago(i.at))}
  if(!l.length)h+=`<div class="none">${win(0,'cart')}<b>${flt?'مفيش حاجة من النوع ده':'البيت فاضي الشهر ده'}</b><span>زرار + بيدخّل أول حاجة</span></div>`;
  return`<main class="scr sky">${headr('المشتريات',ib('data-act="seek"','search',y('دور','دوري')+' على حاجة'))}<div class="bld">${roof(months())}<div class="wall"><div class="in">${h}${l.length>limit?'<button class="more" data-act="more">أقدم من كده</button>':''}</div></div></div><div class="base">${ctl()}</div></main>`};
const sought=()=>{
  const q=norm(find);if(!q)return['',''];
  const l=D.items.filter(i=>norm(i.name+' '+CN[cat(i.cat)]).includes(q)),here=l.length&&l.every(i=>keyOf(i.at)===now());
  if(!l.length)return['<span>مفيش حاجة بالاسم ده</span>',`<div class="none"><b>${y('جرب','جربي')} كلمة أقصر</b></div>`];
  return[`<span dir="auto">«${esc(find.trim())}» خد منك${here?' الشهر ده':''}</span><b>${num(sum(l))} ج</b><span>${count(l.length,'مرة واحدة','مرتين','مرات').replace(/^(\d\d+) مرة واحدة$/,'$1 مرة')}${here?'':' من أول التسجيل'}</span>`,l.slice(0,limit).map(i=>item(i,dayName(i.at))).join('')+(l.length>limit?'<button class="more" data-act="more">أقدم من كده</button>':'')]};
const search=()=>{const o=sought();return`<main class="scr paper"><div class="hd g2">${LAND(2)}${headr('بندور على إيه؟',ib('data-act="seek"','x','قفل'))}<label class="find">${ic('search')}<input id="find" placeholder="لبن، كهربا، لحوم" aria-label="اسم الحاجة" value="${esc(find)}" autocomplete="off" enterkeyhint="search"></label><div class="mini">${HOUSE(.3)}<div class="sum" id="sum">${o[0]}</div></div></div><div id="found" class="hits">${o[1]}</div></main>`};

/* ---------- stats: the house from inside, a room for each kind ---------- */
const daily=()=>{const[a,z]=range(mon),n=apart(a,z),v=Array(n).fill(0);for(const i of of(mon))v[apart(a,i.at)]+=i.amount;return{a,n,v}};
const at=(a,i)=>{const d=new Date(a);d.setDate(d.getDate()+i);return+d};
const fact=(i,v,t)=>`<div>${ic(i)}<b>${v}</b><span>${t}</span></div>`;
const stats=()=>{
  const l=of(mon),all=sum(l),cur=mon===now(),b=budget(mon),rank=by(l),few=rank.length>5&&!rest?4:rank.length;
  const end=mon>shift(now(),-4)?now():mon,ms=[3,2,1,0].map(i=>shift(end,-i));
  const row=`<div class="row4">${ms.map(k=>`<button data-mk="${k}" aria-pressed="${k===mon}" aria-label="${monName(k)}: اتصرف ${num(sum(of(k)))} ج">${HOUSE(share(k))}<span>${AR[+k.split('-')[1]-1]}</span></button>`).join('')}</div>`;
  const page=(rooms,more)=>`<main class="scr sky stats">${headr('أكبر أوضة بتصرف',ib('data-go="home"','x','قفل'))}<div class="bld">${roof(months())}<div class="rooms"><div class="in">${rooms}</div></div></div><section class="gnd">${row}${more}</section></main>`;
  if(!l.length)return page(`<div class="none">${win(0,'cart')}<b>مفيش أرقام للشهر ده</b><span>أول ما تتسجل مشتريات، الأوض بتظهر هنا</span></div>`,'');
  const[a,z]=range(mon),n=cur?apart(a,Date.now())+1:apart(a,z),H=Math.max(250,Math.min(540,innerHeight-350)),shown=rank.slice(0,few),part=sum(shown.map(x=>({amount:x[1]})));
  const rooms=shown.map(([c,v],i)=>`<button class="room r${i%4}" data-cat="${c}" style="height:${Math.max(70,Math.round((H-(few<rank.length?54:0))*v/part))}px">${ic(c)}<span><span>${CN[c]}${lim(c)?v>lim(c)?`، عدّت حدها ${num(lim(c))}`:`، حدها ${num(lim(c))}`:''}</span><b>${num(v)}</b></span></button>`).join('')+(few<rank.length?`<button class="room etc" data-act="rest"><span>${rank.slice(few,few+4).map(x=>ic(x[0])).join('')}</span><b>${count(rank.length-few,'أوضة كمان','أوضتين كمان','أوض كمان').replace(/^(\d\d+) أوضة كمان$/,'$1 أوضة كمان')}، ${num(all-part)}</b>${ic('down')}</button>`:'');
  // A month still running is compared with the same number of days of the month before.
  const pa=range(shift(mon,-1)),prev=sum(inside(pa[0],cur?Math.min(pa[1],at(pa[0],n)):pa[1])),d=all-prev,rep={},{v}=daily(),mx=Math.max(...v),mid=Math.floor(v.length/2);
  for(const i of l){if(!i.name)continue;const k=norm(i.name)||i.name,r=rep[k]=rep[k]||{n:0,v:0,name:i.name,cat:cat(i.cat)};r.n++;r.v+=i.amount}
  const often=Object.values(rep).filter(r=>r.n>1).sort((x,y)=>y.n-x.n||y.v-x.v).slice(0,5);
  return page(rooms,`<div class="facts">${fact('wallet',num(all),b?Math.round(all/b*100)+'% من المصروف':'الإجمالي')}${fact('avg',num(Math.round(all/n/100)*100),'في اليوم')}${prev?fact(Math.abs(d)<100?'same':d>0?'up':'down',num(Math.abs(d)),(Math.abs(d)<100?'زي':d>0?'أكتر من':'أقل من')+(cur?' نفس أيام '+AR[+shift(mon,-1).split('-')[1]-1]:' '+AR[+shift(mon,-1).split('-')[1]-1])):fact('cart',l.length,'مشتريات')}</div>
<div class="cel"><h2>${ic('cal')}يوم بيوم</h2><div class="read" id="rd"></div><div class="cols" id="cd">${v.map(x=>`<i><u style="height:${x?Math.max(3,x/mx*100):0}%"></u></i>`).join('')}</div><div class="ax"><span>${dm(a)}</span><span>${dm(at(a,mid))}</span><span>${dm(z-DAY/2)}</span></div></div>
${often.length?`<div class="cel"><h2>${ic('often')}بتدخل البيت كتير</h2>${often.map(r=>`<div class="it">${win(0,r.cat)}<span class="g"><b dir="auto">${esc(r.name)}</b><span>${count(r.n,'مرة','مرتين','مرات').replace(/^(\d\d+) مرة$/,'$1 مرة')}</span></span><b class="v">${num(r.v)} ج</b></div>`).join('')}</div>`:''}`)};
const wire=()=>{const e=$('cd');if(!e)return;const{a,v}=daily();
  const show=()=>{const i=pick<0?v.indexOf(Math.max(...v)):pick;$('rd').innerHTML=(pick<0?'أعلى يوم: ':'')+`${dayName(at(a,i))}، <b>${num(v[i])} ج</b>`;[...e.children].forEach((x,j)=>x.className=j===i?'on':'')};
  e.onpointerdown=e.onpointermove=ev=>{if(ev.type==='pointermove'&&!ev.buttons&&ev.pointerType!=='mouse')return;const r=e.getBoundingClientRect(),n=v.length,i=Math.max(0,Math.min(n-1,Math.floor((r.right-ev.clientX)/r.width*n)));if(i!==pick){pick=i;show()}};show()};

/* ---------- settings: a lit window is on, a closed shutter is off ---------- */
const pane=(attr,on,k,t,v)=>`<button class="pane" ${attr}><span class="wn on">${ic(k)}<i class="shade"></i>${on?'':ic(k)}</span><em></em><b>${t}</b><span>${v}</span></button>`;
const sw=(k,on,icon,t,yes='شغال')=>pane(`role="switch" aria-checked="${on}" data-sw="${k}"`,on,icon,t,on?yes:'مقفول');
const seg=(k,name,opts,v)=>`<div class="seg" role="group" aria-label="${name}">${opts.map(([x,h,t])=>`<button data-seg="${k}" data-v="${x}" aria-pressed="${String(v)===x}" aria-label="${t}">${h}</button>`).join('')}</div>`;
let tried=false;
const help=()=>tried&&!D.overlay?`<div class="note"><span>الزر العائم محتاج إذن «الظهور فوق التطبيقات الأخرى». لو الإذن مقفول ومش بيتفتح: إعدادات التطبيق، بعدين ⋮ فوق، بعدين «السماح بالإعدادات المقيدة»، وبعدها ${y('شغّله','شغّليه')} من تاني.</span><button data-act="app">إعدادات التطبيق</button></div>`:'';
const set=()=>{const on=S('eyes','1')==='1'&&D.overlay,b=budget(now()),tl=(a,i,t)=>`<button data-act="${a}">${ic(i)}${t}</button>`;
  return`<main class="scr sky set">${headr('الضبط',ib('data-go="home"','x','قفل'))}<div class="bld">${roof('')}<div class="wall panes">${pane('data-act="budget"',1,'wallet','المصروف',b?num(b)+' ج':y('حدده','حدديه'))}${pane('data-act="start"',1,'cal','بداية الشهر','يوم '+start())}${sw('bubble',on,'bubble','الزر العائم')}${pane('data-act="who"',1,her()?'venus':'mars','النوع',her()?'أنثى':'ذكر')}${sw('sound',S('sound','1')==='1','sound','الصوت')}${sw('feel',S('feel','1')==='1','feel','الاهتزاز')}${pane('data-act="bills"',things('bill').length,'bill','الثابتة',things('bill').length?num(sum(things('bill')))+' ج':'إيجار ونت وكهربا')}${pane('data-act="limits"',things('limit').length,'limit','حد لكل نوع',things('limit').length?count(things('limit').length,'نوع واحد','نوعين','أنواع').replace(/^(\d\d+) نوع واحد$/,'$1 نوع'):'مفيش')}${sw('alerts',S('alerts','1')==='1'&&D.notes,'bell','التنبيهات')}${sw('auto',!!S('auto')&&S('autobad')!=='1','daily','نسخة كل يوم',S('backup')?'آخرها '+dayName(+S('backup')):'شغالة')}${sw('lock',S('lock')==='1','lock','القفل','بالبصمة')}${pane('data-act="widget"',1,'widget','Widget','على شاشة الموبايل')}${help()}</div></div><section class="gnd">
${seg('look','المظهر',[['day',ic('sun')+'نهار','نهار'],['night',ic('moon')+'ليل','ليل'],['auto',ic('phone')+'تلقائي','زي الموبايل']],S('look','auto'))}
<div class="tools">${tl('save','save','حفظ نسخة')}${tl('load','load','رجوع نسخة')}${tl('csv','table','ملف Excel')}</div><span class="cap ver">${S('backup')?'آخر نسخة: '+dayName(+S('backup'))+' · ':''}Masrofy ${esc(D.version||'')}</span></section></main>`};

/* ---------- small pages over the page ---------- */
// up is the page to go back to from a page opened on another.
let up=null;
const pop=(h,focus,back=null)=>{up=back;$('pop').innerHTML=h;$('pop').hidden=false;bars();if(focus){$(focus).focus();Native.keyboard()}};
// A page that closes drops out of sight. Its copy is out of reach of touch and of $() while it falls.
const drop=id=>{const e=$(id),y=e.style.transform;e.style.transform=e.style.transition='';
  if(!e.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const g=document.createElement('div'),t=e.scrollTop;g.className='bye';g.inert=true;g.append(...e.childNodes);g.querySelectorAll('[id]').forEach(x=>x.closest('svg')||x.removeAttribute('id'));g.style.setProperty('--y',y.replace(/[^\d.]/g,'')*1+'px');document.querySelectorAll('.bye').forEach(x=>x.remove());document.body.append(g);g.scrollTop=t;g.onanimationend=v=>{if(v.target===g)g.remove()}}
  e.hidden=true;e.innerHTML=''};
const closePop=()=>{up=null;drop('pop');bars()};
const over=(t,say,body,cls='')=>`<div class="scr fix g0 ${cls}" role="dialog" aria-modal="true">${LAND(0)}${headr(t,ib('data-act="shut"','x','قفل'))}<div class="left"><span>${say}</span></div><div class="yard">${HOUSE(1)}</div><section class="body">${body}</section></div>`;
const amount=(id,v)=>`<label class="amt"><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="المبلغ بالجنيه" enterkeyhint="done" value="${v?v/100:''}"><span>جنيه</span></label>`;
const quickSums=`<div class="sums">${[5e3,6e3,8e3,1e4].map(n=>`<button data-sum="${n}">${n.toLocaleString('en-US')}</button>`).join('')}</div>`;
const shake=id=>{const e=$(id).parentElement;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');feel('no');$(id).focus()};
const enter=(id,f)=>{$(id).oninput=e=>typed(e.target);$(id).onkeydown=e=>{if(e.key==='Enter')f()}};
const askBudget=()=>{const x=extras();pop(over('مصروف الشهر','البيت بيصحى كل شهر بـ',`${amount('bv',fixed(now()))}${quickSums}<button class="btn" data-act="budgetOk">${ic('check')}حفظ</button><p>بيتكرر لوحده كل شهر. الشهور اللي فاتت بتفضل زي ما هي.</p>${fixed(now())?`<div class="rows">${x.map(e=>`<div class="wt"><div class="it">${win(1,'today')}<span class="g"><b dir="auto">${esc(e.name||'فلوس زيادة')}</b><span>${dm(e.at)}، للشهر ده بس</span></span><b class="v">+${num(e.amount)} ج</b></div>${ib(`data-off="${e.id}"`,'x','شيل الفلوس الزيادة')}</div>`).join('')}<button class="lnk add2" data-act="extra">${ic('today')}فلوس زيادة للشهر ده</button></div>`:''}`),fixed(now())?'':'bv');enter('bv',act.budgetOk)};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const thing=t=>{const ok=Native.thing(JSON.stringify({id:nid(),name:'',cat:'other',amount:0,day:0,at:Date.now(),...t}));if(ok){feel('done');pull()}else{feel('no');toast('متسجلتش، '+y('جرب','جربي')+' تاني')}return ok};
const askExtra=()=>{pop(over('فلوس زيادة','دخل للبيت الشهر ده كمان',`${amount('xv',0)}<input class="fld" id="xn" dir="auto" maxlength="60" autocomplete="off" placeholder="من إيه؟ زي: مكافأة أو جمعية" aria-label="من إيه"><button class="btn" data-act="extraOk">${ic('check')}زوّد المصروف</button><p>بتتوزع على الأيام اللي فاضلة في الشهر ده بس.</p>`),'xv',askBudget);enter('xv',act.extraOk)};

/* ---------- fixed expenses ---------- */
const askBills=()=>{const l=bills(),all=things('bill').map(b=>l.find(x=>x.id===b.id)||{...b,later:1}).sort((a,b)=>(a.later||0)-(b.later||0)||a.due-b.due),b=budget(now());
  pop(over('المصاريف الثابتة',all.length?'محجوز لها كل شهر':'الإيجار والنت والكهربا',`${all.length?`<div class="tot">${num(sum(things('bill')))} ج</div>`:''}<div class="rows">${all.map(x=>`<div class="wt"><button class="it" data-bill="${x.id}">${win(x.paid,cat(x.cat))}<span class="g"><b dir="auto">${esc(x.name)}</b><span>${x.later?'من الشهر الجاي، يوم '+x.day:x.paid?'اتدفعت '+dayName(x.paid.at):apart(Date.now(),x.due)<0?'متأخرة من يوم '+x.day:'يوم '+x.day}</span></span><b class="v">${num(x.paid?x.paid.amount:x.amount)} ج</b></button>${x.paid?`<span class="ib ok">${ic('check')}</span>`:`<button class="pay" data-pay="${x.id}">${y('ادفع','ادفعي')}</button>`}</div>`).join('')}</div>${b&&sum(l)>=b?`<p class="bad">الثابتة أكبر من مصروف الشهر، فمش فاضل حاجة للأسابيع.</p>`:''}<button class="btn" data-act="billNew">${ic('plus')}مصروف ثابت</button><p>فلوسهم بتتحجز من أول الشهر، ومش بتتحسب على الأسابيع. وفي ميعادهم بيوصلك تنبيه.</p>`,all.length>5?'long tall':'long'))};
let eb=null;
const askBill=id=>{const b=things('bill').find(x=>x.id===id);eb=b?{...b}:{day:new Date().getDate()>28?1:new Date().getDate()};
  pop(over(b?'تعديل الثابت':'مصروف ثابت','بيتدفع كل شهر',`${amount('lv',b&&b.amount)}<input class="fld" id="ln" dir="auto" maxlength="60" autocomplete="off" placeholder="اسمه، زي: إيجار" aria-label="اسمه" value="${b?esc(b.name):''}">${b?'':`<div class="sug in4">${['إيجار','كهربا','نت','غاز','ميه','قسط'].map(n=>`<button data-bn="${n}">${n}</button>`).join('')}</div>`}<div class="ask2">${ic('bill')}بيتدفع يوم كام؟</div><div class="days">${Array.from({length:28},(_,i)=>`<button data-bd="${i+1}" aria-pressed="${eb.day===i+1}">${i+1}</button>`).join('')}</div><div class="two">${b?`<button class="ghost del" data-off="${b.id}" aria-label="مسح">${ic('trash')}</button>`:''}<button class="btn" data-act="billOk">${ic('check')}حفظ</button></div>`,'long'),b?'':'lv',askBills);enter('lv',()=>$('ln').focus())};

/* ---------- the most to spend on a kind ---------- */
const lim=c=>(things('limit').find(t=>t.cat===c)||{}).amount||0;
const askLimits=()=>{const m=Object.fromEntries(by(of(now()))),l=CATS.map(c=>c[0]).sort((a,b)=>!!lim(b)-!!lim(a)||(m[b]||0)-(m[a]||0));
  pop(over('حد لكل نوع','أكتر حاجة تتصرف في الشهر',`<div class="rows">${l.map(c=>{const n=lim(c),v=m[c]||0;return`<button class="it lm${n&&v>n?' much':''}" data-lim="${c}">${win(n,c)}<span class="g"><b>${CN[c]}</b><span>${v?'اتصرف '+num(v)+' ج':'لسه مفيش صرف'}</span>${n?`<i><u style="width:${Math.min(100,v/n*100)}%"></u></i>`:''}</span><b class="v">${n?num(n)+' ج':ic('plus')}</b></button>`}).join('')}</div><p>بيوصلك تنبيه لما ${y('تقرّب','تقرّبي')} من الحد، ولما الصرف يعدّيه.</p>`,'long tall'))};
let lc='';
const askLimit=c=>{lc=c;const v=by(of(now())).find(x=>x[0]===c);pop(over(CN[c],v?`اتصرف ${num(v[1])} ج الشهر ده`:'أكتر حاجة تتصرف في الشهر',`${amount('mv',lim(c))}<div class="two">${lim(c)?`<button class="ghost del" data-off="limit${c}" aria-label="شيل الحد">${ic('trash')}</button>`:''}<button class="btn" data-act="limitOk">${ic('check')}حفظ الحد</button></div>`),'mv',askLimits);enter('mv',act.limitOk)};

/* ---------- what is to be bought ---------- */
const lastOf=n=>D.items.find(i=>norm(i.name)===norm(n));
const wantRows=()=>{const l=things('want'),on=new Set(l.map(w=>norm(w.name))),more=ideas('').filter(i=>!on.has(norm(i.name)));
  return`${more.length?`<div class="sug">${more.map(i=>`<button data-wn="${esc(i.name)}">${ic('plus')}${esc(i.name)}</button>`).join('')}</div>`:''}${l.map(w=>{const p=lastOf(w.name);return`<div class="wt"><button class="it" data-got="${w.id}">${win(0,cat(w.cat))}<span class="g"><b dir="auto">${esc(w.name)}</b><span>${p?'آخر مرة بـ '+num(p.amount)+' ج':CN[cat(w.cat)]}</span></span><span class="tick">${ic('check')}</span></button>${ib(`data-off="${w.id}"`,'x','شيل '+esc(w.name))}</div>`}).join('')}${l.length?'':`<div class="none">${win(0,'want')}<b>البيت مش ناقصه حاجة</b><span>${y('اكتب','اكتبي')} المطلوب، وبعد الشرا ${y('علّم','علّمي')} عليه</span></div>`}`};
const want=()=>`<main class="scr sky">${headr('ناقص البيت',ib('data-go="home"','x','قفل'))}<div class="bld">${roof('')}<div class="wall"><div class="put2"><input class="fld" id="wi" dir="auto" maxlength="60" autocomplete="off" placeholder="لبن، عيش، منظفات" aria-label="حاجة ناقصة" enterkeyhint="done"><button class="ib" data-act="wantOk" aria-label="ضيف">${ic('plus')}</button></div><div id="wl">${wantRows()}</div></div></div><div class="base">${ctl()}</div></main>`;
const wantWire=()=>{$('wi').onkeydown=e=>{if(e.key==='Enter')act.wantOk()}};
const wantAdd=n=>{n=n.replace(/\s+/g,' ').trim();if(!n)return $('wi').focus();const had=things('want').some(w=>norm(w.name)===norm(n));if(had)toast('موجودة في القايمة');else if(!thing({kind:'want',name:n,cat:guess(n)||'other'}))return;$('wl').innerHTML=wantRows()};

/* ---------- warnings ---------- */
// After a purchase: the month, the week and the kind, each once when it is near its end and once when it is over.
const warn=i=>{if(S('alerts','1')!=='1'||keyOf(i.at)!==now())return;
  const k=now(),told=S('told','').split(' ').filter(x=>x.startsWith(k)),l=[],{free,used}=life(),
    see=(id,v,max,near,far,past)=>{if(!max)return;const g=v>max?2:v>=max*near?1:0;if(!g)return;const t=k+id+g;if(told.includes(t)||told.includes(k+id+2))return;told.push(t);l.push(g>1?past:far)};
  if(budget(k)){see('m',used,Math.max(1,free),.85,`فاضل ${num(free-used)} ج بس لآخر الشهر`,`مصروف الشهر خلص، وزيادة ${num(used-free)} ج`);
    const w=weeks().find(w=>w.cur);if(i.at>=w.a)see('w'+w.a,w.spent,w.plan,.8,`فاضل ${num(w.plan-w.spent)} ج من مصروف الأسبوع`,`مصروف الأسبوع خلص، وزيادة ${num(w.spent-w.plan)} ج`)}
  const c=cat(i.cat),v=(by(of(k)).find(x=>x[0]===c)||[0,0])[1];see('c'+c,v,lim(c),.8,`${CN[c]}: فاضل ${num(lim(c)-v)} ج من حدها`,`${CN[c]}: عدّت حدها بـ ${num(v-lim(c))} ج`);
  if(l.length){Native.put('told',told.join(' '));Native.notice(y('خد','خدي')+' بالك من المصروف',l.join('\n'))}};
const who=()=>`<div class="who" id="who" role="group" aria-label="النوع">${[['m','mars','ذكر'],['f','venus','أنثى']].map(([v,i,t])=>`<button data-sex="${v}" aria-pressed="${S('sex')===v}">${ic(i)}${t}</button>`).join('')}</div>`;
const askWho=()=>pop(over('النوع','عشان نكلمك صح',who()));
const dayGrid=v=>`<div class="days">${Array.from({length:28},(_,i)=>`<button data-day="${i+1}" aria-pressed="${v===i+1}">${i+1}</button>`).join('')}</div>`;

/* ---------- entry sheet ---------- */
const guess=n=>{const k=norm(n);if(!k)return'';const h=D.items.find(i=>norm(i.name)===k);if(h)return cat(h.cat);const w=k.split(' ');
  for(let i=0;i<w.length;i++)for(const t of[w[i]+' '+(w[i+1]||''),w[i],w[i].replace(/^ال/,'')])if(DICT[t.trim()])return DICT[t.trim()];return''};
const ideas=q=>{const m=new Map(),k=norm(q);D.items.forEach((i,n)=>{if(!i.name)return;const x=norm(i.name);if(k&&(!x.includes(k)||x===k))return;const o=m.get(x);if(o)o.s+=1/(1+n/40);else m.set(x,{i,s:1/(1+n/40)})});return[...m.values()].sort((a,b)=>b.s-a.s).slice(0,8).map(x=>x.i)};
// pre: what is known already, from a fixed expense or from the shopping list.
const openSheet=(id,pre)=>{
  const i=id&&D.items.find(x=>x.id===id);if(id&&!i)return;
  ed=i?{id,at:i.at,cat:cat(i.cat),own:true,date:day0(i.at),bill:i.bill}:{id:'',cat:pre?cat(pre.cat):'',own:!!pre,date:day0(Date.now()),bill:pre&&pre.bill,want:pre&&pre.want};
  const p=share(),g=stage(p);all15=false;
  $('sheet').innerHTML=`<div class="scr paper sh" role="dialog" aria-modal="true"><div class="hd g${g}">${LAND(g)}${headr(i?'تعديل':'دخل إيه البيت؟',`<span class="fx">${Q?ib('data-act="full"','full','فتح التطبيق'):''}${ib('data-act="cancel"','x','قفل')}</span>`)}<div class="mini">${HOUSE(p)}<label class="put"><input id="av" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="المبلغ بالجنيه" enterkeyhint="next" value="${i?i.amount/100:''}"><span>جنيه</span></label></div></div>
<div class="body"><div class="err" id="ae" role="alert" hidden></div><input class="fld" id="nv" dir="auto" maxlength="60" autocomplete="off" placeholder="اسمها، زي: لبن أو كهربا" aria-label="اسم الحاجة" enterkeyhint="done" value="${i||pre?esc((i||pre).name):''}"><div class="sug" id="sg"></div>
<div class="cats" id="cs"></div><div class="dates" id="ds"></div><div class="acts">${i?`<button class="ghost del" data-act="del" aria-label="مسح">${ic('trash')}</button>`:''}<button class="btn" data-act="ok">${ic('check')}${i?'حفظ التعديل':y('دخّلها','دخّليها')+' البيت'}</button></div></div></div>`;
  if(pre&&pre.amount)$('av').value=pre.amount/100;
  $('sheet').hidden=false;bars();
  $('av').oninput=e=>{typed(e.target);fit();$('ae').hidden=true};$('av').onkeydown=e=>{if(e.key==='Enter')$('nv').focus()};
  $('nv').oninput=()=>{if(!ed.own)ed.cat=guess($('nv').value);chips();cats()};$('nv').onkeydown=e=>{if(e.key==='Enter')act.ok()};
  chips();cats();dates();fit();if(!i)setTimeout(()=>{if($('av')){$('av').focus();Native.keyboard()}},Q?250:60)};
const chips=()=>{const l=ed.id||ed.bill||ed.want?[]:ideas($('nv').value);$('sg').hidden=!l.length;$('sg').innerHTML=l.map(i=>`<button data-idea="${i.id}">${esc(i.name)} <span>${num(i.amount)}</span></button>`).join('')};
const fit=()=>{const e=$('av'),n=e.value.length;e.className=n>7?'s':n>4?'l':''};
// Seven windows for the kinds this home uses most, and one that opens the rest.
let all15=false;
const cats=()=>{const used=by(D.items.slice(0,300).map(i=>({cat:i.cat,amount:1}))).map(x=>x[0]),base=['groc','veg','meat','bread','bills','move','health'];let l=all15?CATS.map(c=>c[0]):[...new Set([...used.filter(c=>c!=='other'),...base])].slice(0,7).sort((a,b)=>CATS.findIndex(c=>c[0]===a)-CATS.findIndex(c=>c[0]===b));
  if(!all15&&ed.cat&&!l.includes(ed.cat))l[6]=ed.cat;
  $('cs').innerHTML=l.map(k=>`<button data-pick="${k}" aria-pressed="${k===ed.cat}">${win(k===ed.cat,k)}${CN[k].split(' ')[0].replace('حاجات','تانية')}</button>`).join('')+(all15?'':`<button data-act="all15" aria-label="كل الأنواع">${win(0,'other')}الباقي</button>`)};
const dates=()=>{const n=apart(ed.date,Date.now()),d=new Date(ed.date);$('ds').innerHTML=`<button data-date="0" aria-pressed="${n===0}">النهارده</button><button data-date="1" aria-pressed="${n===1}">امبارح</button><button data-act="date" aria-pressed="${n>1}">${n>1?dm(+d):'يوم تاني'}</button>`};
const closeSheet=()=>{if(Q)return Native.close();drop('sheet');ed=null;draw()};
const billSheet=id=>{const b=bills().find(x=>x.id===id)||things('bill').find(x=>x.id===id);if(!b||b.paid){if(b)toast('مدفوعة الشهر ده');return openSheet()}openSheet('',{name:b.name,cat:b.cat,amount:b.amount,bill:b.id})};
window.openQuick=id=>{pull();draw();if(id)return billSheet(id);if($('sheet').hidden||!$('av').value&&!$('nv').value)openSheet()};
const store=i=>Native.save(JSON.stringify(i));

/* ---------- actions ---------- */
const act={
  budget:askBudget,who:askWho,weeks:askWeeks,shut(){if(up)up();else closePop()},
  seek(){seek=!seek;way=seek?'ind':'inh';find='';limit=80;draw();scrollTo(0,0);if(seek){$('find').focus();Native.keyboard()}},
  rest(){rest=true;const y=scrollY;draw();scrollTo(0,y)},all15(){all15=true;cats()},
  undo(){const i=saved;Native.remove(i.id);(i.got||[]).forEach(w=>Native.thing(JSON.stringify(w)));feel('done');pull();unsave();toast('خرجت من البيت')},
  budgetOk(){const v=piastres($('bv').value);if(!v)return shake('bv');Native.budget(now(),v);feel('done');closePop();refresh();toast('المصروف اتحفظ')},
  bills:askBills,limits:askLimits,extra:askExtra,billNew:()=>askBill(),widget:()=>Native.widget(),
  extraOk(){const v=piastres($('xv').value);if(!v)return shake('xv');if(!thing({kind:'extra',name:$('xn').value.trim(),amount:v}))return;draw();askBudget()},
  billOk(){const v=piastres($('lv').value),n=$('ln').value.replace(/\s+/g,' ').trim();if(!v)return shake('lv');if(!n){feel('no');return $('ln').focus()}
    const id=eb.id||nid();if(!thing({kind:'bill',id,name:n,cat:guess(n)||eb.cat||'bills',amount:v,day:eb.day,at:eb.at||Date.now()}))return;
    // One recorded this month before it was set as fixed counts as paid.
    if(!eb.id){const i=of(now()).find(i=>!i.bill&&norm(i.name)===norm(n));if(i)store({...i,bill:id})}
    pull();draw();askBills();if(!D.notes&&S('alerts','1')==='1'&&S('asknotes')!=='1')Native.askNotes()},
  limitOk(){const v=piastres($('mv').value);if(!v)return shake('mv');if(!thing({kind:'limit',id:'limit'+lc,cat:lc,amount:v}))return;draw();askLimits();if(!D.notes&&S('alerts','1')==='1'&&S('asknotes')!=='1')Native.askNotes()},
  wantOk(){const n=$('wi').value;$('wi').value='';wantAdd(n);$('wi').focus()},
  start(){pop(over('بداية الشهر','البيت بيصحى يوم كام؟',`${dayGrid(start())}<p>لو القبض يوم 25 مثلًا، خليه 25.</p>`))},
  app:()=>Native.appSettings(),
  more(){limit+=200;const y=scrollY;if(seek)$('found').innerHTML=sought()[1];else draw();scrollTo(0,y)},
  save(){Native.saveFile('Masrofy-'+stamp()+'.json','application/json',JSON.stringify({app:'masrofy',version:2,items:D.items,budgets:D.budgets,things:D.things,settings:{start:String(start()),sex:S('sex','m')}}));wrote='backup'},
  load:()=>Native.openFile(),
  csv(){if(!D.items.length)return toast('لسه مفيش مشتريات تتصدر');
    // A leading = + - @ would run as a formula in Excel.
    const c=s=>'"'+String(s).replace(/^([=+\-@\t])/,"'$1").replace(/"/g,'""')+'"',t=D.items.map(i=>{const d=new Date(i.at);return[`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,c(i.name),c(CN[cat(i.cat)]),(i.amount/100).toFixed(2)].join(',')});
    Native.saveFile('Masrofy-'+stamp()+'.csv','text/csv','\ufeff'+['التاريخ,الاسم,النوع,المبلغ',...t].join('\r\n'));wrote='csv'},
  cancel:()=>closeSheet(),full:()=>Native.openApp(),
  date(){const x=new Date(),v=new Date(ed.date),f=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;pop(over('يوم إيه؟','دخلت البيت يوم',`<input class="fld" type="date" id="dv" aria-label="اليوم" max="${f(x)}" value="${f(v)}"><button class="btn" data-act="dateOk">${ic('check')}تمام</button>`))},
  dateOk(){const[y,m,d]=$('dv').value.split('-').map(Number),t=+new Date(y,m-1,d);if(!t||y<2000||t>Date.now())return shake('dv');ed.date=t;closePop();dates()},
  ok(){
    if(ed.busy)return;const v=piastres($('av').value);
    if(!v){$('ae').textContent=$('av').value?'المبلغ ده مش مظبوط':y('اكتب','اكتبي')+' المبلغ الأول';$('ae').hidden=false;return shake('av')}
    const t=Date.now(),today=!apart(ed.date,t),same=ed.id&&!apart(ed.date,ed.at),i={id:ed.id||t.toString(36)+Math.random().toString(36).slice(2,8),amount:v,name:$('nv').value.replace(/\s+/g,' ').trim(),cat:ed.cat||'other',at:same?ed.at:today?t:ed.date+432e5};
    // A purchase with the name of a fixed expense pays it, and one from the shopping list leaves it.
    const pays=ed.bill||keyOf(i.at)===now()&&(billNamed(i.name)||{}).id,got=things('want').filter(w=>!ed.id&&(w.id===ed.want||i.name&&norm(w.name)===norm(i.name)));if(pays)i.bill=pays;
    const was=mood(...pace());ed.busy=true;
    if(!store(i)){ed.busy=false;feel('no');return toast('متسجلتش، '+y('جرب','جربي')+' تاني')}
    got.forEach(w=>Native.unthing(w.id));if(pays)Native.paid(pays);Native.coin();pull();warn(i);const is=mood(...pace());feel(was!==is&&is!=='ok'&&!(was==='over')?'heavy':'done');
    const say=ed.id?'اتعدلت':was!==is&&is==='over'?budget(now())>sum(of(now()))?'اتسجلت، واللي فاضل للثابتة':'اتسجلت، والمصروف خلص':was!==is&&is==='care'?'اتسجلت، والمصروف بيجري':'دخل البيت: '+(i.name||CN[i.cat]);
    if(Q){$('sheet').hidden=true;toast(say);return setTimeout(()=>Native.close(),1100)}
    const old=ed.id;if(got.length)i.got=got;closeSheet();if(old)toast(say);else arrive(i)},
  del(){const i=D.items.find(x=>x.id===ed.id);Native.remove(i.id);feel('heavy');pull();closeSheet();toast('اتمسحت',()=>{store(i);refresh()})},
};
const pace=()=>{const k=now(),[a,z]=range(k),b=budget(k),{free,used}=life();return[b?Math.max(used,free>0?0:1):used,b&&Math.max(1,free),(Date.now()-a)/(z-a)]};
const stamp=()=>{const d=new Date();return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
let wrote='';
window.autoDone=ok=>{feel(ok?'on':'no');refresh();toast(ok?'النسخة هتتحفظ لوحدها كل يوم':'المكان ده مش بيقبل الحفظ، '+y('جرب','جربي')+' مكان تاني')};
window.fileSaved=ok=>{feel(ok?'done':'no');if(ok&&wrote==='backup')Native.put('backup',String(Date.now()));refresh();toast(ok?'الملف اتحفظ':'الملف متحفظش، '+y('جرب','جربي')+' مكان تاني')};
window.restored=n=>{feel(n<0?'no':'done');if(n<0)return toast('الملف ده مش نسخة Masrofy سليمة');if(wiz&&n>=0){Native.put('done','1');wiz=null}refresh();toast('النسخة رجعت: '+cnt(n));if(!S('sex'))askWho()};

/* ---------- first run ---------- */
const welcome=()=>{const n=wiz.n,f=$('wv')&&document.activeElement===$('wv');
  const step=[()=>['','gnd',`<h2>${y('أهلًا بيك','أهلًا بيكي')} في بيتك</h2><p>أول الشهر البيت صاحي ومنوّر. كل ما ${y('تصرف','تصرفي')} الدنيا تليّل، لحد ما ينام.</p>${who()}<button class="btn" data-wiz="1">يلا نبدأ</button><button class="lnk" data-act="load">عندي نسخة احتياطية</button>`],
  ()=>['البيت بيصحى كل شهر بكام؟','body',`${amount('wv',piastres(wiz.fixed))}${quickSums}<button class="btn" data-wiz="2">التالي</button><p>${y('تقدر تغيره','تقدري تغيريه')} في أي وقت</p>`],
  ()=>['البيت بيصحى يوم كام؟','body',`${dayGrid(wiz.start)}<button class="btn" data-wiz="3">التالي</button><p>لو القبض يوم 25 مثلًا، خليه 25.</p>`],
  ()=>['','gnd',`<h2>شنطة صغيرة فوق أي تطبيق</h2><p>بتسألك كل 3 ساعات ${y('وإنت بتفتح','وإنتي بتفتحي')} الموبايل: ${y('اشتريت','اشتريتي')} إيه للبيت؟ ودوسة عليها ${y('تسجل','تسجلي')}.</p>${help()}${D.overlay&&S('eyes','1')==='1'?`<button class="btn" data-wiz="4">${ic('check')}شغال، يلا بينا</button>`:`<button class="btn" data-act="wb">${y('شغّل','شغّلي')} الزر العائم</button><button class="lnk" data-wiz="4">مش دلوقتي</button>`}`]][n]();
  $('app').innerHTML=`<main class="scr fix wiz g${n===3?1:0}">${LAND(n===3?1:0)}<header class="top mid"><span class="brand">Masrofy</span></header>${step[0]?`<div class="left"><span class="ask">${step[0]}</span></div>`:''}<div class="yard">${HOUSE(n===3?.6:1)}</div><section class="${step[1]}">${step[2]}</section></main>`;
  if(n===1){$('wv').oninput=e=>{typed(e.target);wiz.fixed=e.target.value};$('wv').onkeydown=e=>{if(e.key==='Enter')next(2)};if(f)$('wv').focus()}};
act.wb=()=>{tried=true;Native.bubble(true)};
const next=n=>{if(n===1&&!S('sex')){feel('no');const e=$('who');e.classList.remove('shake');void e.offsetWidth;return e.classList.add('shake')}if(n===2&&!piastres(wiz.fixed))return shake('wv');if(n===4)feel('done');
  if(n===4){Native.put('start',String(wiz.start));pull();Native.budget(now(),piastres(wiz.fixed));Native.put('done','1');wiz=null;tab='home';return refresh()}
  way=n>wiz.n?'wzl':'wzr';wiz.n=n;draw();if(n===1&&!wiz.fixed){$('wv').focus();Native.keyboard()}};

/* ---------- swipes ---------- */
// The page reads from the right, so what is older, or first, waits on the right.
const month=k=>{if(k===mon||k>now())return;way=k<mon?'mor':'mol';mon=k;pick=-1;rest=false;limit=80;draw()};
// Home: aside to the purchases or the statistics. Purchases and statistics: aside to another month. A page over the page: down to close it.
let sw0=null,slid=false;
const grab=t=>{
  const o=!$('pop').hidden?'pop':!$('sheet').hidden?'sheet':'';
  if(o)return t.closest('input')||$(o).scrollTop>0||!(o==='pop'?t.closest('#pop')&&!t.closest('.body'):t.closest('.hd'))?null:{y:1,o,el:Q&&o==='sheet'?$(o).firstElementChild:$(o)};
  if(wiz||seek||Q)return null;
  if(tab==='home')return t.closest('.home')&&{el:document.querySelector('.yard .house')};
  return(tab==='list'||tab==='stats')&&t.closest('.bld,.row4')?{m:1,el:document.querySelector('.bld .in')}:null};
addEventListener('pointerdown',e=>{slid=false;sw0=e.isPrimary&&!e.button?grab(e.target):null;if(sw0){sw0.a=e.clientX;sw0.b=e.clientY}});
addEventListener('pointermove',e=>{
  const s=sw0;if(!s)return;const x=e.clientX-s.a,y=e.clientY-s.b;
  if(!s.on){if(Math.hypot(x,y)<10)return;if(s.y?y<Math.abs(x):Math.abs(x)<1.4*Math.abs(y)){sw0=null;return}s.on=slid=true;s.el.style.transition='none'}
  s.d=s.y?Math.max(0,y):x;
  s.el.style.transform=s.y?`translateY(${s.d}px)`:`translateX(${s.d*(s.m&&s.d>0&&mon>=now()?.1:.4)}px)`});
const letGo=e=>{
  const s=sw0;sw0=null;if(!s||!s.on)return;
  if(e.type==='pointerup'&&Math.abs(s.d)>(s.y?90:50)){
    // What has been typed is not thrown away by a swipe.
    if(s.y){if(s.o==='pop')return closePop();if(ed.id||!$('av').value&&!$('nv').value)return closeSheet()}
    else if(!s.m){Native.feel('tap');return go(s.d<0?'list':'stats')}
    else if(s.d<0||mon<now())return month(shift(mon,s.d<0?-1:1))}
  s.el.style.transition='transform .32s cubic-bezier(.2,.85,.25,1)';s.el.style.transform=''};
addEventListener('pointerup',letGo);addEventListener('pointercancel',letGo);
// The end of a swipe is not a tap.
addEventListener('click',e=>{if(slid){slid=false;e.stopPropagation();e.preventDefault()}},true);

/* ---------- taps ---------- */
document.addEventListener('click',e=>{
  if(e.target===$('sheet')){if(Q||!$('av').value&&!$('nv').value||ed.id)closeSheet();return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;press(b);
  if(d.act){act[d.act]();return}
  if(d.go)return go(d.go);
  if('new'in d){return openSheet()}
  if(d.edit)return openSheet(d.edit);
  if(d.pay){if(!$('pop').hidden)closePop();return billSheet(d.pay)}
  if(d.bill)return askBill(d.bill);
  if(d.bn){$('ln').value=d.bn;return}
  if(d.bd){eb.day=+d.bd;return document.querySelectorAll('[data-bd]').forEach(e=>e.setAttribute('aria-pressed',e===b))}
  if(d.lim)return askLimit(d.lim);
  if(d.wn)return wantAdd(d.wn);
  if(d.got){const w=things('want').find(x=>x.id===d.got),p=lastOf(w.name);return openSheet('',{name:w.name,cat:p?p.cat:w.cat,amount:p&&p.amount,want:w.id})}
  if(d.off){const t=D.things.find(x=>x.id===d.off),show=()=>{pull();if(tab==='want'&&$('wl'))$('wl').innerHTML=wantRows();else{draw();if(!$('pop').hidden)({bill:askBills,limit:askLimits,extra:askBudget})[t.kind]()}};Native.unthing(t.id);show();return toast('اتشالت',()=>{Native.thing(JSON.stringify(t));show()})}
  if(d.wiz)return next(+d.wiz);
  if(d.sex){Native.put('sex',d.sex);if(!$('pop').hidden)closePop();return refresh()}
  if(d.sum){const e=$('bv')||$('wv');e.value=d.sum;if(wiz)wiz.fixed=d.sum;return}
  if(d.mk)return month(d.mk);
  if(d.mon)return month(shift(mon,+d.mon));
  if(d.cat){flt=d.cat;return go('list')}
  if('flt'in d){flt=d.flt;limit=80;return draw()}
  if(d.pick){ed.own=true;ed.cat=d.pick;return cats()}
  if(d.idea){const i=D.items.find(x=>x.id===d.idea);$('nv').value=i.name;if(!$('av').value)$('av').value=i.amount/100;ed.cat=cat(i.cat);$('ae').hidden=true;chips();fit();return cats()}
  if(d.date){const t=new Date();t.setDate(t.getDate()-+d.date);ed.date=day0(+t);return dates()}
  if(d.day){if(wiz){wiz.start=+d.day;return draw()}Native.put('start',d.day);mon='';closePop();refresh();return toast('الشهر بيبدأ يوم '+d.day)}
  if(d.sw){const on=b.getAttribute('aria-checked')==='true';if(d.sw==='bubble'){feel(on?'off':'on');tried=!on;Native.bubble(!on);return}
    if(d.sw==='lock')return Native.lock(!on);if(d.sw==='auto'&&!on)return Native.autoFile();if(d.sw==='alerts'&&!on)Native.askNotes();if(d.sw==='auto'){Native.put('auto','');Native.put('autobad','0');feel('off');return refresh()}
    Native.put(d.sw,on?'0':'1');feel(on?'off':'on');return refresh()}
  if(d.seg){Native.put(d.seg,d.v);return refresh()}
});

$('defs').innerHTML=ICONS;
pull();draw();
if(Q){const b=location.search.match(/&b=([a-z0-9]+)/);b?billSheet(b[1]):openSheet()}
else{
  const s=document.createElement('div');s.id='spl';s.innerHTML=`${HOUSE(1)}<span>Masrofy</span>`;document.body.append(s);
  const out=()=>{s.className='out';setTimeout(()=>s.remove(),300)};if(S('done')&&!S('sex'))askWho();s.onclick=out;setTimeout(out,matchMedia('(prefers-reduced-motion:reduce)').matches?400:1500);
}
// The clock moves on while the app stays open.
setInterval(()=>{if(!Q&&!wiz&&tab==='home'&&$('sheet').hidden&&$('pop').hidden&&!saved&&!document.hidden)draw()},60000);
