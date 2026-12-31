// Draws the widget's houses from house.js, one for each sky. Usage: node tools/widget.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),m=path.join(__dirname,'../app/src/main');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:300,height:320}});
await p.setContent(`<body style="margin:0"><style>.shu{transform:translateY(var(--s))}</style><div id="h"></div><script>${fs.readFileSync(m+'/assets/house.js')}</script>`);
for(const[g,left]of[1,.62,.25,0].entries()){
  const data=await p.evaluate(async left=>{const h=document.getElementById('h');h.innerHTML=HOUSE(left);const s=h.firstChild;s.querySelectorAll('.shu').forEach(e=>e.style.transform=`translateY(${e.style.getPropertyValue('--s')})`);s.setAttribute('xmlns','http://www.w3.org/2000/svg');s.setAttribute('width',300);s.setAttribute('height',384);
    const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.outerHTML);await i.decode();const c=document.createElement('canvas');c.width=300;c.height=384;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.9)},left);
  fs.writeFileSync(`${m}/res/drawable-nodpi/house${g}.webp`,Buffer.from(data.split(',')[1],'base64'))}
await b.close()})();
