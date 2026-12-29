import './style.css';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

type Controls = { gas: boolean; brake: boolean; left: boolean; right: boolean };
const controls: Controls = { gas:false, brake:false, left:false, right:false };
const speedEl = document.querySelector<HTMLSpanElement>('#speed')!;
const loadingEl = document.querySelector<HTMLDivElement>('#loading')!;
const cameraBtn = document.querySelector<HTMLButtonElement>('#camera')!;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8eb6d0);
scene.fog = new THREE.Fog(0x8eb6d0, 90, 260);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.querySelector('#app')!.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff, 0x43513d, 2.0));
const sun = new THREE.DirectionalLight(0xfff0d8, 3.0);
sun.position.set(-35, 65, 25); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);

const mat = (color:number, roughness=0.8, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const grassMat=mat(0x3c7049), asphaltMat=mat(0x30353a,0.95), lineMat=mat(0xe8e4d6), curbMat=mat(0xd8d8d2);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500),grassMat);
ground.rotation.x=-Math.PI/2; ground.position.y=-0.18; ground.receiveShadow=true; scene.add(ground);

// Closed oval test circuit: two straight sections joined by broad semicircles.
const trackGroup = new THREE.Group(); scene.add(trackGroup);
const trackShape = new THREE.Shape();
trackShape.moveTo(-48,-18); trackShape.lineTo(48,-18);
trackShape.absarc(48,0,18,-Math.PI/2,Math.PI/2,false);
trackShape.lineTo(-48,18);
trackShape.absarc(-48,0,18,Math.PI/2,Math.PI*1.5,false);
const trackGeo = new THREE.ShapeGeometry(trackShape, 48);
const track = new THREE.Mesh(trackGeo, asphaltMat);
track.rotation.x=-Math.PI/2; track.position.y=0; track.receiveShadow=true; trackGroup.add(track);

// Center dashed guide and edge lines.
function line(points:THREE.Vector3[], color:number, width=0.22){
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 180, width, 6, false), mat(color,0.9));
  mesh.position.y=0.04; trackGroup.add(mesh);
}
line([new THREE.Vector3(-48,0,-18),new THREE.Vector3(0,0,-18),new THREE.Vector3(48,0,-18)],0xe9e1c7,0.13);
line([new THREE.Vector3(-48,0,18),new THREE.Vector3(0,0,18),new THREE.Vector3(48,0,18)],0xe9e1c7,0.13);
for(let x=-42;x<43;x+=9){
  const dash=new THREE.Mesh(new THREE.BoxGeometry(4,0.06,0.22),lineMat);
  dash.position.set(x,0.08,0); trackGroup.add(dash);
}
// Simple curbs at straight edges.
for(const z of [-18.8,18.8]){
  const curb=new THREE.Mesh(new THREE.BoxGeometry(96,0.22,1.1),curbMat);
  curb.position.set(0,0.05,z); curb.receiveShadow=true; trackGroup.add(curb);
}

// Sparse scenery: trees and low barriers outside the road.
const trunkMat=mat(0x60452e), leafMat=mat(0x245a3a);
for(let i=0;i<42;i++){
  const x=-92+(i*37)%184, z=(i%2?1:-1)*(27+(i%5)*5);
  if(Math.abs(x)<58 && Math.abs(z)<27) continue;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.4,2.4,7),trunkMat);
  trunk.position.set(x,1.2,z); trunk.castShadow=true; scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(2.2,5,8),leafMat);
  crown.position.set(x,4.5,z); crown.castShadow=true; scene.add(crown);
}
for(let i=0;i<12;i++){
  const b=new THREE.Mesh(new THREE.BoxGeometry(4,0.8,0.65),mat(0x777f83));
  b.position.set(-48+i*8,0.4,-23); b.castShadow=true; scene.add(b);
}

// Procedural sports car, intentionally self-contained so no external model is required.
const car = new THREE.Group(); scene.add(car);
const paint = new THREE.MeshPhysicalMaterial({color:0xd51f2a,metalness:.72,roughness:.24,clearcoat:1,clearcoatRoughness:.12});
const glass = new THREE.MeshPhysicalMaterial({color:0x152a38,metalness:.25,roughness:.12,transparent:true,opacity:.82});
const rubber=mat(0x111316,.95), alloy=mat(0xb8c2c8,.28,.85), dark=mat(0x20252a,.55,.3);
const body=new THREE.Mesh(new THREE.BoxGeometry(2.25,.62,4.25),paint);
body.position.y=.88; body.castShadow=true; car.add(body);
const hood=new THREE.Mesh(new THREE.BoxGeometry(2.18,.2,1.15),paint); hood.position.set(0,1.16,-1.45); car.add(hood);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.72,.72,1.9),glass);
cabin.position.set(0,1.48,.22); cabin.castShadow=true; car.add(cabin);
const roof=new THREE.Mesh(new THREE.BoxGeometry(1.7,.12,1.72),paint); roof.position.set(0,1.86,.22); car.add(roof);
const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.28,.28,.22),dark); bumper.position.set(0,.62,-2.12); car.add(bumper);
const wheels:THREE.Group[]=[];
for(const x of [-1.13,1.13]) for(const z of [-1.35,1.35]){
  const wheel=new THREE.Group(); wheel.position.set(x,.62,z); car.add(wheel); wheels.push(wheel);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,20),rubber);
  tire.rotation.z=Math.PI/2; tire.castShadow=true; wheel.add(tire);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.3,16),alloy);
  hub.rotation.z=Math.PI/2; wheel.add(hub);
}
for(const x of [-.75,.75]){
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.48,.18,.06),mat(0xfff2c6,.25));
 lamp.position.set(x,1,-2.16); car.add(lamp);
 const tail=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.06),mat(0xff2118,.25));
 tail.position.set(x,.98,2.16); car.add(tail);
}

// Rapier rigid body drives the car's position. Arcade-style tire forces keep controls readable.
await RAPIER.init();
const world = new RAPIER.World({x:0,y:-9.81,z:0});
world.timestep=1/60;
const chassisDesc=RAPIER.RigidBodyDesc.dynamic().setTranslation(0,1.0,-10).setLinearDamping(1.0).setAngularDamping(5);
const chassis=world.createRigidBody(chassisDesc);
world.createCollider(RAPIER.ColliderDesc.cuboid(1.05,.38,2.0).setMass(1100).setFriction(.9),chassis);
const floorBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,-.35,0));
world.createCollider(RAPIER.ColliderDesc.cuboid(250,.15,250).setFriction(1.2),floorBody);

let heading=0, velocity=0, steer=0, cameraMode=0;
const cameraNames=['خلفية','كبوت','داخلية'];
function setCamera(){cameraBtn.textContent='الكاميرا: '+cameraNames[cameraMode];}
cameraBtn.addEventListener('click',()=>{cameraMode=(cameraMode+1)%3;setCamera();});
function setKey(key:string,down:boolean){
 if(key==='w'||key==='arrowup') controls.gas=down;
 if(key==='s'||key==='arrowdown'||key===' ') controls.brake=down;
 if(key==='a'||key==='arrowleft') controls.left=down;
 if(key==='d'||key==='arrowright') controls.right=down;
}
addEventListener('keydown',e=>{setKey(e.key.toLowerCase(),true);if(e.key.toLowerCase()==='c'){cameraMode=(cameraMode+1)%3;setCamera();}});
addEventListener('keyup',e=>setKey(e.key.toLowerCase(),false));
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(btn=>{
 const k=btn.dataset.key as keyof Controls;
 const on=(e:Event)=>{e.preventDefault();controls[k]=true;};
 const off=(e:Event)=>{e.preventDefault();controls[k]=false;};
 btn.addEventListener('pointerdown',on); btn.addEventListener('pointerup',off);
 btn.addEventListener('pointercancel',off); btn.addEventListener('pointerleave',off);
});

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 const throttle=controls.gas?1:0, brake=controls.brake?1:0;
 const targetSteer=(controls.left?1:0)-(controls.right?1:0);
 steer=THREE.MathUtils.damp(steer,targetSteer,7,dt);
 const accel=throttle*19-brake*32-(velocity>0?2.2: -2.2);
 velocity+=accel*dt;
 velocity=THREE.MathUtils.clamp(velocity,-7,48);
 const grip=THREE.MathUtils.clamp(Math.abs(velocity)/8,0,1);
 heading += steer * velocity * .014 * grip * dt*60;
 const forward=new THREE.Vector3(Math.sin(heading),0,-Math.cos(heading));
 const p=chassis.translation();
 const next=new THREE.Vector3(p.x,1,p.z).addScaledVector(forward,velocity*dt);
 chassis.setTranslation({x:next.x,y:1,z:next.z},true);
 chassis.setRotation({x:0,y:Math.sin(heading/2),z:0,w:Math.cos(heading/2)},true);
 world.step();
 const pos=chassis.translation();
 car.position.set(pos.x,0,pos.z); car.rotation.y=heading;
 wheels.forEach((w,i)=>{w.rotation.x += velocity*dt*1.8;if(i<2)w.rotation.y=steer*.35;});
 const kmh=Math.round(Math.abs(velocity)*3.6);
 speedEl.textContent=String(kmh).padStart(3,'0');
 let desired:THREE.Vector3, look:THREE.Vector3;
 if(cameraMode===0){
  desired=car.position.clone().add(new THREE.Vector3(Math.sin(heading)*8,5.2,Math.cos(heading)*8));
  look=car.position.clone().add(new THREE.Vector3(0,1,0));
 }else if(cameraMode===1){
  desired=car.position.clone().add(new THREE.Vector3(0,1.7, -1.1).applyAxisAngle(new THREE.Vector3(0,1,0),heading));
  look=car.position.clone().add(forward.clone().multiplyScalar(12)).add(new THREE.Vector3(0,1,0));
 }else{
  desired=car.position.clone().add(new THREE.Vector3(0,1.48,.2).applyAxisAngle(new THREE.Vector3(0,1,0),heading));
  look=car.position.clone().add(forward.clone().multiplyScalar(20)).add(new THREE.Vector3(0,1,0));
 }
 camera.position.lerp(desired,1-Math.exp(-5*dt)); camera.lookAt(look);
 renderer.render(scene,camera);
}
setCamera();
animate();
setTimeout(()=>loadingEl.classList.add('done'),700);

addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
});