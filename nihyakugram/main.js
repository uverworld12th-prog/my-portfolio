(()=>{
'use strict';
const B=[{id:'light',name:'浅煎り',taste:'すっぱい',say:'果物に近い。冷めてからのほうがおいしい',col:'#C48A52'},{id:'mid',name:'中煎り',taste:'あまい',say:'迷ったらこれを多めに。毎朝の一杯向き',col:'#8A4524'},{id:'dark',name:'深煎り',taste:'にがい',say:'牛乳に負けない。夜に少しだけ足しても',col:'#33180F'}];
const $=i=>document.getElementById(i),IMG=window.BEANS,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),reduce=matchMedia('(prefers-reduced-motion: reduce)');
/* 状態：落とした豆の並びだけ。1粒＝2g。重さ・ラベル・味は全部ここから数える */
const FULL=100,state={beans:[],open:false};
const c=$('jar'),g=c.getContext('2d'),pics={};let W=0,H=0,D=1,J=null,R=13,body=[],holding=null,next=0,raf=0,last=0,shown=0;let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
/* 瓶：100粒入ると口の少し下まで来る大きさにする */
function size(){const w=c.clientWidth,h=c.clientHeight,ow=J&&{...J},or=R;W=w;H=h;D=Math.min(2.5,devicePixelRatio||1);c.width=W*D;c.height=H*D;g.setTransform(D,0,0,D,0,0);
  const jh=Math.min(Math.max(90,H-46),470),jw=Math.min(W*.74,jh*.86,380);J={x:(W-jw)/2,w:jw,y:H-jh,h:jh,b:H-7};R=Math.sqrt(jw*jh*.9*.8/(FULL*Math.PI));
  if(ow)body.forEach(b=>{b.x=b.px=J.x+(b.x-ow.x)*J.w/ow.w;b.y=b.py=J.b-(ow.b-b.y)*R/or;b.r=b.k*R});kick()}
function drop(id){if(state.beans.length>=FULL)return;state.beans.push(id);const k=.93+rnd()*.14,x=J.x+J.w/2+(rnd()-.5)*J.w*.42;body.push({id,k,r:R*k,x,y:-R*1.4,px:x+(rnd()-.5)*1.4,py:-R*1.4-3.2,a:rnd()*6.28,w:(rnd()-.5)*.2,hit:0});if(state.beans.length===FULL)stop()}
/* 物理：位置だけで解く。1回 1/120秒 */
function step(){const G=1500/14400;for(const b of body){const vx=(b.x-b.px)*.992,vy=(b.y-b.py)*.997;b.px=b.x;b.py=b.y;b.x+=vx;b.y+=vy+G;b.a+=b.w}
  for(let k=0;k<5;k++){for(let i=0;i<body.length;i++){const a=body[i];for(let j=i+1;j<body.length;j++){const b=body[j],dx=b.x-a.x,m=(a.r+b.r)*.93;if(dx>m||dx<-m)continue;const dy=b.y-a.y;if(dy>m||dy<-m)continue;const q=dx*dx+dy*dy;if(q<m*m&&q>1e-6){const d=Math.sqrt(q),s=(m-d)/d*.5;a.x-=dx*s;a.y-=dy*s;b.x+=dx*s;b.y+=dy*s;if(k===0){land(a);land(b)}}}}
    for(const b of body){const l=J.x+7+b.r*.9,r=J.x+J.w-7-b.r*.9;if(b.x<l)b.x=l;if(b.x>r)b.x=r;if(b.y>J.b-b.r*.8){b.y=J.b-b.r*.8;if(k===0)land(b)}}}
  for(const b of body){const vx=b.x-b.px,vy=b.y-b.py,v=Math.hypot(vx,vy);if(b.hit){b.w=b.w*.9+vx/b.r*.08;if(v<.09){b.px=b.x;b.py=b.y;b.w=0}else{b.px+=vx*.09;b.py+=vy*.09}}}}
function land(b){if(b.hit||b.y<0)return;b.hit=1;tick()}
let acc=0;function run(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(holding&&now>=next){drop(holding);next=now+(reduce.matches?20:62)}acc+=dt;while(acc>1/120){step();acc-=1/120}
  const landed=body.filter(b=>b.hit).length*2;if(shown!==landed){shown=landed;$('num').textContent=shown;render()}draw();const move=holding||body.some(b=>!b.hit||Math.hypot(b.x-b.px,b.y-b.py)>.05);raf=move?requestAnimationFrame(run):0}
function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(run)}}
function glass(x,j){x.save();const r=22;x.lineWidth=5;x.strokeStyle='rgba(255,255,255,.85)';x.fillStyle='rgba(255,255,255,.2)';x.beginPath();x.moveTo(j.x-5,j.y);x.lineTo(j.x+3,j.y+9);x.lineTo(j.x+3,j.b-r+4);x.quadraticCurveTo(j.x+3,j.b+4,j.x+r,j.b+4);x.lineTo(j.x+j.w-r,j.b+4);x.quadraticCurveTo(j.x+j.w-3,j.b+4,j.x+j.w-3,j.b-r+4);x.lineTo(j.x+j.w-3,j.y+9);x.lineTo(j.x+j.w+5,j.y);x.fill();x.stroke();x.restore()}
function shine(x,j){x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.roundRect(j.x+16,j.y+26,9,j.h*.62,5);x.fill()}
function beans(x){for(const b of body){x.save();x.globalAlpha=clamp((b.y-b.r*.6)/(b.r*1.6));x.translate(b.x,b.y);x.rotate(b.a);const w=b.r*2.62,p=pics[b.id];x.shadowColor='rgba(20,8,4,.45)';x.shadowBlur=4;x.shadowOffsetY=2;x.drawImage(p,-w/2,-w*p.height/p.width/2,w,w*p.height/p.width);x.restore()}}
function draw(){g.clearRect(0,0,W,H);glass(g,J);const y=J.b-J.h*.0;beans(g);shine(g,J)}

const btn={};B.forEach(b=>{const e=document.createElement('button');e.type='button';e.dataset.id=b.id;e.innerHTML=`<img src="${IMG[b.id]}" alt="" draggable="false"><b>${b.name}</b><small>${b.taste}</small>`;e.setAttribute('aria-label',`${b.name} ${b.taste}。押している間だけ落ちる`);
  e.addEventListener('pointerdown',v=>{if(v.button)return;try{e.setPointerCapture(v.pointerId)}catch(_){}start(b.id)});['pointerup','pointercancel','lostpointercapture'].forEach(n=>e.addEventListener(n,stop));e.addEventListener('contextmenu',v=>v.preventDefault());
  e.addEventListener('keydown',v=>{if((v.key===' '||v.key==='Enter')){v.preventDefault();if(!v.repeat)start(b.id)}});e.addEventListener('keyup',stop);e.addEventListener('blur',stop);
  /* 読み上げソフトなどの「1回押す」だけの操作では 10粒ずつ */
  e.addEventListener('click',v=>{if(v.detail===0&&!v.pointerType)for(let i=0;i<10;i++)setTimeout(()=>{drop(b.id);kick()},i*60)});
  $('pour').append(e);btn[b.id]=e;const li=document.createElement('li');li.innerHTML=`<img src="${IMG[b.id]}" alt="" loading="lazy"><div><h3>${b.name} ${b.taste}</h3><p>${b.say}</p></div>`;$('list').append(li)});
function start(id){if(state.beans.length>=FULL||state.open)return;holding=id;next=0;btn[id].classList.add('on');kick()}
function stop(){if(!holding)return;btn[holding].classList.remove('on');holding=null}
const cnt=id=>state.beans.filter(b=>b===id).length*2;
function taste(){const v=B.map(b=>[b,cnt(b.id)]).sort((a,b)=>b[1]-a[1]),[p,q]=v;const near={light:'すっぱめ',mid:'あまめ',dark:'にがめ'};return q[1]===0?`${p[0].taste}だけの豆`:p[1]-q[1]<=20?`${near[p[0].id]}と${near[q[0].id]}が半々`:`${near[p[0].id]} 少し${near[q[0].id]}`}
function render(){const n=state.beans.length*2,full=shown>=FULL*2;$('say').textContent=full?'200g ちょうど':n===0?'押しつづけると落ちます':n<120?`あと${200-n}g`:n<200?`もう少し あと${200-n}g`:'';$('bench').classList.toggle('full',full);$('pour').style.display=full?'none':'';$('done').hidden=!full}
function clear(){stop();state.beans=[];body=[];shown=0;$('num').textContent=0;render();draw()}
$('reset').addEventListener('click',clear);$('back').addEventListener('click',()=>{clear();scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'})});

function snap(x,s,pad){const k=(s-pad*2)/(J.h+14);x.save();x.translate(s/2-W/2*k,s-pad-J.b*k-6*k);x.scale(k,k);glass(x,J);beans(x);shine(x,J);x.restore()}
const mix=()=>B.filter(b=>cnt(b.id)).map(b=>`${b.name} ${cnt(b.id)}g`);
/* 押したまま200gになった指を離しただけでは貼らない */
let downOn=null;addEventListener('pointerdown',e=>{downOn=e.target},true);
$('label').addEventListener('click',e=>{if(e.detail>0&&!$('label').contains(downOn))return;openLabel()});
const openLabel=(()=>{const p=$('pic');p.width=p.height=760;const x=p.getContext('2d');snap(x,760,40);$('lT').textContent=taste();$('mix').textContent='';mix().forEach(t=>{const s=document.createElement('span');s.textContent=t;$('mix').append(s)});state.open=true;$('dlg').showModal();$('tag').focus({preventScroll:true});$('dlg').scrollTop=0;stamp();const t0=performance.now(),f=()=>{const t=clamp((performance.now()-t0)/(reduce.matches?1:380)),e=1-Math.pow(1-t,3);$('tag').style.transform=`scale(${1.35-.35*e}) rotate(${(1-e)*-7}deg)`;$('dlg').style.opacity=clamp(t*3);if(t<1)requestAnimationFrame(f)};f()});
$('dlg').addEventListener('close',()=>{state.open=false});$('again').addEventListener('click',()=>{$('dlg').close();clear()});
async function cardBlob(){const c=document.createElement('canvas');c.width=1080;c.height=1440;const x=c.getContext('2d'),n=$('name').value.trim()||'名前のない豆';try{await Promise.all([document.fonts.load('400 90px "Dela Gothic One"',n+taste()+'二百瓦'),document.fonts.load('800 36px "M PLUS 1p"',mix().join('')+'架空の店の自主制作です')])}catch(_){}
  x.fillStyle='#fff';x.fillRect(0,0,1080,1440);x.fillStyle='#E2401F';x.fillRect(0,0,1080,44);x.fillStyle='#161311';x.font='400 42px "Dela Gothic One",sans-serif';x.fillText('二百瓦',72,130);x.font='400 90px "Dela Gothic One",sans-serif';x.fillText(n,72,250,936);x.fillRect(72,284,936,6);
  const p=document.createElement('canvas');p.width=p.height=800;const q=p.getContext('2d');q.fillStyle='#A9CDBD';q.fillRect(0,0,800,800);snap(q,800,44);x.drawImage(p,140,320);x.font='400 52px "Dela Gothic One",sans-serif';x.fillText(taste(),72,1218,936);x.font='800 36px "M PLUS 1p",sans-serif';x.fillText(mix().join('　'),72,1286,936);x.font='500 26px "M PLUS 1p",sans-serif';x.fillStyle='#5c625f';x.fillText('架空の店の自主制作です',72,1376);return new Promise(r=>c.toBlob(r,'image/png'))}
$('save').addEventListener('click',async()=>{const b=$('save');try{const u=URL.createObjectURL(await cardBlob()),a=document.createElement('a');a.href=u;a.download='nihyakugram-label.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);b.textContent='保存しました'}catch(_){b.textContent='保存できませんでした'}setTimeout(()=>b.textContent='ラベルを保存',2200)});

let ac=null,on=false;function tone(f,d,v){if(!on||!ac)return;const t=ac.currentTime,o=ac.createOscillator(),k=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+d);k.gain.setValueAtTime(v,t);k.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(k).connect(ac.destination);o.start(t);o.stop(t+d)}
function tick(){tone(900+rnd()*900,.05,.12)}function stamp(){tone(170,.2,.5)}
$('sound').addEventListener('click',()=>{on=!on;if(on){ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}$('sound').textContent=on?'音 あり':'音 なし';$('sound').setAttribute('aria-pressed',on)});
addEventListener('resize',()=>{if(c.clientWidth!==W||c.clientHeight!==H)size()});
window.__nihyaku={state,cardBlob,ready:Promise.all(B.map(async b=>{const im=new Image();im.src=IMG[b.id];await im.decode();pics[b.id]=im})).then(async()=>{try{await document.fonts.ready}catch(_){}size();render()})};
})();
