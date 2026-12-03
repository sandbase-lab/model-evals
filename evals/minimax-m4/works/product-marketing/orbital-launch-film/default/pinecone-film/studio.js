(async()=>{
const T=THREE,b=window.BRIEF;
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});renderer.setSize(1080,1080);renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene();scene.background=new T.Color('#071018');
const camera=new T.PerspectiveCamera(b.camera.fov||40,1,.05,200);
const key=new T.DirectionalLight(0xffe4c8,b.lighting.key??3);key.position.set(3,5,4);scene.add(key);
const fill=new T.HemisphereLight(0xb7d6ed,0x20180f,b.lighting.fill??1);scene.add(fill);
let seed=b.seed>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const model=await window.createSubject({THREE:T,brief:b,random,loadTexture:url=>new T.TextureLoader().loadAsync(url)});
if(!model?.root?.isObject3D||typeof model.update!=='function')throw Error('Subject must return {root, update}');
scene.add(model.root);const clock={time:0};
function draw(){const t=clock.time,u=t/b.duration,a=(u-.5)*(b.camera.orbit??.35),d=b.camera.distance??6;camera.position.set(Math.sin(a)*d,b.camera.height??1,Math.cos(a)*d);camera.lookAt(0,0,0);model.update({time:t,progress:u});renderer.render(scene,camera)}
const timeline=gsap.timeline({paused:true,onUpdate:draw}).to(clock,{time:b.duration,duration:b.duration,ease:'none'});window.__timelines.main=timeline;draw();window.__ready=true;
})().catch(e=>{document.body.dataset.renderError=e.message;console.error(e)});
