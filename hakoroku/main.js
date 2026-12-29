(() => {
'use strict';
const F = [
 {id:'shio',   name:'塩キャラメル', taste:'甘い',     say:'甘さのあとに塩がくる'},
 {id:'ichigo', name:'木苺',         taste:'酸っぱい', say:'赤い殻の中は 酸っぱい木苺'},
 {id:'matcha', name:'抹茶',         taste:'ほろ苦い', say:'粉のまま舌にのる 濃い抹茶'},
 {id:'yuzu',   name:'柚子',         taste:'酸っぱい', say:'ホワイトチョコに柚子の皮'},
 {id:'hoji',   name:'ほうじ茶',     taste:'香ばしい', say:'焙じた茶葉をミルクに移した'},
 {id:'rum',    name:'ラムレーズン', taste:'甘い',     say:'ラムに漬けた干しぶどう', tag:'お酒入り'},
 {id:'pista',  name:'ピスタチオ',   taste:'香ばしい', say:'砕いた実を上に散らした', tag:'ナッツ入り'},
 {id:'cacao72',name:'カカオ72',     taste:'ほろ苦い', say:'砂糖を減らした いちばん苦い粒'}];
const IMG = window.BONBON_IMG, by = id => F.find(f => f.id === id), $ = id => document.getElementById(id);
const POS = [[26.1,19],[73.4,19],[26.1,50.9],[73.4,50.9],[26.1,82.1],[73.4,82.1]];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/* 状態はこの1つだけ。残り・箱の見た目・カードは全部ここから作る */
const state = {slots:[null,null,null,null,null,'ichigo'], closed:0, said:null};
const count = () => state.slots.filter(Boolean).length;

/* ---- 動き：自前の補間（戻しても途中で止めても同じ計算） ---- */
const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v)), mix = (a,b,t) => a+(b-a)*t;
const ease = t => 1-Math.pow(1-t,3), inOut = t => t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function tween(ms, step, end){ if(reduce.matches) ms = 1; const t0 = performance.now();
  const f = () => { const t = clamp((performance.now()-t0)/ms); step(t); if(t<1) requestAnimationFrame(f); else if(end) end(); }; requestAnimationFrame(f); }

/* ---- 部品を作る ---- */
const slotsEl = $('slots'), slotBtns = POS.map(([x,y],i) => { const b = document.createElement('button'); b.type='button'; b.className='slot'; b.style.left=x+'%'; b.style.top=y+'%'; b.addEventListener('click',()=>remove(i)); slotsEl.append(b); return b; });
const pick = {};
F.forEach(f => { const b = document.createElement('button'); b.type='button'; b.dataset.id=f.id; b.innerHTML=`<img src="${IMG[f.id]}" alt="" draggable="false"><span>${f.name}</span>`; b.setAttribute('aria-label',f.name+'を箱に入れる'); b.addEventListener('click',()=>add(f.id,b.firstChild)); $('flavors').append(b); pick[f.id]=b;
  const li = document.createElement('li'); li.innerHTML=`<img src="${IMG[f.id]}" alt="" loading="lazy"><div><h3>${f.name}</h3><p>${f.say}</p><small>${f.taste}${f.tag?'　'+f.tag:''}</small></div>`; $('flavorList').append(li); });

const flying = new Set();
function render(){
  slotBtns.forEach((b,i) => { const id = state.slots[i], show = id && !flying.has(i);
    if(b.dataset.id !== (show?id:'')){ b.dataset.id = show?id:''; b.innerHTML = show?`<img src="${IMG[id]}" alt="" draggable="false">`:''; }
    b.disabled = !id || state.closed>0; b.setAttribute('aria-label', id?by(id).name+'を箱から戻す':'空いている枠'); });
  const n = 6-count();
  $('left').textContent = n ? `あと${n}粒` : '六粒そろいました';
  $('note').textContent = n ? (state.said || '押すと箱に入ります') : '';
  $('flavors').hidden = !n; $('flavors').style.display = n?'':'none'; $('done').hidden = !!n;
}

function fly(img, from, to, ms, end, lift){
  const c = img.cloneNode(); c.className='fly'; c.removeAttribute('width'); c.style.width=from.width+'px'; c.style.height=from.width+'px'; document.body.append(c);
  tween(ms, t => { const e=inOut(t), s=mix(1,to.width/from.width,e)*(1+Math.sin(Math.PI*t)*lift);
    const x=mix(from.left+from.width/2,to.left+to.width/2,e), y=mix(from.top+from.height/2,to.top+to.height/2,e)-Math.sin(Math.PI*t)*46;
    c.style.transform=`translate(${x-from.width/2}px,${y-from.width/2}px) scale(${s})`; }, () => { c.remove(); end&&end(); });
}
function add(id, img){
  const i = state.slots.indexOf(null); if(i<0 || state.closed) return;       /* 7粒目は入らない */
  state.slots[i]=id; state.said=by(id).say; flying.add(i);
  const from=img.getBoundingClientRect(), to=slotBtns[i].getBoundingClientRect();
  render();
  fly(img, from, to, 460, () => { flying.delete(i); render(); thud(1);
    const im=slotBtns[i].firstChild; if(im) tween(180,t=>{im.style.transform=`scale(${1+.07*(1-ease(t))})`}); }, .22);
}
function remove(i){
  const id=state.slots[i]; if(!id || state.closed || flying.has(i)) return;
  const im=slotBtns[i].firstChild, from=im.getBoundingClientRect();
  state.slots[i]=null; state.said=by(id).name+'を戻しました'; render(); thud(.6);
  const p=pick[id].firstChild.getBoundingClientRect(); fly(im, from, p.width?p:from, 380, null, .15);
}

/* ---- スクロールとふた ---- */
const stage=$('stage'), sec=$('start'), box=$('box'), lid=$('lid'), hero=$('hero'), picker=$('picker');
let G={}, p=0, queued=false;
function measure(){
  const w=stage.clientWidth, h=stage.clientHeight, wide=w>=900||(w>h&&w>=560);
  G = {w,h,range:Math.max(1,sec.offsetHeight-h)*.72,
    a: wide?{cx:.7*w,cy:.56*h,bh:.68*h,rot:-8}:{cx:.5*w,cy:.695*h,bh:Math.min(.53*h,1.13*w),rot:-7},
    b: wide?{cx:.71*w,cy:.53*h,bh:.76*h,rot:0}:{cx:.5*w,cy:56+.245*h,bh:.47*h,rot:0}};
  const bw=G.b.bh*800/1132; box.style.width=bw+'px'; box.style.height=G.b.bh+'px'; box.style.setProperty('--bw',bw+'px');
  draw();
}
function draw(){
  queued=false;
  p = clamp((scrollY-sec.offsetTop)/G.range);
  const move=inOut(clamp((p-.12)/.88)), s=mix(G.a.bh,G.b.bh,move)/G.b.bh, bw=box.offsetWidth;
  box.style.transform=`translate(${mix(G.a.cx,G.b.cx,move)-bw/2}px,${mix(G.a.cy,G.b.cy,move)-G.b.bh/2}px) rotate(${mix(G.a.rot,G.b.rot,move)}deg) scale(${s})`;
  const open = mix(.315,2.0,Math.pow(p,1.35))*(1-state.closed);
  lid.style.transform=`translateY(${-open*G.b.bh}px)`; lid.style.visibility = open>1.75?'hidden':'visible';
  $('foil').style.setProperty('--shine', (92-p*70-state.closed*60)+'%');
  const hk=clamp(p/.3); hero.style.opacity=1-hk; hero.style.transform=`translateY(${-hk*28}px)`; hero.style.visibility=hk>=1?'hidden':'visible';
  const pk=clamp((p-.78)/.2)*(1-clamp(state.closed*3)); picker.style.opacity=pk; picker.style.visibility=pk>.02?'visible':'hidden'; picker.inert=pk<.6; slotsEl.inert=pk<.6;
}
const req=()=>{ if(!queued){queued=true; requestAnimationFrame(draw);} };
addEventListener('scroll',req,{passive:true}); addEventListener('resize',measure);
const openY=()=>sec.offsetTop+G.range*1.06;
function scrollToY(y,ms,end){ const s=scrollY; tween(ms,t=>scrollTo(0,mix(s,y,inOut(t))),end); }
$('openBtn').addEventListener('click',()=>scrollToY(openY(),1300));
$('backTop').addEventListener('click',()=>scrollToY(openY(),900));

/* ---- 閉じる → カード ---- */
const dlg=$('cardDlg'), nameIn=$('toName');
function mixText(){ const m={}; state.slots.forEach(id=>{const t=by(id).taste; m[t]=(m[t]||0)+1;});
  const a=Object.entries(m).sort((x,y)=>y[1]-x[1]).map(([t,n])=>`${t} ${n}粒`); const rum=state.slots.filter(i=>i==='rum').length;
  return [a, rum?`お酒入り ${rum}粒`:'お酒は入っていません']; }
function openCard(){ $('cardGrid').innerHTML=state.slots.map(id=>`<div><img src="${IMG[id]}" alt="">${by(id).name}</div>`).join(''); const [a,b]=mixText(); $('cardMix').innerHTML=a.map(t=>`<span>${t}</span>`).join('')+`<br>${b}`;
  dlg.showModal(); $('card').focus({preventScroll:true}); dlg.scrollTop=0; tween(520,t=>{const e=ease(t); $('card').style.transform=`translateY(${(1-e)*90}px) rotate(${(1-e)*-3}deg)`; dlg.style.opacity=clamp(t*2.4);}); }
let busy=false;
$('closeBtn').addEventListener('click',()=>{ if(busy||count()<6) return; busy=true; state.closed=.001; render();
  tween(900,t=>{state.closed=Math.max(.001,inOut(t)); draw();},()=>{ thud(1.6); tween(260,()=>{},()=>{openCard(); busy=false;}); }); });
function reopen(){ if(busy||!state.closed) return; busy=true; tween(700,t=>{state.closed=1-inOut(t); draw();},()=>{state.closed=0; state.said='替えたい粒を押すと戻せます'; busy=false; render();}); }
$('againBtn').addEventListener('click',()=>dlg.close()); dlg.addEventListener('close',reopen);

/* ---- カードを画像で保存（端末の中だけで描く） ---- */
async function cardBlob(){
  const W=1080,H=1350,c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
  try{ await Promise.all([document.fonts.load('800 80px "Kaisei Tokumin"','箱六'+nameIn.value+'へ'),document.fonts.load('700 34px "Zen Kaku Gothic New"',F.map(f=>f.name).join(''))]); }catch(e){}
  g.fillStyle='#FBF1EC'; g.fillRect(0,0,W,H); g.fillStyle='#4A0E1B'; g.fillRect(0,0,28,H);
  g.fillStyle='#A65E3C'; g.font='800 56px "Kaisei Tokumin",serif'; g.fillText('箱六',96,140);
  g.fillStyle='#4A0E1B'; g.font='800 80px "Kaisei Tokumin",serif'; const n=nameIn.value.trim(); g.fillText(n?n+' へ':'六粒を選びました',96,280,888);
  g.fillRect(96,316,888,3); g.textAlign='center'; g.font='700 34px "Zen Kaku Gothic New",sans-serif';
  for(let i=0;i<6;i++){ const im=new Image(); im.src=IMG[state.slots[i]]; await im.decode(); const x=96+148+(i%3)*296,y=490+Math.floor(i/3)*350; g.save(); g.shadowColor='rgba(74,14,27,.4)'; g.shadowBlur=22; g.shadowOffsetX=12; g.shadowOffsetY=16; g.drawImage(im,x-120,y-120,240,240); g.restore(); g.fillStyle='#2C0810'; g.fillText(by(state.slots[i]).name,x,y+172); }
  g.textAlign='left'; g.font='700 36px "Zen Kaku Gothic New",sans-serif'; [mixText()[0].join('・'),mixText()[1]].forEach((t,i)=>g.fillText(t,96,1130+i*58,888));
  g.font='500 26px "Zen Kaku Gothic New",sans-serif'; g.fillStyle='#8A5A5A'; g.fillText('架空のブランドの自主制作です',96,1290);
  return new Promise(r=>c.toBlob(r,'image/png'));
}
$('saveBtn').addEventListener('click',async()=>{ const b=$('saveBtn'); try{ const u=URL.createObjectURL(await cardBlob()), a=document.createElement('a'); a.href=u; a.download='hakoroku-card.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(u),4000); b.textContent='保存しました'; }catch(e){ b.textContent='保存できませんでした'; } setTimeout(()=>b.textContent='カードを保存',2200); });

/* ---- 音：押したときの「コト」。はじめは切ってある ---- */
let ac=null, on=false;
function thud(k){ if(!on||!ac) return; const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(); o.frequency.setValueAtTime(190*Math.sqrt(k),t); o.frequency.exponentialRampToValueAtTime(70,t+.09); g.gain.setValueAtTime(.35,t); g.gain.exponentialRampToValueAtTime(.001,t+.16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.18); }
$('sound').addEventListener('click',()=>{ on=!on; if(on){ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); ac.resume(); } $('sound').textContent=on?'音 あり':'音 なし'; $('sound').setAttribute('aria-pressed',on); thud(1); });

render(); measure(); if(document.fonts) document.fonts.ready.then(measure);
window.__hakoroku={state,openY,get range(){return G.range},cardBlob};
})();
