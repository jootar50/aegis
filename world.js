'use strict';
// Each painted road is mapped to a connected graph. Coordinates are in the
// original 1672 × 941 artwork coordinate space, independent of display size.
const W=1672,H=941,worldNodes=[],worldCities=[];
function wn(x,y,city=null){let id=worldNodes.length;worldNodes.push({id,x,y,city,links:[]});if(city!==null)worldCities[city]=id;return id}
function we(a,b){if(!worldNodes[a].links.includes(b)){worldNodes[a].links.push(b);worldNodes[b].links.push(a)}}
function wPath(start,end,blocked=[]){if(start===end)return [];let seen=new Set([start,...blocked]),q=[[start]];while(q.length){let p=q.shift();for(let v of worldNodes[p.at(-1)].links){if(seen.has(v))continue;let next=[...p,v];if(v===end)return next.slice(1);seen.add(v);q.push(next)}}return []}
const smallScreen=()=>matchMedia('(max-width:750px)').matches;
// Shared two-dimensional camera: world coordinates remain unchanged.
function bindMapZoom(view,map,minus,plus,fitButton){
 view.mapCamera?.dispose();view.classList.add('map-camera');map.classList.add('camera-board');
 const events=new AbortController(),signal=events.signal,points=new Map();
 let shift=0,side=0,w=0,h=0,top=0,bottom=0,cw=W,ch=H,fit=0,scale=1,x=0,y=0,gesture=null,moved=false,blockedUntil=0;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const center=()=>({x:(shift+w-side)/2,y:(top+h-bottom)/2});
 const limit=()=>Math.max(fit*6,1.8);
 function bounds(){
  const sw=cw*scale,sh=ch*scale,usable=h-top-bottom;
  const room=w-shift-side;x=sw<=room?shift+(room-sw)/2:clamp(x,w-side-sw,shift);
  y=sh<=usable?top+(usable-sh)/2:clamp(y,h-bottom-sh,top);
 }
 function paint(){if(!fit)return;bounds();map.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  minus.disabled=scale<=fit*1.001;plus.disabled=scale>=limit()-.001;
  fitButton.setAttribute('aria-pressed',String(scale<=fit*1.001));
 }
 function dimensions(){
  const nw=view.clientWidth,nh=view.clientHeight;if(!nw||!nh||!map.isConnected)return;
  const immersive=!!view.closest('.hud-mode,.world-full'),lying=nh<=500&&nw>nh,nt=!immersive||lying||nw>750?0:58,nb=!immersive||lying||nw>750?0:84;shift=lying&&immersive?68:0;side=lying&&immersive?156:0;
  if(nw===w&&nh===h&&nt===top&&nb===bottom&&fit)return;
  const pre=center(),ratio=fit?scale/fit:1,wx=fit?(pre.x-x)/(scale*cw):.5,wy=fit?(pre.y-y)/(scale*ch):.5;
  w=nw;h=nh;top=nt;bottom=nb;
  const available=Math.max(1,h-top-bottom),room=w-shift-side,shape=room/available/(W/H),full=immersive&&!lying&&nw>750&&shape>.74&&shape<1.36;
  // On a computer the board takes the whole window; the art stretches a little instead of leaving bars.
  if(full||map.classList.contains('custom-world')){cw=Math.max(W,H*room/available);ch=cw*available/room;map.style.setProperty('--canvas-w',cw+'px');map.style.setProperty('--canvas-h',ch+'px')}else{cw=W;ch=H;map.style.removeProperty('--canvas-w');map.style.removeProperty('--canvas-h')}
  map.classList.toggle('stretched',full);map.querySelectorAll('svg.direction-routes,svg.world-road').forEach(svg=>full||map.classList.contains('custom-world')?svg.setAttribute('preserveAspectRatio','none'):svg.removeAttribute('preserveAspectRatio'));fit=Math.min((w-shift-side)/cw,available/ch);scale=clamp(fit*ratio,fit,limit());
  const c=center();x=c.x-wx*cw*scale;y=c.y-wy*ch*scale;paint();
 }
 function zoomAt(next,at=center(),anchor=at){
  if(!fit)dimensions();if(!fit)return;
  const wx=(anchor.x-x)/scale,wy=(anchor.y-y)/scale;
  scale=clamp(next,fit,limit());x=at.x-wx*scale;y=at.y-wy*scale;paint();
 }
 function overview(){dimensions();if(!fit)return;scale=fit;const c=center();x=c.x-cw*scale/2;y=c.y-ch*scale/2;paint()}
 function focus(n,zoomIn=false){if(!n)return;dimensions();if(!fit)return;
  if(zoomIn)scale=clamp(w<750?Math.max(scale,.74):Math.max(scale,fit),fit,limit());
  const c=center();x=c.x-n.x/W*cw*scale;y=c.y-n.y/H*ch*scale;paint();
 }
 const local=e=>{const r=view.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
 const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function resetGesture(){const a=[...points.values()];gesture=a.length>1?{mid:middle(a[0],a[1]),dist:Math.max(1,distance(a[0],a[1]))}:a.length?{start:a[0],last:a[0]}:null}
 function capture(){for(const id of points.keys()){try{if(!view.hasPointerCapture(id))view.setPointerCapture(id)}catch{}}view.classList.add('dragging')}
 const on=(name,fn,options={})=>view.addEventListener(name,fn,{...options,signal});
 on('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(!points.size){moved=false;blockedUntil=0}
  points.set(e.pointerId,local(e));resetGesture();
  if(points.size>1){moved=true;capture();e.preventDefault()}
 });
 on('pointermove',e=>{
  if(!points.has(e.pointerId)||!gesture)return;
  const p=local(e);points.set(e.pointerId,p);
  if(points.size>1){const [a,b]=[...points.values()],mid=middle(a,b),dist=Math.max(1,distance(a,b));
   moved=true;capture();zoomAt(scale*dist/gesture.dist,mid,gesture.mid);gesture={mid,dist};e.preventDefault();return}
  if(!moved&&distance(p,gesture.start)<6)return;
  if(!moved){moved=true;capture()}
  x+=p.x-gesture.last.x;y+=p.y-gesture.last.y;gesture.last=p;paint();e.preventDefault();
 });
 function end(e){if(!points.has(e.pointerId))return;points.delete(e.pointerId);if(moved)blockedUntil=performance.now()+350;resetGesture();if(!points.size)view.classList.remove('dragging')}
 on('pointerup',end);on('pointercancel',end);on('lostpointercapture',e=>{if(e.target===view)end(e)});
 on('click',e=>{if(moved||performance.now()<blockedUntil){e.preventDefault();e.stopImmediatePropagation();moved=false}},{capture:true});
 on('wheel',e=>{e.preventDefault();zoomAt(scale*Math.exp(-e.deltaY*.0017),local(e))},{passive:false});
 minus.onclick=()=>zoomAt(scale/1.35);plus.onclick=()=>zoomAt(scale*1.35);fitButton.onclick=overview;
 const ro=new ResizeObserver(()=>{if(!map.isConnected){dispose();return}dimensions()});ro.observe(view);
 function dispose(){events.abort();ro.disconnect();points.clear();view.classList.remove('dragging')}
 const toolbar=view.parentElement.querySelector('.world-tools');let follow=toolbar?.querySelector('[data-follow-camera]');if(toolbar&&!follow){follow=document.createElement('button');follow.type='button';follow.dataset.followCamera='1';toolbar.append(follow)}let following=smallScreen();if(follow){const paintFollow=()=>{follow.textContent='⌖';follow.title=following?'Câmera segue seu personagem':'Câmera livre';follow.setAttribute('aria-label',following?'Parar de seguir o personagem':'Seguir o personagem');follow.setAttribute('aria-pressed',String(following))};paintFollow();follow.onclick=()=>{following=!following;paintFollow();toast(following?'A câmera vai seguir seu personagem.':'Câmera livre.')}}view.mapCamera={focus,overview,dispose,track:n=>{if(following)focus(n,true)}};requestAnimationFrame(dimensions);
}
let wLastPos=new Map(),wLastKey='',wZoom=1;
function wSetup(){wLastPos.clear();wLastKey='';wZoom=1;const el=$('hboard');el.innerHTML='<div id="worldViewport" class="world-viewport"><div id="worldMap" class="world-map"><svg class="world-road" viewBox="0 0 1672 941" aria-hidden="true">'+worldNodes.flatMap(n=>n.links.filter(l=>l>n.id&&!n.secretLinks?.includes(l)).map(l=>'<line x1="'+n.x+'" y1="'+n.y+'" x2="'+worldNodes[l].x+'" y2="'+worldNodes[l].y+'"/>')).join('')+'</svg><div id="worldTiles"></div><div id="worldAgents"></div></div></div><div class="world-tools"><button id="wminus" aria-label="Diminuir zoom">−</button><button id="wplus" aria-label="Aumentar zoom">+</button><button id="wfit" aria-label="Ver mapa inteiro" title="Mapa inteiro">⤢</button><button id="wfocus" aria-label="Ir para meu personagem" title="Meu personagem">◎</button></div><div id="worldClue" class="world-clue" hidden></div>';
 customMapArt($('worldMap'));
 $('worldTiles').innerHTML=worldNodes.map(n=>'<button class="world-tile '+(n.city!==null?'city-tile':n.links.length?'':'off-board')+'" data-node="'+n.id+'" style="left:'+n.x/W*100+'%;top:'+n.y/H*100+'%" title="'+(n.city!==null?MAPS[n.city].name:'Casa de movimento')+'" aria-label="'+(n.city!==null?'Entrada de '+MAPS[n.city].name:'Casa de movimento '+(n.id+1))+'">'+tileFace(n)+'</button>').join('');
 $('worldTiles').onclick=e=>{let b=e.target.closest('[data-node]');if(b){let n=worldNodes[+b.dataset.node];if(hunt?.phase==='briefing'&&!hunt.watch&&n.city!==null)hChooseStart(n.city);else wPlayerStep(n.id)}};
 $('worldAgents').innerHTML=hunt.players.map(p=>'<div class="walker" id="walker'+p.id+'" style="--agent-color:'+agents[p.id].c+';--sprite-id:'+p.id+';'+extraSprite(p.id)+'" hidden><span class="walker-shadow"></span><div class="walker-body"><div class="walk-sprite"></div></div><span class="walker-label">'+agents[p.id].s+'</span></div>').join('');
 bindMapZoom($('worldViewport'),$('worldMap'),$('wminus'),$('wplus'),$('wfit'));$('wfocus').onclick=()=>wFocus(true);
 $('worldMap').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||!hCanMove()||!hunt.steps)return;let n=worldNodes[hMe().node],axis=e.key==='ArrowLeft'?[-1,0]:e.key==='ArrowRight'?[1,0]:e.key==='ArrowUp'?[0,-1]:[0,1];let near=n.links.filter(i=>!isSecretPassage(worldNodes,n.id,i)).map(i=>({i,v:(worldNodes[i].x-n.x)*axis[0]+(worldNodes[i].y-n.y)*axis[1]})).sort((a,b)=>b.v-a.v)[0];if(near?.v>0){e.preventDefault();wPlayerStep(near.i)}});
}
function wFocus(zoomIn=false){if(!hunt||!$('worldMap'))return;$('worldViewport').mapCamera?.focus(worldNodes[hMe().node],zoomIn)}
function wUpdate(){if(!hunt||!$('worldMap'))return;let g=hunt,p=hMe(),valid=hCanMove()&&g.steps>0&&!g.card;markCityClaims($("worldMap"),hPublicClaims());$('worldMap').classList.toggle('my-turn',!g.watch&&g.phase==='explore'&&p.alive&&hCurrent()===p);setNight($('worldViewport'),g.phase==='explore'?g.deadline-hNow():g.phase==='meeting'?0:1,g.phase==='explore'?g.duration:1);let key=[p.node,valid,g.phase,g.watch,g.steps,(g.visited??[]).join(','),g.sabotage?.node].join(':');if(key!==wLastKey){wLastKey=key;$('worldTiles').querySelectorAll('.world-tile').forEach(b=>{let n=worldNodes[+b.dataset.node],enabled=valid&&legalDirections(worldNodes,p.node,g.visited,g.sabotage?[g.sabotage.node]:[]).includes(n.id);b.classList.toggle('reachable',enabled);b.classList.toggle('route-closed',g.sabotage?.node===n.id);b.classList.toggle('current',n.id===p.node&&!g.watch);b.disabled=!enabled});directionGuide($('worldViewport'),p.node,valid?legalDirections(worldNodes,p.node,g.visited,g.sabotage?[g.sabotage.node]:[]):[],valid?g.steps:0,wPlayerStep,g.visited,g.sabotage?[g.sabotage.node]:[])}
 if(!g.watch&&g.phase!=='briefing')boardTracking($('worldViewport'),p.node,hCurrent()===p?(g.visited??[]):[],g.steps,hCurrent()===p&&g.die!==null,p.id);
 const stack=new Map();for(let a of g.players){let el=$('walker'+a.id);if(!el)continue;const visible=a.alive&&g.phase!=='briefing'||a.alive&&!g.watch&&a===p;
 el.hidden=!visible;if(!visible){wLastPos.delete(a.id);continue;}const concealed=a.killer&&(g.watch||a!==p);const node=worldNodes[concealed?(a.coverNode??worldStart):(a.transit?.to??a.node)],prior=wLastPos.get(a.id);let count=stack.get(node.id)||0;stack.set(node.id,count+1);let x=(node.x+(count%3)*31)/W*100,y=(node.y+Math.floor(count/3)*23)/H*100;
 if(!prior){el.style.transition='none';el.style.left=(concealed?node:worldNodes[a.node]).x/W*100+'%';el.style.top=(concealed?node:worldNodes[a.node]).y/H*100+'%';el.offsetWidth;el.style.transition=''}
 if(!prior||prior.x!==x||prior.y!==y){let dx=node.x-(prior?prior.x*W/100:worldNodes[a.node].x);if(Math.abs(dx)>3)el.classList.toggle('left',dx<0);placeWalker(el,x,y,!!prior&&isSecretPassage(worldNodes,prior.nodeId,node.id));wLastPos.set(a.id,{x,y,nodeId:node.id});if(a===p&&!g.watch&&a.transit)$('worldViewport').mapCamera?.track(node)}
 el.classList.toggle('walking',!!a.transit&&!(concealed&&a.coverStill)&&!el.classList.contains('portal-arrival')&&!(a.transit&&!concealed&&isSecretPassage(worldNodes,a.node,a.transit.to)));el.classList.toggle('player',!g.watch&&a===p);
 }
}
function wPlayerStep(to){let g=hunt,p=hMe();if(!hCanMove()||!g.steps||g.card)return;let {path:route,pause}=approachingPath(worldNodes,p.node,to,g.steps,g.visited,g.sabotage?[g.sabotage.node]:[]);if(!route.length)return;p.pauseAtGate=pause;p.route=route;wAdvancePath(p,hNow());hRender()}
function wStep(p,to,now){if(!p.alive||p.transit||!worldNodes[p.node].links.includes(to))return false;p.transit={to,until:now+650};if(p===hMe()&&!hunt.watch)sfx('step');if(p.killer){p.cover??={};const was=p.coverNode??p.node;p.coverNode=decoyNext(worldNodes,was,p.cover,hOpenClaims(),hunt.sabotage?[hunt.sabotage.node]:[],rand);p.coverStill=p.coverNode===was}hunt.visited??=[];hunt.visited.push(p.node);p.city=null;return true}
function wAdvancePath(p,now){if(!p.route?.length)return false;let to=p.route.shift();if(!wStep(p,to,now))return false;hunt.steps=Math.max(0,hunt.steps-1);return true}
function wLand(p,now){let g=hunt,to=p.transit.to;p.node=to;p.transit=null;p.city=worldNodes[to].city;
 if(p.city!==null){p.route=[];g.steps=0;hCollect(p,p.city,true);hNextTurn(now);return}
 if(p.route?.length&&wAdvancePath(p,now))return;
 if(p.pauseAtGate&&g.steps>0){p.pauseAtGate=false;g.turnDeadline=now+35000;hPrivate(p,'Escolha a próxima direção: você ainda tem '+g.steps+' passos.');hRender();return}
 hNextTurn(now);
}
function wBotMove(p,now){let g=hunt;if(p.transit||g.die!==null)return;g.die=p.six?6:1+rand(6);p.six=false;g.steps=g.die;let target=hBotDestination(p),path=wPath(p.node,worldCities[target],g.sabotage?[g.sabotage.node]:[]);let first=path[0]??worldNodes[p.node].links[0];p.route=path.length?path.slice(0,g.steps):movementPath(worldNodes,p.node,first,g.steps);if(g.sabotage){let k=p.route.indexOf(g.sabotage.node);if(k>=0)p.route=p.route.slice(0,k);}if(!wAdvancePath(p,now))hNextTurn(now)}
function wCard(c,city){let g=hunt;if(!g||g.watch||g.phase!=='explore')return;g.card=true;cityVisit($('worldClue'),city,c.map(h=>h.text),{close:wCloseCard,valid:()=>hunt===g&&g.phase==='explore'&&hMe().alive,clock:()=>$('hclock').textContent})}
function wCloseCard(){if(!hunt)return;hunt.card=false;if($('worldClue'))$('worldClue').hidden=true;hRender()}
