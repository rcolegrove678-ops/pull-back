// node test.cjs: serves site/, plays a whole day with the solver, takes screenshots
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),out=process.env.OUT||'.';
const T={'.html':'text/html','.js':'text/javascript'};
const sv=http.createServer((q,r)=>{if(q.url==='/bot.js'){r.writeHead(200,{'content-type':'text/javascript'});return r.end(fs.readFileSync(path.join(__dirname,'bot.js'),'utf8').replace('./site/','./'))}const f=path.join(__dirname,'site',q.url==='/'?'index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]});r.end(fs.readFileSync(f))}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),cx=await b.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true}),p=await cx.newPage();
 p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_FAILED/.test(m.text())&&console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('PAGEERR',e.stack));
 await p.route('https://fonts.*/**',r=>r.abort());await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'node_modules/three',new URL(r.request().url()).pathname.split('three@0.187.0/')[1]))}));
 if(process.env.LIVE!=='1')await p.addInitScript(()=>{window.requestAnimationFrame=()=>1});
 const open=async()=>{await p.goto(`http://localhost:${sv.address().port}/`);await p.waitForFunction(()=>window.__pb&&!document.getElementById('load'),null,{timeout:30000})},shot=n=>p.screenshot({path:`${out}/${n}.png`});
 await open();
 if(process.env.LIVE==='1'){
  const st=()=>p.evaluate(()=>JSON.stringify({mode:__pb.mode,n:__pb.count,x:+__pb.car.x.toFixed(2),y:+__pb.car.y.toFixed(2),hint:hint.hidden?'':hint.textContent,kind:__pb.run?.kind}));
  await p.click('#logo');await p.waitForTimeout(200);await p.click('#play');await p.waitForTimeout(1000);console.log('start',await st());
  await p.mouse.move(200,500);await p.mouse.down();await p.mouse.move(170,600,{steps:5});await p.mouse.up();console.log('released',await st());await p.waitForFunction(()=>__pb.mode!=='roll',null,{timeout:20000});console.log('rest',await st());
  await p.keyboard.down('ArrowLeft');await p.waitForTimeout(500);await p.keyboard.up('ArrowLeft');await p.keyboard.press(' ');console.log('key launch',await st());await p.waitForFunction(()=>__pb.mode!=='roll',null,{timeout:20000});console.log('rest',await st());await p.click('#home');await p.waitForTimeout(900);console.log('menu',await st());
 }else{
  await p.evaluate(()=>__pb.draw(.016));await shot('menu');
  // gifts and garage
  const spin=n=>p.evaluate(n=>{for(let i=0;i<n;i++)__pb.draw(.016)},n);
  await p.evaluate(()=>__pb.openGift());await spin(5);await shot('g1');await p.evaluate(()=>__pb.shakeGift());await spin(62);await shot('g2');console.log('gift',await p.evaluate(()=>gtitle.textContent+' | left '+__pb.save.gifts+' own '+__pb.save.own.length));
  await p.evaluate(()=>{__pb.save.gifts=2;__pb.save.own=__pb.ITEMS.filter((_,i)=>i%7).map(i=>i.id);__pb.save.wear={paint:'paint-grape',pattern:'pattern-stars',topper:'topper-duck',wheels:'wheels-gold',trail:'trail-rainbow'};__pb.garage();[...tabs.children][2].click()});await spin(50);await shot('g3');
  await p.evaluate(()=>{__pb.home()});await spin(50);await shot('g4');
  console.log('pickup',await p.evaluate(()=>{let n=0,seen=0;for(let i=0;i<40;i++){__pb.save.extra=null;__pb.begin('random');if(__pb.gift){seen++;const g=__pb.gift,b=__pb.save.gifts;for(let k=0;k<130;k++)__pb.draw(.016);__pb.fire(0,.1);__pb.car.x=g.x-.5;__pb.car.y=g.y;__pb.tick(1/60);if(__pb.save.gifts===b+1)n++}__pb.save.gifts=2}return n+' of '+seen+' collected, 40 tables'}));
  await p.evaluate(()=>{for(let i=0;i<300;i++){__pb.save.extra=null;__pb.begin('random');if(__pb.gift)break}for(let k=0;k<50;k++)__pb.draw(.016)});await p.waitForTimeout(1700);await shot('g5');
  // a whole round, played by the shaky player from bot.js through the real game
  const bot=()=>p.evaluate(async()=>{const B=await import('/bot.js');window.play=()=>{const L=__pb.L,far=B.distances(L);let g=0;while(__pb.mode==='aim'){__pb.fire(...B.choose(L,far,__pb.car.x,__pb.car.y,__pb.clock));let k=0;while(__pb.mode==='roll'&&k++<900)__pb.tick(1/60);if(++g>14)break}return [(L.kinds||['warm-up']).join('+'),'length',Math.round(L.len||13),'par',L.par,'took',__pb.count,__pb.mode].join(' ')};window.adv=()=>{let g=0;while(__pb.mode==='won'&&g++<300)__pb.tick(1/60)}});
  await bot();await p.evaluate(()=>{__pb.save.gifts=1;__pb.save.days={1:{s:[2,2,3],f:0,p:[3,3,4],paid:1}};__pb.home();});console.log('old day',await p.evaluate(()=>today.textContent+' | '+stats.textContent));
  await p.evaluate(()=>__pb.begin('warm'));console.log(await p.evaluate(()=>{const r=play();adv();return r}));
  for(let i=0;i<9;i++){
   if(i===4){await open();await bot();await p.evaluate(()=>__pb.begin('daily'));console.log('reload keeps',await p.evaluate(()=>where.textContent+' | '+tag.textContent))}
   if(i<3||i===5){await p.evaluate(()=>{for(let i=0;i<60;i++)__pb.draw(.05);__pb.cam.tour=0;for(let i=0;i<60;i++)__pb.draw(.05);__pb.aim={ang:1.4,pow:.7};__pb.draw(.016)});await p.waitForTimeout(1600);await shot('t'+i);await p.evaluate(()=>{__pb.aim=null})}
   if(i===1){await p.evaluate(()=>{__pb.cam.peek=9;for(let i=0;i<60;i++)__pb.draw(.05)});await shot('peek');await p.evaluate(()=>{__pb.cam.peek=0;for(let i=0;i<60;i++)__pb.draw(.05);__pb.save.days[1].now=null;const c=__pb.car,n=__pb.count;__pb.fire(1.57,.5);for(let i=0;i<8;i++){__pb.tick(1/60);__pb.draw(.016)}__pb.finger={x:-3.2,y:c.y-__pb.cam.y+4};for(let i=0;i<10;i++){__pb.tick(1/60);__pb.draw(.016)}});await shot('drift');await p.evaluate(()=>{__pb.finger=null;let k=0;while(__pb.mode==='roll'&&k++<900)__pb.tick(1/60)})}
   console.log(i+1,await p.evaluate(()=>{const r=play();adv();return r}))}
  await p.evaluate(()=>__pb.draw(.016));await p.waitForTimeout(1600);await shot('done');console.log(await p.evaluate(()=>__pb.shareText(1,__pb.save.days[1])));
 }
 await b.close();sv.close()});
