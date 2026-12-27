// node icon.cjs: renders the app icon from the real toy car
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const page=`<body style="margin:0"><canvas id=c width=1024 height=1024></canvas><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';import {toyCar} from '/site/look.js';
const r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(1024,1024,false);r.shadowMap.enabled=true;const s=new THREE.Scene();s.background=new THREE.Color('#ffce45');
const car=toyCar('#e23b2e');car.rotation.y=.95;s.add(car);const g=new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#ffce45'}));g.receiveShadow=true;s.add(g);
const d=new THREE.DirectionalLight('#fff4e0',2.6);d.position.set(-3,6,3);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.normalBias=.01;Object.assign(d.shadow.camera,{left:-2,right:2,top:2,bottom:-2});s.add(d,new THREE.HemisphereLight('#fff','#d9b9a0',1.9));
const m=new THREE.MeshBasicMaterial({color:'#1c2340'});for(let i=0;i<3;i++){const q=new THREE.Mesh(new THREE.CircleGeometry(.085-.012*i,24).rotateX(-Math.PI/2),m);const k=.92+i*.27;q.position.set(Math.cos(.95)*k,.01,-Math.sin(.95)*k);s.add(q)}
const k=new THREE.PerspectiveCamera(27,1,.1,50);k.position.set(-.02,3.6,3);k.lookAt(-.02,.2,-.04);r.render(s,k);window.ok=1</script>`;
const sv=http.createServer((q,r)=>{if(q.url==='/'){r.setHeader('content-type','text/html');return r.end(page)}const f=path.join(__dirname,q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(f))}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.log(e.stack));await p.goto(`http://localhost:${sv.address().port}/`);await p.waitForFunction(()=>window.ok);fs.mkdirSync('icons',{recursive:true});
 for(const s of [180,192,512]){const u=await p.evaluate(s=>{const o=document.createElement('canvas');o.width=o.height=s;const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,s,s);return o.toDataURL('image/png')},s);fs.writeFileSync(`icons/icon-${s}.png`,Buffer.from(u.split(',')[1],'base64'))}
 await b.close();sv.close()});
