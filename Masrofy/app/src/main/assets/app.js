'use strict';
const $=id=>document.getElementById(id),Q=location.search==='?q',R=document.documentElement;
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
let D={settings:{},items:[],budgets:{}},raw='';
let tab='home',mon='',monPage=0,find='',flt='',pick=-1,pick6=-1,limit=80,wiz=null,ed=null,popBack=null;
const pull=()=>{const s=Native.all();if(s===raw)return false;raw=s;const o=JSON.parse(s);D={...o,settings:o.settings||{},items:o.items||[],budgets:o.budgets||{}};return true};
const S=(k,d)=>D.settings[k]===undefined?d:D.settings[k];
const start=()=>Math.max(1,Math.min(28,+S('start',1)||1));
const p2=n=>String(n).padStart(2,'0'),kOf=(y,m)=>{const d=new Date(y,m,1);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
const keyOf=t=>{const d=new Date(t);return kOf(d.getFullYear(),d.getMonth()-(d.getDate()<start()?1:0))};
const shift=(k,n)=>{const[y,m]=k.split('-');return kOf(+y,+m-1+n)};
const range=k=>{const[y,m]=k.split('-');return[+new Date(+y,m-1,start()),+new Date(+y,+m,start())]};
const now=()=>keyOf(Date.now());
const budget=k=>{const ks=Object.keys(D.budgets).sort();if(!ks.length)return 0;let v=D.budgets[ks[0]];for(const x of ks)if(x<=k)v=D.budgets[x];return v};
const inside=(a,b)=>D.items.filter(i=>i.at>=a&&i.at<b),of=k=>inside(...range(k));
const sum=l=>l.reduce((n,i)=>n+i.amount,0);
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d},apart=(a,b)=>Math.round((day0(b)-day0(a))/DAY);
const by=l=>{const m={};for(const i of l){const c=cat(i.cat);m[c]=(m[c]||0)+i.amount}return Object.entries(m).sort((a,b)=>b[1]-a[1])};
// Same rule as Store.mood().
const mood=(spent,b,el)=>{if(!b)return'ok';const r=spent/b;return r>=1?'over':r>=.85||(r>.3&&r>el+.15)?'care':'ok'};

/* ---------- words ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=p=>(p/100).toLocaleString('en-US',{maximumFractionDigits:2});
const money=p=>`<span class="m">${num(p)}<small>ج</small></span>`;
const whole=p=>money(Math.round(p/100)*100);
const count=(n,one,two,few)=>n===1?one:n===2?two:n+' '+(n>=3&&n<=10?few:one);
const cnt=n=>n?count(n,'حاجة واحدة','حاجتين','حاجات').replace(/^(\d\d+) حاجة واحدة$/,'$1 حاجة'):'مفيش حاجات';
const ago=t=>{const m=Math.max(0,Math.floor((Date.now()-t)/6e4));if(m<2)return'دلوقتي';if(m<60)return'من '+count(m,'دقيقة','دقيقتين','دقايق');const n=apart(t,Date.now());if(!n)return'من '+count(Math.floor(m/60),'ساعة','ساعتين','ساعات');return n===1?'امبارح':'من '+count(n,'يوم','يومين','أيام')};
const dm=t=>{const d=new Date(t);return d.getDate()+' '+AR[d.getMonth()]};
const dayName=t=>{const n=apart(t,Date.now());return n===0?'النهارده':n===1?'امبارح':DAYS[new Date(t).getDay()]+' '+dm(t)};
const monName=k=>{const[a,b]=range(k);if(start()===1){const d=new Date(a);return AR[d.getMonth()]+(d.getFullYear()===new Date().getFullYear()?'':' '+d.getFullYear())}return dm(a)+' – '+dm(b-DAY/2)};
const label=i=>i.name||CN[cat(i.cat)];
const ic=k=>`<svg class="ic" aria-hidden="true"><use href="#i-${k}"/></svg>`,cir=k=>`<span class="c">${ic(k)}</span>`;
const digits=s=>String(s).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/[,٬،\s]/g,'');
const piastres=s=>{const v=digits(s);if(!/^(\d+\.?\d*|\.\d+)$/.test(v))return 0;const n=Math.round(parseFloat(v)*100);return n>0&&n<=MAX?n:0};
const typed=e=>{const v=digits(e.value).replace(/[^\d.]/g,'');const[a,...b]=v.split('.');const w=a.slice(0,8)+(b.length?'.'+b.join('').slice(0,2):'');if(w!==e.value)e.value=w};

/* ---------- touch feedback ---------- */
// The sensations are listed in Feel.java. Only moves that matter have one, and settings have none but the switches.
const quiet=()=>tab==='set'&&!wiz&&$('sheet').hidden,feel=k=>{if(!quiet()||k==='on'||k==='off')Native.feel(k)};
const press=b=>{const d=b.dataset;if(b.getAttribute('aria-pressed')==='true'||b.hasAttribute('aria-current'))return;
  if('new'in d||(d.go&&b.closest('#nav')))Native.feel('tap');else if(d.pick||d.date||d.day)feel('pick')};

/* ---------- shell ---------- */
let tT;
window.toast=(t,undo)=>{const e=$('toast');e.innerHTML=`<span>${esc(t)}</span>`+(undo?'<button>رجّعها</button>':'');if(undo)e.lastChild.onclick=()=>{e.className='';feel('done');undo()};e.className='on';clearTimeout(tT);tT=setTimeout(()=>e.className='',undo?5500:2600)};
window.setInsets=(t,r,b,l,k)=>{for(const[n,v]of[['t',t],['r',r],['b',k?0:b],['l',l],['k',k]])R.style.setProperty('--i'+n,v+'px');if(k)setTimeout(()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT')a.scrollIntoView({block:'nearest'})},60)};
const night=()=>{const l=S('look','auto');return l==='night'||(l==='auto'&&!!D.dark)};
const bars=()=>{const n=night();Native.bars(!n&&!Q&&$('sheet').hidden&&$('pop').hidden,!n&&!(tab==='home'&&!wiz&&$('sheet').hidden&&$('pop').hidden))};
window.refresh=()=>{if(pull()||!Q)draw()};
window.goBack=()=>{if(!$('pop').hidden){closePop();return true}if(!$('sheet').hidden){if(Q)return false;closeSheet();return true}if(wiz&&wiz.n>0){wiz.n--;draw();return true}if(!wiz&&tab!=='home'){go('home');return true}return false};
const go=t=>{tab=t;limit=80;pick=pick6=-1;draw();scrollTo(0,0)};
const draw=()=>{
  R.className=(night()?'night':'')+(Q?' quick':'');
  if(Q)return bars();
  if(!S('done')&&!wiz)wiz={n:0,start:1,fixed:''};
  $('nav').hidden=!!wiz;
  if(wiz)welcome();else{
    if(!mon||mon>now())mon=now();
    $('app').innerHTML=({home,list,stats,set})[tab]();
    $('nav').innerHTML='<div>'+[['home','الرئيسية'],['list','المشتريات'],0,['stats','الإحصائيات'],['set','الضبط']].map(x=>x?`<button data-go="${x[0]}"${x[0]===tab?' aria-current="page"':''} aria-label="${x[1]}">${ic(x[0])}<span>${x[1]}</span></button>`:`<button class="add" data-new aria-label="سجل حاجة">${ic('plus')}</button>`).join('')+'</div>';
    if(tab==='stats')wire();
    if(tab==='list')$('find').oninput=e=>{find=e.target.value;limit=80;$('found').innerHTML=found()};
  }
  bars()};

/* ---------- home ---------- */
const HILLS='<svg class="town" viewBox="0 0 760 200" preserveAspectRatio="none" aria-hidden="true"><path class="h" d="M0 60C120 0 210 10 330 62S560 118 760 34V201H0Z"/><path class="g" d="M0 130C150 78 270 84 400 118S640 146 760 108V201H0Z"/></svg><svg class="sky" viewBox="0 0 390 200" aria-hidden="true"><path d="M26 78a12 12 0 0 1 0-23 18 18 0 0 1 34-2 13 13 0 0 1 6 25ZM330 128a9 9 0 0 1 0-17 13 13 0 0 1 25-1 9 9 0 0 1 4 18Z"/></svg><div class="gnd"></div>';
const status=(m,spent,b,days)=>!b?'المصروف لسه متحددش':m==='over'?`زيادة ${num(spent-b)} ج عن المصروف`:m==='care'?(spent/b>=.85?'المصروف قرب يخلص':'الصرف أسرع من الشهر'):spent?'ماشي تمام':'شهر جديد، بداية جديدة';
const home=()=>{
  const k=now(),[a,z]=range(k),l=of(k),spent=sum(l),b=budget(k),t=Date.now(),days=Math.max(1,apart(t,z)),m=mood(spent,b,(t-a)/(z-a)),left=b-spent,shown=b?Math.max(0,left):spent;
  const last=D.items[0],today=sum(D.items.filter(i=>!apart(i.at,t))),per=b?Math.max(0,left/days):0,top=by(l).slice(0,3),mx=top[0]?top[0][1]:1,txt=num(shown),
    // With more than half the coin gone, the amount sits in the part that was eaten.
    room=b&&left/b<.43&&txt.length<8?Math.round(66+Math.max(0,(cutAt(Math.max(.2,left/b))-14)*1.29-102)/2):0;
  return`<div class="home ${m}"><div class="page"><div class="top"><span class="brand">Masrofy</span><span class="date sm">${ic('cal')}${DAYS[new Date().getDay()]} ${dm(t)}</span></div>
<section class="hero${room?' in':''}" style="--v:${room}px">${HILLS}<div class="left"><span class="sm">${b?(m==='over'?'المصروف خلص':'فاضل من المصروف'):'اتصرف الشهر ده'}</span><span class="big${txt.length>8?' l':''}">${money(shown)}</span>${b?`<span class="sm">من ${money(b)}</span>`:''}</div>${COIN(b?Math.max(0,left/b):1,m)}<span class="pill">${ic(m==='over'?'warn':m==='care'?'up':'check')}${status(m,spent,b)}</span></section>
${b?'':`<button class="btn" data-act="budget">${ic('wallet')}حدد مصروف الشهر</button>`}
${last?`<button class="card last" data-edit="${last.id}">${cir(cat(last.cat))}<span class="g"><span class="soft sm">آخر حاجة · ${ago(last.at)}</span><b dir="auto">${esc(label(last))}</b></span>${money(last.amount)}</button>`:`<button class="card last" data-new>${cir('plus')}<span class="g"><b>سجل أول حاجة</b><span class="soft sm">المبلغ واسمها، وخلاص</span></span></button>`}
<div class="card facts">${fact('today',money(today),'النهارده')}${b?fact('avg',whole(per),'متاح في اليوم'):fact('wallet',money(spent),'الشهر ده')}${fact('left',`<span class="m">${days}</span>`,'يوم فاضل')}</div>
${dots(a,z)}
${top.length?`<section class="card"><div class="head">${h2('stats','مين قضم أكتر')}<button class="lnk" data-go="stats" aria-label="كل الإحصائيات">${ic('next')}</button></div>${top.map(([c,v])=>bar(c,v,mx,spent)).join('')}</section>`:''}</div></div>`};
// One dot a day, as big as what the day took.
const dots=(a,z)=>{const n=apart(a,z),v=Array(n).fill(0),d=apart(a,Date.now()),l=inside(a,z);for(const i of l)v[apart(a,i.at)]+=i.amount;const mx=Math.max(...v,1);
  return l.length?`<section class="card"><div class="head">${h2('cal','أيام الشهر')}<span class="sm soft" id="dr">${whole(sum(l)/(d+1))} في اليوم</span></div><div class="dots31">${v.map((x,i)=>`<button data-dot="${at(a,i)}" data-v="${x}" aria-label="${dayName(at(a,i))}: ${num(x)} ج"${i>d?' disabled':''}><i class="${i===d?'t':x?'':'z'}" style="--d:${x?Math.round(8+18*Math.sqrt(x/mx)):7}px"></i></button>`).join('')}</div></section>`:''};
const fact=(i,v,t)=>`<div>${cir(i)}<b>${v}</b><span class="soft sm">${t}</span></div>`,h2=(i,t)=>`<h2>${ic(i)}${t}</h2>`;
const bar=(c,v,mx,all,d='')=>`<button class="cat" data-cat="${c}">${BITE(v/all,c)}<span class="n">${CN[c]} <span class="soft sm">${Math.round(v/all*100)}%</span>${d}</span>${money(v)}<span class="bar"><i style="width:${Math.max(2,v/mx*100)}%"></i></span></button>`;

/* ---------- list ---------- */
const months=()=>`<div class="mon"><button data-mon="-1" aria-label="الشهر اللي قبله">${ic('prev')}</button><div><b>${monName(mon)}</b></div><button data-mon="1" aria-label="الشهر اللي بعده"${mon>=now()?' disabled':''}>${ic('next')}</button></div>`;
const found=()=>{
  const q=norm(find);let l=q?D.items:of(mon);
  if(flt)l=l.filter(i=>cat(i.cat)===flt);if(q)l=l.filter(i=>norm(i.name+' '+CN[cat(i.cat)]).includes(q));
  if(!l.length)return`<div class="card none">${COIN(1)}<b>${q||flt?'مفيش حاجة بالشكل ده':'مفيش مشتريات في الشهر ده'}</b><span class="soft sm">${q?'جرب كلمة أقصر':'زرار + بيسجل أول واحدة'}</span></div>`;
  const tot={};for(const i of l){const d=day0(i.at);tot[d]=(tot[d]||0)+i.amount}
  let h=`<div class="day"><span>${cnt(l.length)}${q?' في كل الشهور':''}</span>${money(sum(l))}</div>`,cur=0;
  for(const i of l.slice(0,limit)){const d=day0(i.at);if(d!==cur){h+=(cur?'</div>':'')+`<div class="day"><span>${dayName(i.at)}</span>${money(tot[d])}</div><div class="card items">`;cur=d}
    h+=`<button class="it row" data-edit="${i.id}">${cir(cat(i.cat))}<span class="g"><b dir="auto">${esc(label(i))}</b></span>${money(i.amount)}</button>`}
  return h+'</div>'+(l.length>limit?'<button class="btn alt" data-act="more">أقدم من كده</button>':'')};
const list=()=>{const used=by(of(mon)).map(x=>x[0]);if(flt&&!used.includes(flt))used.unshift(flt);
  return`<div class="page"><div class="top"><h1>المشتريات</h1></div>${months()}<label class="find">${ic('search')}<input id="find" placeholder="دور على حاجة اشتريتها" value="${esc(find)}" autocomplete="off" enterkeyhint="search"></label>${used.length>1||flt?`<div class="flt"><button data-flt="" aria-pressed="${!flt}" aria-label="كل الأنواع">${ic('cart')}<span>الكل</span></button>${used.map(c=>`<button data-flt="${c}" aria-pressed="${flt===c}" aria-label="${CN[c]}">${ic(c)}<span>${CN[c]}</span></button>`).join('')}</div>`:''}<div id="found" style="display:grid;gap:14px">${found()}</div></div>`};

/* ---------- stats ---------- */
const daily=()=>{const[a,z]=range(mon),n=apart(a,z),v=Array(n).fill(0);for(const i of of(mon))v[apart(a,i.at)]+=i.amount;return{a,n,v}};
const at=(a,i)=>{const d=new Date(a);d.setDate(d.getDate()+i);return+d};
const six=()=>Array.from({length:6},(_,i)=>{const k=shift(mon,i-5);return{k,v:sum(of(k)),b:budget(k)}});
const stats=()=>{
  const l=of(mon),all=sum(l),cur=mon===now(),b=budget(mon),head=`<div class="page"><div class="top"><h1>الإحصائيات</h1></div>${months()}`;
  if(!l.length)return head+`<div class="card none">${COIN(1)}<b>مفيش أرقام للشهر ده</b><span class="soft sm">أول ما تتسجل مشتريات، الإحصائيات بتظهر هنا</span></div></div>`;
  const[a,z]=range(mon),n=cur?apart(a,Date.now())+1:apart(a,z),rank=by(l),[tc,tv]=rank[0];
  // A month still running is compared with the same number of days of the month before.
  const pa=range(shift(mon,-1)),prevL=inside(pa[0],cur?Math.min(pa[1],at(pa[0],n)):pa[1]),prev=Object.fromEntries(by(prevL)),span=cur?'نفس الأيام الشهر اللي فات':'الشهر اللي قبله';
  const diff=(v,p)=>{if(!prevL.length)return'';const d=v-(p||0);return`<span class="d ${Math.abs(d)<100?'':d>0?'more':'less'}" aria-label="${Math.abs(d)<100?'زي':d>0?'أكتر من':'أقل من'} ${span}">${ic(Math.abs(d)<100?'same':d>0?'up':'down')}${Math.abs(d)<100?'':whole(Math.abs(d))}</span>`};
  const {v}=daily(),mx=Math.max(...v),s=six(),rep={};
  for(const i of l){if(!i.name)continue;const k=norm(i.name)||i.name,r=rep[k]=rep[k]||{n:0,v:0,name:i.name,cat:cat(i.cat)};r.n++;r.v+=i.amount}
  const often=Object.values(rep).filter(r=>r.n>1).sort((x,y)=>y.n-x.n||y.v-x.v).slice(0,5),mid=Math.floor(v.length/2);
  return head+`<div class="card star">${BITE(tv/all,tc)}<div><span class="sm">أكبر قضمة</span><b>${CN[tc]}</b><span class="sm">${money(tv)}، يعني ${Math.round(tv/all*100)}% من كل الصرف</span></div></div>
<div class="card facts">${fact('wallet',money(all),b?Math.round(all/b*100)+'% من المصروف':'الإجمالي')}${fact('avg',whole(all/n),'في اليوم')}${fact('cart',`<span class="m">${l.length}</span>`,'مشتريات')}</div>
<section class="card">${h2('stats','مين قضم أكتر')}${prevL.length?`<p class="soft sm cmp">${ic('up')}${ic('down')}عن ${span}</p>`:''}${rank.map(([c,x])=>bar(c,x,tv,all,diff(x,prev[c]))).join('')}</section>
<section class="card">${h2('cal','يوم بيوم')}<div class="read" id="rd"></div><div class="cols" id="cd">${v.map((x,i)=>`<i><u style="height:${x?Math.max(3,x/mx*100):0}%"></u></i>`).join('')}</div><div class="ax"><span>${dm(a)}</span><span>${dm(at(a,mid))}</span><span>${dm(z-DAY/2)}</span></div></section>
<section class="card">${h2('six','فضل كام كل شهر')}<div class="read" id="r6"></div><div class="coins" id="c6">${s.map(x=>`<i>${COIN(x.b?Math.max(0,1-x.v/x.b):1,x.b&&x.v>x.b?'over':'ok')}<span>${AR[+x.k.split('-')[1]-1]}</span></i>`).join('')}</div></section>
${often.length?`<section class="card">${h2('often','بتتكرر كتير')}${often.map(r=>`<div class="it">${cir(r.cat)}<span class="g"><b dir="auto">${esc(r.name)}</b><span class="soft sm">${count(r.n,'مرة','مرتين','مرات')}</span></span>${money(r.v)}</div>`).join('')}</section>`:''}</div>`};
const wire=()=>{if(!$('cd'))return;const{a,v}=daily(),s=six();
  const show=()=>{const best=v.indexOf(Math.max(...v)),i=pick<0?best:pick;$('rd').innerHTML=(pick<0?'أعلى يوم: ':'')+`${dayName(at(a,i))} <b>${money(v[i])}</b>`;[...$('cd').children].forEach((e,j)=>e.className=j===i?'on':'')};
  const show6=()=>{const i=pick6<0?5:pick6,x=s[i];[...$('c6').children].forEach((e,j)=>e.className=j===i?'on':'');$('r6').innerHTML=`${monName(x.k)} اتصرف <b>${money(x.v)}</b>`+(x.b&&x.v?(x.v>x.b?`، زيادة ${money(x.v-x.b)}`:`، فاضل ${money(x.b-x.v)}`):'')};
  const track=(id,set)=>{const e=$(id),f=ev=>{if(ev.type==='pointermove'&&!ev.buttons&&ev.pointerType!=='mouse')return;const r=e.getBoundingClientRect(),n=e.children.length;set(Math.max(0,Math.min(n-1,Math.floor((r.right-ev.clientX)/r.width*n))))};e.onpointerdown=e.onpointermove=f};
  track('cd',i=>{if(i!==pick){pick=i;show()}});track('c6',i=>{if(i!==pick6){pick6=i;show6()}});show();show6()};

/* ---------- settings ---------- */
const sw=(k,on,icon,t)=>`<button class="tile" role="switch" aria-checked="${on}" data-sw="${k}">${cir(icon)}<b>${t}</b><span class="sw"><i></i></span></button>`;
const tile=(act,icon,t,v='')=>`<button class="tile" data-act="${act}">${cir(icon)}<b>${t}</b>${v?`<span class="v">${v}</span>`:''}</button>`;
const seg=(k,icon,name,opts,v)=>`<div class="card pickr" role="group" aria-label="${name}">${cir(icon)}<div class="pk"><span class="soft sm">${name}</span><div class="seg">${opts.map(([x,h,t])=>`<button data-seg="${k}" data-v="${x}" aria-pressed="${String(v)===x}" aria-label="${t}">${h}</button>`).join('')}</div></div></div>`;
let tried=false;
const help=()=>tried&&!D.overlay?`<div class="note"><span>الزر محتاج إذن «الظهور فوق التطبيقات الأخرى». لو الإذن مقفول ومش بيتفتح: إعدادات التطبيق، بعدين ⋮ فوق، بعدين «السماح بالإعدادات المقيدة»، وبعدها فعّل الزر من تاني.</span><button data-act="app">إعدادات التطبيق</button></div>`:'';
const set=()=>{const on=S('bubble')==='1'&&D.overlay,b=budget(now());
  return`<div class="page"><div class="top"><h1>الضبط</h1></div>
<div class="tiles">${tile('budget','wallet','مصروف الشهر',b?money(b):'حدده')}${tile('start','cal','بداية الشهر','يوم '+start())}${sw('bubble',on,'bubble','الزر العائم')}${on?sw('hide',S('hide')==='1','hide','إخفاء المبالغ'):sw('sound',S('sound','1')==='1','sound','صوت العملة')}</div>
${help()}${on?seg('every','clock','يفكرني بآخر حاجة كل',[['30','½ س','نص ساعة'],['60','1 س','ساعة'],['180','3 س','3 ساعات'],['0',ic('mute'),'ساكت']],S('every','60')):''}
<div class="tiles">${on?sw('sound',S('sound','1')==='1','sound','صوت العملة'):''}${sw('feel',S('feel','1')==='1','feel','الاهتزاز')}${on?'':tile('app','phone','إعدادات التطبيق')}</div>
${seg('look','look','المظهر',[['day',ic('sun'),'فاتح'],['night',ic('moon'),'غامق'],['auto',ic('phone'),'زي الموبايل']],S('look','auto'))}
<div class="tiles three">${tile('save','save','حفظ نسخة',S('backup')?dayName(+S('backup')):'')}${tile('load','load','رجوع نسخة')}${tile('csv','table','Excel')}</div>
<p class="soft sm" style="text-align:center">Masrofy ${esc(D.version||'')}</p></div>`};

/* ---------- small dialogs ---------- */
const pop=(h,focus)=>{$('pop').innerHTML=`<div class="sh" role="dialog" aria-modal="true">${h}</div>`;$('pop').hidden=false;bars();if(focus){$(focus).focus();Native.keyboard()}};
const closePop=()=>{$('pop').hidden=true;$('pop').innerHTML='';bars()};
const title=t=>`<div class="sb"><h2>${t}</h2><button data-act="shut" aria-label="قفل">${ic('x')}</button></div>`;
const amount=(id,v)=>`<label class="amt"><span>ج</span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="المبلغ" enterkeyhint="done" value="${v?v/100:''}"></label>`;
const shake=id=>{const e=$(id).parentElement;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');feel('no');$(id).focus()};
const askBudget=()=>{pop(title('مصروف البيت الشهري')+`${amount('bv',budget(now()))}<p class="soft sm">بيتحسب من الشهر ده وطالع. الشهور اللي فاتت بتفضل زي ما هي.</p><button class="btn ok" data-act="budgetOk" aria-label="حفظ">${ic('check')}</button>`,'bv');$('bv').oninput=e=>typed(e.target);$('bv').onkeydown=e=>{if(e.key==='Enter')act.budgetOk()}};
const dayGrid=v=>`<div class="days">${Array.from({length:28},(_,i)=>`<button data-day="${i+1}" aria-pressed="${v===i+1}">${i+1}</button>`).join('')}</div>`;

/* ---------- entry sheet ---------- */
const guess=n=>{const k=norm(n);if(!k)return'';const h=D.items.find(i=>norm(i.name)===k);if(h)return cat(h.cat);const w=k.split(' ');
  for(let i=0;i<w.length;i++)for(const t of[w[i]+' '+(w[i+1]||''),w[i],w[i].replace(/^ال/,'')])if(DICT[t.trim()])return DICT[t.trim()];return''};
const ideas=q=>{const m=new Map(),k=norm(q);D.items.forEach((i,n)=>{if(!i.name)return;const x=norm(i.name);if(k&&(!x.includes(k)||x===k))return;const o=m.get(x);if(o)o.s+=1/(1+n/40);else m.set(x,{i,s:1/(1+n/40)})});return[...m.values()].sort((a,b)=>b.s-a.s).slice(0,8).map(x=>x.i)};
const openSheet=id=>{
  const i=id&&D.items.find(x=>x.id===id);if(id&&!i)return;
  ed=i?{id,at:i.at,cat:cat(i.cat),own:true,date:day0(i.at)}:{id:'',cat:'',own:false,date:day0(Date.now())};
  $('sheet').innerHTML=`<div class="sh" role="dialog" aria-modal="true"><div class="sb"><button data-act="cancel" aria-label="قفل">${ic('x')}</button><h2>${i?'تعديل':'اشتريت إيه؟'}</h2>${Q?`<button data-act="full" aria-label="فتح التطبيق">${ic('full')}</button>`:'<span style="width:46px"></span>'}</div>
${amount('av',i?i.amount:0)}<div class="err" id="ae" role="alert" hidden></div><input class="fld" id="nv" dir="auto" maxlength="60" autocomplete="off" placeholder="اسمها، زي: لبن أو كهربا" aria-label="اسم الحاجة" enterkeyhint="done" value="${i?esc(i.name):''}"><div class="sug" id="sg"></div>
<div class="cats" id="cs">${CATS.map(([k,n])=>`<button data-pick="${k}">${ic(k)}${n}</button>`).join('')}</div>
<div class="seg" id="ds"></div><div class="acts sticky">${i?`<button class="btn del" data-act="del" aria-label="مسح">${ic('trash')}</button>`:''}<button class="btn ok" data-act="ok" aria-label="${i?'حفظ التعديل':'سجل'}">${ic('check')}</button></div></div>`;
  $('sheet').hidden=false;bars();
  $('av').oninput=e=>{typed(e.target);$('ae').hidden=true};$('av').onkeydown=e=>{if(e.key==='Enter')$('nv').focus()};
  $('nv').oninput=()=>{if(!ed.own)ed.cat=guess($('nv').value);chips();cats(true)};$('nv').onkeydown=e=>{if(e.key==='Enter')act.ok()};
  chips();cats(true);dates();if(!i)setTimeout(()=>{if($('av')){$('av').focus();Native.keyboard()}},Q?250:60)};
const chips=()=>{const l=ed.id?[]:ideas($('nv').value);$('sg').hidden=!l.length;$('sg').innerHTML=l.map(i=>`<button data-idea="${i.id}">${esc(i.name)} <span class="soft">${num(i.amount)}</span></button>`).join('')};
const cats=move=>{for(const b of $('cs').children){const on=b.dataset.pick===ed.cat;b.setAttribute('aria-pressed',on);if(on&&move){const c=$('cs'),x=b.getBoundingClientRect(),y=c.getBoundingClientRect();if(x.left<y.left+20||x.right>y.right-20)c.scrollBy({left:x.left+x.width/2-y.left-y.width/2,behavior:'smooth'})}}};
const dates=()=>{const n=apart(ed.date,Date.now()),d=new Date(ed.date);$('ds').innerHTML=`<button data-date="0" aria-pressed="${n===0}">النهارده</button><button data-date="1" aria-pressed="${n===1}">امبارح</button><button data-act="date" aria-pressed="${n>1}">${n>1?dm(+d):'يوم تاني'}</button>`};
const closeSheet=()=>{if(Q)return Native.close();$('sheet').hidden=true;$('sheet').innerHTML='';ed=null;draw()};
window.openQuick=()=>{pull();draw();if($('sheet').hidden||!$('av').value&&!$('nv').value)openSheet()};
const store=i=>Native.save(JSON.stringify(i));

/* ---------- actions ---------- */
const act={
  budget:askBudget,shut:()=>closePop(),
  budgetOk(){const v=piastres($('bv').value);if(!v)return shake('bv');Native.budget(now(),v);feel('done');closePop();refresh();toast('المصروف اتحفظ')},
  start(){pop(title('الشهر بيبدأ يوم كام؟')+`<p class="soft sm">المصروف والإحصائيات بيتحسبوا من اليوم ده لنفس اليوم من الشهر اللي بعده.</p>${dayGrid(start())}`)},
  app:()=>Native.appSettings(),
  more(){limit+=200;$('found').innerHTML=found()},
  save(){Native.saveFile('Masrofy-'+stamp()+'.json','application/json',JSON.stringify({app:'masrofy',version:1,items:D.items,budgets:D.budgets}));wrote='backup'},
  load:()=>Native.openFile(),
  csv(){if(!D.items.length)return toast('لسه مفيش مشتريات تتصدر');
    // A leading = + - @ would run as a formula in Excel.
    const c=s=>'"'+String(s).replace(/^([=+\-@\t])/,"'$1").replace(/"/g,'""')+'"',t=D.items.map(i=>{const d=new Date(i.at);return[`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,c(i.name),c(CN[cat(i.cat)]),(i.amount/100).toFixed(2)].join(',')});
    Native.saveFile('Masrofy-'+stamp()+'.csv','text/csv','\ufeff'+['التاريخ,الاسم,النوع,المبلغ',...t].join('\r\n'));wrote='csv'},
  cancel:()=>closeSheet(),full:()=>Native.openApp(),
  date(){const x=new Date(),v=new Date(ed.date),f=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;pop(title('يوم إيه؟')+`<input class="fld" type="date" id="dv" max="${f(x)}" value="${f(v)}"><button class="btn ok" data-act="dateOk" aria-label="تمام">${ic('check')}</button>`)},
  dateOk(){const[y,m,d]=$('dv').value.split('-').map(Number),t=+new Date(y,m-1,d);if(!t||y<2000||t>Date.now())return shake('dv');ed.date=t;closePop();dates()},
  ok(){
    if(ed.busy)return;const v=piastres($('av').value);
    if(!v){$('ae').textContent=$('av').value?'المبلغ ده مش مظبوط':'اكتب المبلغ الأول';$('ae').hidden=false;return shake('av')}
    const t=Date.now(),today=!apart(ed.date,t),same=ed.id&&!apart(ed.date,ed.at),i={id:ed.id||t.toString(36)+Math.random().toString(36).slice(2,8),amount:v,name:$('nv').value.replace(/\s+/g,' ').trim(),cat:ed.cat||'other',at:same?ed.at:today?t:ed.date+432e5};
    const was=mood(...pace());ed.busy=true;
    if(!store(i)){ed.busy=false;feel('no');return toast('متسجلتش، جرب تاني')}
    Native.coin();pull();const is=mood(...pace());feel(was!==is&&is!=='ok'&&!(was==='over')?'heavy':'done');
    const say=ed.id?'اتعدلت':was!==is&&is==='over'?'اتسجلت، والمصروف خلص':was!==is&&is==='care'?'اتسجلت، والمصروف بيجري':'اتسجلت '+(i.name||CN[i.cat]);
    if(Q){$('sheet').hidden=true;toast(say);return setTimeout(()=>Native.close(),1100)}
    closeSheet();toast(say);const p=document.querySelector('.hero .coin');if(p){p.classList.add('eat');setTimeout(()=>p.classList.remove('eat'),900)}},
  del(){const i=D.items.find(x=>x.id===ed.id);Native.remove(i.id);feel('heavy');pull();closeSheet();toast('اتمسحت',()=>{store(i);refresh()})},
};
const pace=()=>{const k=now(),[a,z]=range(k);return[sum(of(k)),budget(k),(Date.now()-a)/(z-a)]};
const stamp=()=>{const d=new Date();return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
let wrote='';
window.fileSaved=ok=>{feel(ok?'done':'no');if(ok&&wrote==='backup')Native.put('backup',String(Date.now()));refresh();toast(ok?'الملف اتحفظ':'الملف متحفظش، جرب مكان تاني')};
window.restored=n=>{feel(n<0?'no':'done');if(n<0)return toast('الملف ده مش نسخة Masrofy سليمة');if(wiz&&n>=0){Native.put('done','1');wiz=null}refresh();toast('النسخة رجعت: '+cnt(n))};

/* ---------- first run ---------- */
const welcome=()=>{const n=wiz.n;
  const step=[()=>`<h1>أهلًا في Masrofy</h1><p class="soft">مصروف البيت كله في مكان واحد. كل حاجة بتتشتري تتسجل في ثانيتين، وكل ما تصرف يتقضم من الجنيه حتة. اللي فاضل منه هو اللي فاضل معاك.</p><button class="btn" data-wiz="1">يلا نبدأ</button><button class="lnk" data-act="load">عندي نسخة احتياطية</button>`,
  ()=>`<h1>مصروف البيت كام في الشهر؟</h1><p class="soft">المبلغ الثابت المخصص للبيت. تغييره سهل في أي وقت.</p>${amount('wv',piastres(wiz.fixed))}<button class="btn" data-wiz="2">التالي</button>`,
  ()=>`<h1>الشهر بيبدأ يوم كام؟</h1><p class="soft">لو القبض يوم 25 مثلًا، خليه 25.</p>${dayGrid(wiz.start)}<button class="btn" data-wiz="3">التالي</button>`,
  ()=>`<h1>الجنيه فوق الشاشة</h1><p class="soft">زر عائم بيفضل ظاهر فوق أي تطبيق. كل ساعة يفكرك بآخر حاجة اشتريتها، ودوسة عليه تسجل حاجة جديدة.</p>${tried&&!D.overlay?help():''}${D.overlay&&S('bubble')==='1'?`<button class="btn" data-wiz="4">${ic('check')}الزر شغال، ابدأ</button>`:`<button class="btn" data-act="wb">تشغيل الزر العائم</button><button class="lnk" data-wiz="4">مش دلوقتي</button>`}`][n];
  const f=$('wv')&&document.activeElement===$('wv');
  $('app').innerHTML=`<div class="wiz"><div class="hero">${HILLS}${COIN([1,1,.8,.6][n])}</div><div class="body"><div class="dots">${[0,1,2,3].map(i=>`<i class="${i===n?'on':''}"></i>`).join('')}</div>${step()}</div></div>`;
  if(n===1){$('wv').oninput=e=>{typed(e.target);wiz.fixed=e.target.value};$('wv').onkeydown=e=>{if(e.key==='Enter')next(2)};if(f)$('wv').focus()}};
act.wb=()=>{tried=true;Native.bubble(true)};
const next=n=>{if(n===2&&!piastres(wiz.fixed))return shake('wv');if(n===4)feel('done');
  if(n===4){Native.put('start',String(wiz.start));pull();Native.budget(now(),piastres(wiz.fixed));Native.put('done','1');wiz=null;tab='home';refresh();return toast('جاهز. زرار + بيسجل أول حاجة')}
  wiz.n=n;draw();if(n===1){$('wv').focus();Native.keyboard()}};

/* ---------- taps ---------- */
document.addEventListener('click',e=>{
  if(e.target===$('pop'))return closePop();
  if(e.target===$('sheet')){if(Q||!$('av').value&&!$('nv').value||ed.id)closeSheet();return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;press(b);
  if(d.act){act[d.act]();return}
  if(d.go)return go(d.go);
  if('new'in d){return openSheet()}
  if(d.edit)return openSheet(d.edit);
  if(d.wiz)return next(+d.wiz);
  if(d.dot){for(const x of b.parentElement.children)x.classList.toggle('on',x===b);$('dr').innerHTML=dayName(+d.dot)+' '+money(+d.v);return}
  if(d.mon){mon=shift(mon,+d.mon);pick=pick6=-1;limit=80;return draw()}
  if(d.cat){if(tab==='home')mon=now();flt=d.cat;find='';return go('list')}
  if('flt'in d){flt=d.flt;limit=80;const x=document.querySelector('.flt').scrollLeft;draw();const f=document.querySelector('.flt');if(f)f.scrollLeft=x;return}
  if(d.pick){ed.own=true;ed.cat=d.pick;return cats(false)}
  if(d.idea){const i=D.items.find(x=>x.id===d.idea);$('nv').value=i.name;if(!$('av').value)$('av').value=i.amount/100;ed.cat=cat(i.cat);$('ae').hidden=true;chips();return cats(true)}
  if(d.date){const t=new Date();t.setDate(t.getDate()-+d.date);ed.date=day0(+t);return dates()}
  if(d.day){if(wiz){wiz.start=+d.day;return draw()}Native.put('start',d.day);mon='';closePop();refresh();return toast('الشهر بيبدأ يوم '+d.day)}
  if(d.sw){const on=b.getAttribute('aria-checked')==='true';if(d.sw==='bubble'){feel(on?'off':'on');tried=!on;Native.bubble(!on);return}Native.put(d.sw,on?'0':'1');feel(on?'off':'on');return refresh()}
  if(d.seg){Native.put(d.seg,d.v);return refresh()}
});

$('defs').innerHTML=ICONS;
pull();draw();
if(Q)openSheet();
else{
  const s=document.createElement('div');s.id='spl';s.innerHTML=`<div>${COIN(1)}<span>Masrofy</span></div>`;document.body.append(s);
  const out=()=>{s.className='out';setTimeout(()=>s.remove(),300)};s.onclick=out;setTimeout(out,matchMedia('(prefers-reduced-motion:reduce)').matches?400:1500);
}
// The clock moves on while the app stays open.
setInterval(()=>{if(!Q&&!wiz&&tab==='home'&&$('sheet').hidden&&$('pop').hidden&&!document.hidden)draw()},60000);
