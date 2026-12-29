(()=>{
'use strict';
const T=[{id:'dusk',name:'夕暮れ',h:'17時',say:'山が青くなる前に ひと風呂',card:'夕暮れの湯に入りました\n雪が青く見えます'},
{id:'night',name:'夜',h:'21時',say:'灯りは足もとだけ 雪の音がします',card:'夜の湯に入りました\n灯りが湯に浮いています'},
{id:'morn',name:'朝',h:'6時',say:'起きたらそのまま もう一度',card:'朝の湯に入りました\n山のうしろが明るいです'}];
const $=i=>document.getElementById(i),IMG=window.KUMOMA_SCENES,reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),by=i=>T.find(t=>t.id===i);
/* 状態はこの1つだけ。拭いた所は細かい升目で数える */
const state={time:'dusk',wiped:0,busy:false};
const fog=$('fog'),g=fog.getContext('2d'),scene=$('scene'),pics={};let W=0,H=0,D=1,grid=[],drips=[],raf=0,last=0;
const GX=18,GY=22;let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const load=Promise.all(T.map(async t=>{const im=new Image();im.src=IMG[t.id];await im.decode();pics[t.id]=im}));

/* 写真を窓の大きさに合わせる（CSS の object-fit:cover と同じ計算） */
function cover(im,w,h){const s=Math.max(w/im.width,h/im.height),a=im.width*s,b=im.height*s;return[(w-a)*.5,(h-b)*.55,a,b]}
/* 曇り：写真を小さくして戻したぼけ＋白＋細かい水の粒。ctx.filter を使わないので Safari でも同じ */
function fogArt(id){const c=document.createElement('canvas');c.width=W*D;c.height=H*D;const x=c.getContext('2d');x.scale(D,D);
  let s=document.createElement('canvas');s.width=18;s.height=Math.round(18*H/W);const q=s.getContext('2d'),[a,b,w,h]=cover(pics[id],W,H),k=18/W;q.imageSmoothingQuality='high';q.drawImage(pics[id],a*k,b*k,w*k,h*k);
  const m=document.createElement('canvas');m.width=90;m.height=Math.round(90*H/W);const n=m.getContext('2d');n.imageSmoothingQuality='high';n.drawImage(s,0,0,m.width,m.height);
  x.imageSmoothingQuality='high';x.drawImage(m,0,0,W,H);x.fillStyle='rgba(218,229,238,.74)';x.fillRect(0,0,W,H);
  for(let i=0;i<W*H/70;i++){const r=.4+rnd()*1.1;x.fillStyle=rnd()<.6?'rgba(255,255,255,.32)':'rgba(70,95,125,.16)';x.beginPath();x.arc(rnd()*W,rnd()*H,r,0,7);x.fill()}return c}
let art=null;
function size(){const r=$('glass').getBoundingClientRect();W=Math.round(fog.clientWidth||r.width);H=Math.round(fog.clientHeight||r.height);D=Math.min(2,devicePixelRatio||1);fog.width=W*D;fog.height=H*D;g.setTransform(D,0,0,D,0,0)}
function fill(alpha=1){g.globalCompositeOperation='source-over';g.globalAlpha=alpha;g.drawImage(art,0,0,W,H);g.globalAlpha=1}
/* 窓に指で書いた字：曇りから字の形を抜く */
function letter(){const wide=W>H*1.1,fs=wide?Math.min(W*.12,H*.3):Math.min(W*.25,H*.2);g.globalCompositeOperation='destination-out';g.font=`400 ${fs}px "Yuji Syuku",serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=fs*.07;g.lineJoin='round';
  const L=wide?['指で拭いて']:['指で','拭いて'],y0=H*(wide?.55:.44)-(L.length-1)*fs*.6;L.forEach((s,i)=>{g.strokeText(s,W/2,y0+i*fs*1.2);g.fillText(s,W/2,y0+i*fs*1.2)});
  g.globalCompositeOperation='source-over'}
function fresh(withLetter){grid=new Uint8Array(GX*GY);state.wiped=0;drips=[];art=fogArt(state.time);g.clearRect(0,0,W,H);fill();if(withLetter)letter();render()}

const rad=()=>clamp(Math.min(W,H)*.105,30,64);
/* 筆は1度だけ描いて使い回す（拭くたびにぼかしを作ると重い） */
let brush=null;function tip(r){const z=Math.ceil(r*2*D);if(brush&&brush.width===z)return brush;brush=document.createElement('canvas');brush.width=brush.height=z;const x=brush.getContext('2d'),q=x.createRadialGradient(z/2,z/2,z*.275,z/2,z/2,z/2);q.addColorStop(0,'rgba(0,0,0,.92)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,z,z);return brush}
function stroke(x0,y0,x1,y1){const r=rad(),t=tip(r),n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/(r*.25))),cw=W/GX,ch=H/GY;g.globalCompositeOperation='destination-out';
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;g.drawImage(t,x-r,y-r,r*2,r*2);
    for(let a=Math.max(0,Math.floor((x-r)/cw));a<=Math.min(GX-1,(x+r)/cw);a++)for(let b=Math.max(0,Math.floor((y-r)/ch));b<=Math.min(GY-1,(y+r)/ch);b++){const u=(a+.5)*cw-x,v=(b+.5)*ch-y;if(u*u+v*v<r*r*.7)grid[b*GX+a]=1}}
  g.globalCompositeOperation='source-over';
  if(!reduce.matches&&rnd()<.16&&drips.length<9){drips.push({x:x1+(rnd()-.5)*r,y:y1+r*.75,v:14+rnd()*30,w:2.2+rnd()*2.2,l:50+rnd()*H*.3,p:rnd()*9});kick()}
  state.wiped=grid.reduce((s,v)=>s+v,0)/grid.length;render();hiss(Math.hypot(x1-x0,y1-y0))}
/* しずく：拭いた所の下から垂れて、細い跡を残す */
function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(run)}}
function run(now){const dt=Math.min(.05,(now-last)/1000);last=now;drips=drips.filter(d=>{const y=d.y,x=d.x;d.p+=dt*2;d.v+=(22+60*Math.max(0,Math.sin(d.p))-d.v)*dt*2;d.y+=d.v*dt;d.x+=Math.sin(d.p*1.7)*dt*4;d.l-=d.y-y;
    g.globalCompositeOperation='destination-out';g.lineCap='round';g.lineWidth=d.w*1.7;g.strokeStyle='rgba(0,0,0,.8)';g.beginPath();g.moveTo(x,y);g.lineTo(d.x,d.y);g.stroke();g.globalCompositeOperation='source-over';return d.l>0&&d.y<H});raf=drips.length?requestAnimationFrame(run):0}

function render(){const ok=state.wiped>.22;document.querySelectorAll('#times button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===state.time));
  const s=state.wiped<.02?'曇って見えません':ok?by(state.time).say.split(' ')[0]:'もう少し拭く';if($('say').textContent!==s)$('say').textContent=s;$('mail').disabled=!ok||state.busy}
let P=null;const at=e=>{const r=fog.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
fog.addEventListener('pointerdown',e=>{if(state.busy||e.button)return;P=at(e);try{fog.setPointerCapture(e.pointerId)}catch(_){}stroke(...P,...P)});
fog.addEventListener('pointermove',e=>{if(!P||state.busy)return;const L=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];(L.length?L:[e]).forEach(c=>{const q=at(c);stroke(...P,...q);P=q})});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>fog.addEventListener(n,()=>P=null));

function tween(ms,step){return new Promise(ok=>{if(reduce.matches)ms=1;const t0=performance.now(),f=()=>{const t=clamp((performance.now()-t0)/ms);step(t);t<1?requestAnimationFrame(f):ok()};requestAnimationFrame(f)})}
$('wipeAll').addEventListener('click',async()=>{if(state.busy)return;state.busy=true;const r=rad(),rows=Math.ceil((H-56)/(r*1.35)),pt=t=>{const v=t*rows,i=Math.min(rows-1,Math.floor(v)),u=v-i;return[(i%2?1-u:u)*W,56+r*.4+(i+u*.6)*r*1.35]};let p=pt(0);await tween(1900,t=>{const steps=reduce.matches?300:1,from=p;if(steps>1){let a=pt(0);for(let i=1;i<=steps;i++){const q=pt(i/steps);stroke(...a,...q);a=q}}else{p=pt(t);stroke(...from,...p)}});state.busy=false;render()});
/* 時間を替える：息をかけたように曇って、別の時間の湯になる */
async function change(id){if(state.busy||id===state.time)return;state.busy=true;drips=[];P=null;render();const old=art;breath();await tween(750,t=>{g.globalAlpha=.09+.2*t;g.drawImage(old,0,0,W,H);g.globalAlpha=1});
  state.time=id;scene.src=IMG[id];const next=fogArt(id);await tween(420,t=>{g.globalAlpha=1;g.drawImage(old,0,0,W,H);g.globalAlpha=t;g.drawImage(next,0,0,W,H);g.globalAlpha=1});state.busy=false;fresh(false)}
T.forEach(t=>{const b=document.createElement('button');b.type='button';b.dataset.id=t.id;b.innerHTML=`${t.name}<small>${t.h}</small>`;b.addEventListener('click',()=>change(t.id));$('times').append(b);
  const li=document.createElement('li');li.innerHTML=`<img src="${IMG[t.id]}" alt="${t.name}の露天風呂。雪の庭と湯けむり" loading="lazy"><div><h3>${t.name} ${t.h}</h3><p>${t.say}</p></div>`;$('hours').append(li)});

/* 葉書：いま拭いてある窓をそのまま写す */
function paint(c,w,h){c.width=w;c.height=h;const x=c.getContext('2d'),s=Math.max(w/W,h/H),dx=(w-W*s)/2,dy=(h-H*s)/2;x.setTransform(s,0,0,s,dx,dy);const [a,b,iw,ih]=cover(pics[state.time],W,H);x.save();x.beginPath();x.rect(0,0,W,H);x.clip();x.drawImage(pics[state.time],a,b,iw,ih);x.drawImage(fog,0,0,W,H);x.restore();x.setTransform(1,0,0,1,0,0)}
$('mail').addEventListener('click',async()=>{if($('mail').disabled)return;paint($('pic'),800,1000);$('dT').textContent=by(state.time).card;$('dlg').showModal();$('card').focus({preventScroll:true});$('dlg').scrollTop=0;await tween(560,t=>{const e=1-Math.pow(1-t,3);$('card').style.transform=`translateY(${(1-e)*110}px) rotate(${(1-e)*4}deg)`;$('dlg').style.opacity=clamp(t*2.4)})});
$('again').addEventListener('click',()=>{$('dlg').close();fresh(true)});
async function cardBlob(){const c=document.createElement('canvas'),n=document.createElement('canvas');c.width=1080;c.height=1620;const x=c.getContext('2d'),L=by(state.time).card.split('\n'),who=$('name').value.trim();try{await document.fonts.load('400 60px "Yuji Syuku"',L.join('')+who+'さま湯宿くもま')}catch(_){}
  x.fillStyle='#F7F5EF';x.fillRect(0,0,1080,1620);paint(n,1000,1190);x.drawImage(n,40,40);x.fillStyle='#14203A';x.font='400 50px "Yuji Syuku",serif';L.forEach((s,i)=>x.fillText(s,64,1312+i*72));if(who){x.font='400 62px "Yuji Syuku",serif';x.fillText(who+' さま',64,1500,640)}x.textAlign='right';x.font='400 42px "Yuji Syuku",serif';x.fillText('湯宿 くもま',1016,1500);x.font='400 24px "BIZ UDPGothic",sans-serif';x.fillStyle='#5b6880';x.fillText('架空の宿の自主制作です',1016,1570);return new Promise(r=>c.toBlob(r,'image/png'))}
$('save').addEventListener('click',async()=>{const b=$('save');try{const u=URL.createObjectURL(await cardBlob()),a=document.createElement('a');a.href=u;a.download='kumoma-hagaki.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);b.textContent='保存しました'}catch(_){b.textContent='保存できませんでした'}setTimeout(()=>b.textContent='葉書を保存',2200)});
$('back').addEventListener('click',()=>scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'}));

/* 音：拭く音と息の音。はじめは切ってある */
let ac=null,on=false,nb=null;function noise(d,f,v){if(!on||!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const q=nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v0=ac.createGain(),t=ac.currentTime;s.buffer=nb;b.type='bandpass';b.frequency.value=f;b.Q.value=2;v0.gain.setValueAtTime(0,t);v0.gain.linearRampToValueAtTime(v,t+d*.3);v0.gain.linearRampToValueAtTime(0,t+d);s.connect(b).connect(v0).connect(ac.destination);s.start(t);s.stop(t+d)}
let hz=0;function hiss(d){const n=performance.now();if(n-hz>90&&d>2){hz=n;noise(.16,1500+Math.min(900,d*20),.16)}}function breath(){noise(.8,520,.3)}
$('sound').addEventListener('click',()=>{on=!on;if(on){ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}$('sound').textContent=on?'音 あり':'音 なし';$('sound').setAttribute('aria-pressed',on)});

/* 窓の大きさが変わったら、拭いた割合が少なければ曇らせ直し、多ければ写して残す */
let rs=0;addEventListener('resize',()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(()=>{if(!art||(fog.clientWidth===W&&fog.clientHeight===H))return;const keep=document.createElement('canvas');keep.width=fog.width;keep.height=fog.height;keep.getContext('2d').drawImage(fog,0,0);const had=state.wiped>=.02;size();art=fogArt(state.time);g.clearRect(0,0,W,H);if(had)g.drawImage(keep,0,0,W,H);else{fill();letter()}})});
window.__kumoma={state,cardBlob,ready:load.then(async()=>{scene.src=IMG.dusk;try{await document.fonts.load('400 90px "Yuji Syuku"','指で拭いて')}catch(_){}size();fresh(true)})};
})();
