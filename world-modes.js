'use strict';
// Shared full-world presentation for classic deduction and sabotage modes.
const fullBoards={};
function afterWorldModal(fn){const d=$('modal');const done=()=>{if(d.open)return;d.removeEventListener('close',done);fn()};d.addEventListener('close',done)}
function fullWorldSetup(mode){
 const classicMode=mode==='classic',root=$(mode),board=$(classicMode?'cboard':'board');
 let h=fullBoards[mode];
 if(!h){
  root.classList.add('world-full','hud-mode');const top=hudEl('div','hud-top'),nav=hudEl('div','hud-nav');
  const menu=hudEl('button','hud-icon','Menu');menu.onclick=()=>$('restart').click();const rules=hudEl('button','hud-icon','Regras');rules.onclick=()=>$('help').click();
  const full=hudEl('button','hud-icon hud-full','⛶');full.setAttribute('aria-label','Tela cheia');full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('O mapa já ocupa a tela.')}};nav.append(menu,rules,full);
  const meta=hudEl('div','hud-meta');meta.append(hudEl('small','','Rodada'),$(classicMode?'cround':'round'),hudEl('small','',classicMode?'Vez de':'Ameaça'),$(classicMode?'cturn':'threat'));const clock=hudEl('b','','');clock.id=mode+'Clock';meta.append(hudEl('small','','Tempo'),clock);
  const toggle=hudEl('button','hud-icon hud-drawer-toggle','☰ Investigação');toggle.setAttribute('aria-expanded','false');
  top.append(nav,meta,toggle);hudTop(root,top);
  const drawer=hudEl('aside','hud-drawer');drawer.hidden=true;const head=hudEl('div','hud-drawer-head','<h2>Investigação</h2>'),close=hudEl('button','hud-icon','×');head.append(close);drawer.append(head);
  const tabs=hudEl('div','hud-tabs'),scroll=hudEl('div','hud-drawer-scroll'),evidence=root.querySelector('.evidence'),party=root.querySelector('.party'),actions=$(classicMode?'cactions':'actions');let panes={};
  for(const [key,label] of [['log','Notícias'],['cards','Cartas'],['notes','Caderno'],['team','Agentes']]){
   let b=hudEl('button','',label),pane=hudEl('section','hud-pane');tabs.append(b);scroll.append(pane);panes[key]=pane;
   b.onclick=()=>{for(const x of tabs.children)x.setAttribute('aria-selected',String(x===b));for(const [k,p] of Object.entries(panes))p.hidden=k!==key;if(key!=='team'){pane.append(evidence);evidence.querySelector('[data-'+(classicMode?'ctab':'tab')+'="'+key+'"]')?.click()}};
  }
  drawer.append(tabs,scroll);root.append(drawer);panes.team.append(party,actions);
  evidence.classList.add('world-drawer-panel');party.classList.add('world-drawer-panel');evidence.querySelector('.tabs').hidden=true;
  tabs.children[0].click();toggle.onclick=()=>{drawer.hidden=!drawer.hidden;toggle.setAttribute('aria-expanded',String(!drawer.hidden))};close.onclick=()=>{drawer.hidden=true;toggle.setAttribute('aria-expanded','false')};
  const control=hudEl('div','hud-control'),loc=hudEl('div','hud-location');loc.append($(classicMode?'csteps':'boardhint'));let row=hudEl('div','hud-control-line'),roll=$(classicMode?'croll':'roll'),die=$(classicMode?'cdie':'die');roll.textContent='';roll.classList.add('hud-roll');roll.append(die,hudEl('span','','Rolar dado'));row.append(roll,$(classicMode?'cend':'end'));let steps=hudEl('div','hud-steps');steps.append($(classicMode?'cstatus':'turntitle'),$(classicMode?'chint':'turnhint'));control.append(loc,row,steps);hudDock(root,control,null,null);
  const quick=hudEl('div','hud-actions'),act=hudEl('button','hud-icon','Ações');act.onclick=()=>{drawer.hidden=false;toggle.setAttribute('aria-expanded','true');tabs.children[3].click()};quick.append(act);hudDock(root,null,quick,null);
  if(classicMode){panes.team.append($('cpass'));const ev=hudEl('div','hud-event');ev.append($('cevent'));hudDock(root,null,null,ev)}
  h=fullBoards[mode]={root,board,drawer,toggle,positions:new Map(),zoom:1,classicMode};
 }
 h.drawer.hidden=true;h.positions.clear();h.zoom=1;if(classicMode){const ctrl=$('cwatch-controls');if(!h.root.querySelector('.world-watch')){const wrap=hudEl('div','world-watch');wrap.append(ctrl);h.root.append(wrap)}}
 board.classList.add('world-full-board');board.style.backgroundImage='none';board.innerHTML='<div class="world-viewport"><div class="world-map"><svg class="world-road" viewBox="0 0 1672 941" aria-hidden="true">'+worldNodes.flatMap(n=>n.links.filter(l=>l>n.id&&!n.secretLinks?.includes(l)).map(l=>'<line x1="'+n.x+'" y1="'+n.y+'" x2="'+worldNodes[l].x+'" y2="'+worldNodes[l].y+'"/>')).join('')+'</svg><div class="full-tiles"></div><div class="full-agents"></div></div></div><div class="world-tools"><button data-zoom="-1" aria-label="Diminuir zoom">−</button><button data-zoom="1" aria-label="Aumentar zoom">+</button><button data-fit aria-label="Ver mapa inteiro" title="Mapa inteiro">⤢</button><button data-focus aria-label="Ir para meu personagem" title="Meu personagem">◎</button><button data-actions hidden>Ações</button></div>';
 h.view=board.querySelector('.world-viewport');h.map=board.querySelector('.world-map');customMapArt(h.map);h.tiles=board.querySelector('.full-tiles');h.people=board.querySelector('.full-agents');
 h.tiles.innerHTML=worldNodes.map(n=>'<button class="world-tile '+(n.city!==null?'city-tile':n.links.length?'':'off-board')+'" data-node="'+n.id+'" style="left:'+n.x/W*100+'%;top:'+n.y/H*100+'%" aria-label="'+(n.city!==null?'Entrada de '+MAPS[n.city].name:'Casa '+(n.id+1))+'" title="'+(n.city!==null?MAPS[n.city].name:'Casa de movimento')+'">'+tileFace(n)+'</button>').join('');
 h.tiles.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)h.onMove(+b.dataset.node)};
 board.querySelector('[data-focus]').onclick=()=>fullFocus(h,true);board.querySelector('[data-actions]').onclick=()=>{h.drawer.hidden=false;h.root.querySelector('.hud-tabs').children[3].click()};
 bindMapZoom(h.view,h.map,board.querySelector('[data-zoom="-1"]'),board.querySelector('[data-zoom="1"]'),board.querySelector('[data-fit]'));
 hudDockTools(root,board);requestAnimationFrame(()=>fullFocus(h,smallScreen()));
}
function fullFocus(h,zoomIn=false){h.view.mapCamera?.focus(worldNodes[h.focus],zoomIn)}
function fullWorldRender(mode,pawns,steps,active,onMove){
 const h=fullBoards[mode];if(!h)return;h.onMove=onMove;h.focus=pawns.find(p=>p.id===active)?.node;
 h.tiles.querySelectorAll('button').forEach(b=>{const n=+b.dataset.node;b.disabled=!steps.includes(n);b.classList.toggle('reachable',!b.disabled);b.classList.toggle('current',n===h.focus)});
 const count=mode==='classic'?classic.remaining:game.move;const visited=mode==='classic'?classic.visited:game.visited??[];const blocked=mode==='classic'?worldNodes.filter(n=>cBlocked(n.id,active)).map(n=>n.id):worldCities.filter(n=>game.blocked[worldNodes[n].city]);directionGuide(h.view,h.focus,steps,count,onMove,visited,blocked,mode==='game'&&game.portal);
 boardTracking(h.view,h.focus,visited,count,mode==='classic'?classic.rolled:game.rolled,active);
 const stack=new Map();
 for(const p of pawns){let el=h.people.querySelector('[data-agent="'+p.id+'"]');if(!el){el=hudEl('div','walker','<span class="walker-shadow"></span><div class="walker-body"><div class="walk-sprite"></div></div><span class="walker-label">'+agents[p.id].s+'</span>');el.dataset.agent=p.id;el.style.cssText='--agent-color:'+agents[p.id].c+';--sprite-id:'+p.id+';'+extraSprite(p.id);h.people.append(el)}
  let n=worldNodes[p.node],k=stack.get(p.node)||0;stack.set(p.node,k+1);let x=(n.x+k*14)/W*100,y=(n.y+Math.floor(k/3)*12)/H*100,prev=h.positions.get(p.id);el.classList.toggle('player',p.id===active);const teleport=!!prev&&isSecretPassage(worldNodes,prev.nodeId,n.id);el.classList.toggle('walking',!!prev&&!teleport&&(prev.x!==x||prev.y!==y));if(prev&&prev.x!==x)el.classList.toggle('left',x<prev.x);placeWalker(el,x,y,teleport);h.positions.set(p.id,{x,y,nodeId:n.id});if(p.id===active&&prev&&(prev.x!==x||prev.y!==y))h.view.mapCamera?.track(n);clearTimeout(el.walkTimer);el.walkTimer=setTimeout(()=>el.classList.remove('walking'),650);
 }
 for(const el of h.people.children)el.hidden=!pawns.some(p=>p.id===+el.dataset.agent);
}
async function cAutoMove(first){
 let g=classic;if(!cCanHuman()||!g.remaining)return;let {path:route,pause}=approachingPath(worldNodes,cPawn(cPlayer().id).pos,first,g.remaining,g.visited,worldNodes.filter(n=>cBlocked(n.id,cPlayer().id)).map(n=>n.id));if(!route.length)return;g.busy=true;
 for(const n of route){if(classic!==g||!cMove(n))break;cRender();await cWait(650);if(classic!==g)return}
 if(pause&&g.remaining>0&&!g.entered&&cSteps(cPawn(cPlayer().id).pos,cPlayer().id,g.visited).length){g.busy=false;cRender();toast('Escolha a próxima direção com os passos restantes.');return}g.remaining=0;g.busy=false;cRender();if(!g.entered)cAdvance();else {let city=cRoom(cPawn(cPlayer().id).pos);modeCityVisit('classic',city,[],{actionLabel:'Levantar suspeita',action:()=>{if(classic===g&&cCanHuman())cOpenGuess(false)},valid:()=>classic===g&&cCanHuman()&&g.entered&&!$('classic').hidden,clock:()=>$('classicClock').textContent})}
}
async function iAutoMove(first){
 let g=game,p=me();if(!g||g.busy||!g.move||g.finished)return;let {path:route,pause}=g.portal?{path:[first],pause:false}:approachingPath(worldNodes,p.node,first,g.move,g.visited??[],worldCities.filter(n=>g.blocked[worldNodes[n].city]));
 if(!route.length)return;g.busy=true;g.portal=false;for(const n of route){if(game!==g)return;let c=worldNodes[n].city;if(c!==null&&g.blocked[c])break;g.visited??=[];g.visited.push(p.node);p.node=n;if(c!==null)p.room=c;g.move--;render();await cWait(650)}
 if(game!==g)return;if(pause&&g.move>0){g.busy=false;render();toast('Escolha a próxima direção com os passos restantes.');return}g.move=0;g.busy=false;render();
 if(worldNodes[p.node].city!==null){log('Você entrou em '+rooms[p.room][0]+'.');let reports=[],canInspect=!g.investigated.includes(p.room)&&!g.acted&&!p.inf;if(canInspect){g.investigated.push(p.room);let c=clue(p);log('Você investigou '+rooms[p.room][0]+'.');if(c.length)reports=['Uma evidência exclui: '+c[0].n+'.'];consume()}if(!g.finished)modeCityVisit('game',p.room,reports,{emptyText:canInspect?'Você já conhece todas as cartas inocentes.':p.inf?'Use suas ações ao voltar ao tabuleiro.':'Este local já foi investigado. Nenhuma pista nova.',close:()=>{if(game===g&&!g.finished&&canInspect)$('end').click()},valid:()=>game===g&&!g.finished&&!$('game').hidden&&!g.busy,clock:()=>$('gameClock').textContent});else render()}else $('end').click();
}
async function iBotWalk(g,p){
 if(p.out||p.skip||g.finished)return;const options=worldNodes[p.node].links;if(!options.length)return;let first=pick(options);let route=movementPath(worldNodes,p.node,first,1+rand(6));
 for(const n of route){if(game!==g||g.finished)return;let c=worldNodes[n].city;if(c!==null&&g.blocked[c])break;p.node=n;if(c!==null)p.room=c;render();await cWait(180)}
}
