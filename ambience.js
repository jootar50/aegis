'use strict';
// Living map (smoke, embers, water, drifting clouds, nightfall) and the council table.
// Purely visual: nothing here reads roles, clues or hidden positions.
// Effects sit on each city piece: kind, offset from its centre, size.
const CITY_FX=[[['ember',-60,40,60]],[['water',0,58,190]],[['smoke',-62,-78,58],['smoke',2,-92,62],['smoke',70,-60,54],['water',30,40,110]],[['arcane',0,-20,150]],[['arcane',0,-70,120]],[['ember',0,-10,190],['ember',-60,20,110],['smoke',20,-90,60]],[['ember',0,0,90]],[['firefly',0,30,170]],[['firefly',0,10,190]],[['petal',0,-10,230]],[['smoke',-50,-20,44],['water',60,40,130]],[['water',0,16,140]],[['arcane',0,-50,130]]];
function mapAmbience(map){
 map.querySelector('.ambience')?.remove();
 const spots=boardLayout(config.cities.length).spots,items=config.cities.flatMap((id,i)=>{const p=spots[i],k=p.w/278;return CITY_FX[id].filter(e=>e[0]!=='smoke'&&(config.cities.length===13||!['water','arcane'].includes(e[0]))).map(([kind,x,y,z])=>[kind,p.x+x*k,p.y+y*k,z*k])});
 const el=document.createElement('div');el.className='ambience';el.setAttribute('aria-hidden','true');
 const at=(x,y,s)=>'left:'+x/W*100+'%;top:'+y/H*100+'%;--s:'+s+'px;';
 el.innerHTML='<div class="map-clouds"></div><div class="map-night"></div>'+items.map(([k,x,y,s],i)=>'<div class="fx fx-'+k+'" style="'+at(x,y,s)+'--d:-'+(i*1.7%6).toFixed(1)+'s">'+'<i></i>'.repeat(k==='smoke'?3:k==='water'?2:k==='firefly'||k==='petal'?5:1)+'</div>').join('')+
  worldNodes.filter(n=>n.city!==null).map(n=>'<div class="fx city-light" style="'+at(spots[n.city].x,spots[n.city].y+spots[n.city].w*.2,spots[n.city].w*.8)+'"></div>').join('');
 map.append(el);
}
// 0 = day, 1 = night. The sky starts to close in after the first third of the round.
function setNight(view,left,total){
 if(!view)return;const gone=Math.max(0,Math.min(1,1-left/Math.max(1,total))),t=Math.max(0,(gone-.33)/.67),v=(t*t*(3-2*t)).toFixed(2);
 if(view.dataset.night!==v){view.dataset.night=v;view.style.setProperty('--night',v)}
}
// Everyone sits around the table: tap a seat, then confirm the vote.
function councilTable(el,o){
 const key=[o.key,o.me,o.canVote,o.seats.map(s=>s.id+(s.dead?'x':'')).join()].join('|');
 if(el.dataset.scene!==key){
  el.dataset.scene=key;el.className='council';
  const order=[...o.seats].sort((a,b)=>(b.id===o.me)-(a.id===o.me)),n=order.length;
  el.innerHTML='<div class="council-room"><div class="council-table"><small></small><p>A reunião começou…</p></div>'+order.map((s,i)=>{const a=Math.PI/2+i*2*Math.PI/n,me=s.id===o.me,can=o.canVote&&!me&&!s.dead;return '<button type="button" class="seat'+(me?' seat-me':'')+(s.dead?' seat-dead':'')+'" data-seat="'+s.id+'" '+(can?'':'disabled')+' style="left:'+(50+42*Math.cos(a)).toFixed(1)+'%;top:'+(47+37*Math.sin(a)).toFixed(1)+'%" aria-label="'+(can?'Suspeitar de ':'')+agents[s.id].n+'">'+portrait(s.id)+'<b>'+agents[s.id].s+(me?' · você':'')+'</b>'+(s.dead?'<em>'+dEscape(MAPS[s.city]?.name??'eliminado')+'</em>':'')+'</button>'}).join('')+'</div>'+(o.canVote?'<button type="button" class="primary council-vote" disabled>Toque em quem você suspeita</button>':'');
  let picked=null;const go=el.querySelector('.council-vote');
  el.querySelectorAll('.seat:not(:disabled)').forEach(b=>b.onclick=()=>{picked=+b.dataset.seat;el.querySelectorAll('.seat').forEach(x=>x.classList.toggle('seat-picked',x===b));go.disabled=false;go.textContent='Votar em '+agents[picked].s;sfx('vote')});
  if(go)go.onclick=()=>{if(picked===null)return;go.disabled=true;o.vote(picked)};
  delete el.dataset.said;
 }
 const last=o.talk.at(-1);if(last&&el.dataset.said!==String(o.talk.length)){
  el.dataset.said=String(o.talk.length);const t=el.querySelector('.council-table');t.querySelector('small').textContent=agents[last.id].s;t.querySelector('p').textContent=last.t;t.classList.remove('speak');void t.offsetWidth;t.classList.add('speak');
  el.querySelectorAll('.seat').forEach(x=>x.classList.toggle('seat-speaking',+x.dataset.seat===last.id));
 }
}
