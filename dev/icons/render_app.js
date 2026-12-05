// แปลง dev/icons/app/*.svg → PNG ทุกขนาดที่เว็บใช้ (ไว้ใน dev/icons/app/ ก่อน · deploy ค่อย copy ไปราก)
const {chromium}=require('playwright');const fs=require('fs');const D=__dirname+'/app/';
const J=[['any',512,'icon-512.png'],['any',192,'icon-192.png'],['mask',512,'icon-maskable-512.png'],['full',180,'apple-touch-icon.png']];
(async()=>{const b=await chromium.launch();
for(const [k,n,out] of J){const p=await b.newPage({viewport:{width:n,height:n}});
  await p.setContent('<style>html,body{margin:0;background:transparent}svg{display:block;width:'+n+'px;height:'+n+'px}</style>'+fs.readFileSync(D+k+'.svg','utf8'));
  await p.screenshot({path:D+out,omitBackground:k==='any'});await p.close();}
await b.close();console.log('rendered');})();
