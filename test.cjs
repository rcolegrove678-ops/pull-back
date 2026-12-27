// node test.cjs: serves site/, plays a whole day with the solver, takes screenshots
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),out=process.env.OUT||'.';
const T={'.html':'text/html','.js':'text/javascript'};
const sv=http.createServer((q,r)=>{const f=path.join(__dirname,'site',q.url==='/'?'index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]});r.end(fs.readFileSync(f))}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),cx=await b.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true}),p=await cx.newPage();
 p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_FAILED/.test(m.text())&&console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('PAGEERR',e.stack));
 await p.route('https://fonts.*/**',r=>r.abort());await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'node_modules/three',new URL(r.request().url()).pathname.split('three@0.187.0/')[1]))}));
 if(process.env.LIVE!=='1')await p.addInitScript(()=>{window.requestAnimationFrame=()=>1});
 const open=async()=>{await p.goto(`http://localhost:${sv.address().port}/`);await p.waitForFunction(()=>window.__pb&&!document.getElementById('load'),null,{timeout:30000})},shot=n=>p.screenshot({path:`${out}/${n}.png`});
 await open();
 if(process.env.LIVE==='1'){
  const st=()=>p.evaluate(()=>JSON.stringify({mode:__pb.mode,n:__pb.count,x:+__pb.car.x.toFixed(2),y:+__pb.car.y.toFixed(2),hint:hint.hidden?'':hint.textContent,kind:__pb.run?.kind}));
  await p.click('#buttons .go');await p.waitForTimeout(400);console.log('start',await st());
  await p.mouse.move(200,500);await p.mouse.down();await p.mouse.move(170,600,{steps:5});await p.mouse.up();console.log('released',await st());await p.waitForFunction(()=>__pb.mode!=='roll',null,{timeout:20000});console.log('rest',await st());
  await p.keyboard.down('ArrowLeft');await p.waitForTimeout(500);await p.keyboard.up('ArrowLeft');await p.keyboard.press(' ');console.log('key launch',await st());await p.waitForFunction(()=>__pb.mode!=='roll',null,{timeout:20000});console.log('rest',await st());await p.click('#home');console.log('menu',await st());
 }else{
  await p.evaluate(()=>__pb.draw(.016));await shot('menu');
  await p.evaluate(()=>{__pb.begin('warm');for(let i=0;i<130;i++)__pb.tick(1/60);__pb.draw(.016);window.play=()=>{const q=__pb.solve(__pb.L);const n=__pb.run.i;for(const [a,w] of q.plan){__pb.fire(a,w);let g=0;while(__pb.mode==='roll'&&g++<900)__pb.tick(1/60)}return JSON.stringify({kind:__pb.L.kind,par:__pb.L.par,n:__pb.count,mode:__pb.mode})};window.adv=()=>{let g=0;while(__pb.mode==='won'&&g++<300)__pb.tick(1/60)}});await p.waitForTimeout(1700);await shot('warm');
  console.log('warm',await p.evaluate(()=>{const r=play();adv();return r}));
  for(let i=0;i<3;i++){await p.evaluate(()=>{__pb.aim={ang:1.2,pow:.7};for(let i=0;i<20;i++)__pb.draw(.05)});await p.waitForTimeout(1700);await shot('t'+i);await p.evaluate(()=>{__pb.aim=null});
   console.log(await p.evaluate(()=>play()));if(i===0){await p.evaluate(()=>{for(let i=0;i<14;i++)__pb.draw(.016)});await shot('win')}
   if(i===1){await open();console.log('reload keeps',await p.evaluate(()=>JSON.stringify(__pb.save.days)));await p.evaluate(()=>{__pb.begin('daily');window.play=()=>{const q=__pb.solve(__pb.L);for(const [a,w] of q.plan){__pb.fire(a,w);let g=0;while(__pb.mode==='roll'&&g++<900)__pb.tick(1/60)}return JSON.stringify({kind:__pb.L.kind,par:__pb.L.par,n:__pb.count,mode:__pb.mode})};window.adv=()=>{let g=0;while(__pb.mode==='won'&&g++<300)__pb.tick(1/60)}})}else await p.evaluate(()=>adv())}
  await p.evaluate(()=>__pb.draw(.016));await p.waitForTimeout(1600);await shot('done');console.log(await p.evaluate(()=>{const d=Object.keys(__pb.save.days)[0];return __pb.shareText(+d,__pb.save.days[d])}));
 }
 await b.close();sv.close()});
