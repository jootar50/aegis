// Walk along linked houses in the chosen direction. Stop at a city or exhausted die.
function movementPath(nodes,from,first,steps){
 if(!nodes[from]?.links.includes(first)||!Number.isInteger(steps)||steps<1||steps>6)return [];
 const path=[],seen=new Set([from]);let prev=from,next=first;
 while(next!==undefined&&path.length<steps){
  path.push(next);seen.add(next);const n=nodes[next];if(n.city!==null)break;
  const p=nodes[prev],dx=n.x-p.x,dy=n.y-p.y,len=Math.hypot(dx,dy)||1;
  const opts=n.links.filter(i=>!seen.has(i)).map(i=>{const v=nodes[i],x=v.x-n.x,y=v.y-n.y;return {i,score:(dx*x+dy*y)/(len*(Math.hypot(x,y)||1))}}).sort((a,b)=>b.score-a.score||a.i-b.i);
  prev=next;next=opts[0]?.i;
 }
 return path;
}

// The player selects every fork. Never choose a turn on their behalf.
function legalDirections(nodes,from,visited=[],blocked=[]){
 const seen=new Set(visited),closed=new Set(blocked);
 return (nodes[from]?.links??[]).filter(i=>!seen.has(i)&&!closed.has(i));
}
function approachingPath(nodes,from,first,steps,visited=[],blocked=[]){
 if(!Number.isInteger(steps)||steps<1||steps>6||!legalDirections(nodes,from,visited,blocked).includes(first))return {path:[],pause:false};
 const seen=new Set([...visited,from]),path=[];let next=first;
 while(next!==undefined&&path.length<steps){
  path.push(next);seen.add(next);const n=nodes[next];
  if(n.city!==null||path.length===steps)return {path,pause:false};
  const opts=legalDirections(nodes,next,seen,blocked);
  if(opts.length!==1)return {path,pause:opts.length>1};
  next=opts[0];
 }
 return {path,pause:false};
}

// Visible directions and route preview are computed from the same rules as the server.
function directionGuide(view,from,choices,steps,callback,visited=[],blocked=[],portal=false){
 if(!view||!worldNodes[from])return;
 const board=view.closest('.world-full-board,.hunt-board')||view.parentElement;
 const host=board.closest('.hud-mode')?.querySelector('.hud-dock-guide')||board;let panel=host.querySelector('.direction-guide');
 if(!panel){panel=document.createElement('div');panel.className='direction-guide';panel.hidden=true;host.append(panel)}
 let svg=view.querySelector('.direction-routes');
 if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','direction-routes');svg.setAttribute('viewBox','0 0 1672 941');if(view.querySelector('.world-map').matches('.custom-world,.stretched'))svg.setAttribute('preserveAspectRatio','none');view.querySelector('.world-map').append(svg)}
 const key=JSON.stringify([from,choices,steps,Array.from(visited),blocked,portal]);
 if(panel.dataset.key===key)return;panel.dataset.key=key;panel.hidden=!steps||!choices.length;svg.innerHTML='';view.querySelectorAll('.route-preview,.route-end').forEach(t=>{t.classList.remove('route-preview','route-end');delete t.dataset.previewStep});
 if(panel.hidden)return;
 const n=worldNodes[from];panel.classList.toggle('guide-top',n.y>H*.6);
 panel.innerHTML='<b>'+steps+' '+(steps===1?'passo restante':'passos restantes')+' · para onde?</b><div class="direction-buttons"></div>';
 const headings=routeHeadings(from,choices);const row=panel.lastElementChild;for(const id of choices){
  const d=worldNodes[id],dx=d.x-n.x,dy=d.y-n.y;
  const arrow='→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8],dir=arrow+(n.city!==null&&choices.filter(i=>worldNodes[i].city===null).length===1?' Sair para a estrada':' Rumo a '+(headings.get(id)??'estrada'));
  const path=portal?[id]:approachingPath(worldNodes,from,id,steps,visited,blocked).path;
  let button=document.createElement('button');button.type='button';button.className=d.city!==null?'direction-city':'';const secret=!portal&&isSecretPassage(worldNodes,from,id);button.classList.toggle('direction-secret',secret);button.textContent=secret?'Teleportar · Portal '+n.secretLabel+': '+MAPS[d.city].name+' (1 passo)':(d.city!==null?'Entrar: '+MAPS[d.city].name:dir)+(d.city!==null?'':' · '+path.length+(path.length===1?' passo':' passos'));
  button.title=path.length+(path.length===1?' passo':' passos');button.onclick=()=>callback(id);row.append(button);
  if(path.length&&!portal&&!secret){path.forEach((node,i)=>{const tile=view.querySelector('[data-node="'+node+'"],[data-onode="'+node+'"]');if(tile){tile.classList.add('route-preview');tile.classList.toggle('route-end',i===path.length-1);tile.dataset.previewStep=String(i+1)}});const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',[from,...path].map(i=>worldNodes[i].x+','+worldNodes[i].y).join(' '));line.setAttribute('class',d.city!==null?'route-city':'route-option');svg.append(line);button.onpointerenter=()=>line.classList.add('route-selected');button.onpointerleave=()=>line.classList.remove('route-selected');button.onfocus=()=>line.classList.add('route-selected');button.onblur=()=>line.classList.remove('route-selected')}
 }
}
// Name every road by a different nearby city, so two options never read the same.
function routeHeadings(from,choices){
 const lists=choices.map(id=>{const seen=new Set([from,id]),q=[id],out=[];while(q.length){const n=worldNodes[q.shift()];if(n.city!==null){out.push(MAPS[n.city].name);continue}for(const l of n.links)if(!seen.has(l)&&!n.secretLinks?.includes(l)){seen.add(l);q.push(l)}}return {id,out}});
 const used=new Set(),result=new Map();
 for(const {id,out} of lists.sort((a,b)=>a.out.length-b.out.length)){const name=out.find(x=>!used.has(x))??out[0];if(name){used.add(name);result.set(id,name)}}
 return result;
}
function safeSabotageNodes(nodes,occupied=[]){
 const busy=new Set(occupied);
 return nodes.filter(n=>n.city===null&&!busy.has(n.id)&&n.links.length===2&&n.links.every(i=>nodes[i].city===null)).filter(n=>{
  let root=nodes.find(x=>x.id!==n.id&&x.links.length).id,seen=new Set([root]),q=[root];while(q.length)for(const i of nodes[q.shift()].links)if(i!==n.id&&!seen.has(i)){seen.add(i);q.push(i)}return seen.size===nodes.filter(x=>x.links.length).length-1
 }).map(n=>n.id);
}

// Pair distant city gates deterministically, using at most one passage per gate.
function addSecretPassages(nodes){
 const cities=nodes.filter(n=>n.city!==null);
 if(cities.some(n=>n.secretLinks?.length))return nodes;
 const pairs=[];
 for(let a=0;a<cities.length;a++)for(let b=a+1;b<cities.length;b++){
  const u=cities[a],v=cities[b];if(!u.links.includes(v.id))pairs.push({u,v,d:Math.hypot(u.x-v.x,u.y-v.y)});
 }
 pairs.sort((a,b)=>b.d-a.d||a.u.id-b.u.id||a.v.id-b.v.id);
 const limit=cities.length<=5?1:cities.length<=9?2:3,used=new Set();
 for(const {u,v} of pairs){if(used.size>=2*limit)break;if(used.has(u.id)||used.has(v.id))continue;
  const label=String.fromCharCode(65+used.size/2);used.add(u.id);used.add(v.id);
  u.links.push(v.id);v.links.push(u.id);u.secretLinks=[v.id];v.secretLinks=[u.id];u.secretLabel=v.secretLabel=label;
 }
 return nodes;
}
function isSecretPassage(nodes,a,b){return nodes[a]?.secretLinks?.includes(b)??false}

function tileFace(n){return '<span class="tile-number">'+(n.id+1)+'</span>'+(n.secretLabel?'<span class="gate-tag" title="Portal de teletransporte '+n.secretLabel+'">'+n.secretLabel+'</span>':'')}
// A secret passage relocates the visible sprite instantly, without interpolating
// across the world. The node pair is public; never inspect the hidden role or route.
function placeWalker(el,x,y,teleport=false){
 if(teleport){
  el.style.transition='none';
  el.classList.remove('walking');
 }
 el.style.left=x+'%';el.style.top=y+'%';
 if(teleport){
  // Commit the destination while transitions are disabled, then allow ordinary
  // walking again. The small arrival effect never draws a connecting path.
  void el.offsetWidth;
  el.style.transition='';
  el.classList.remove('portal-arrival');void el.offsetWidth;
  el.classList.add('portal-arrival');
  clearTimeout(el.portalTimer);
  el.portalTimer=setTimeout(()=>el.classList.remove('portal-arrival'),420);
 }
}
// The grid is visual only. Only numbered nodes belong to the movement graph.
function boardTracking(view,current,visited=[],remaining=0,active=false,trailKey=''){
 if(!view||!worldNodes[current])return;
 const map=view.querySelector('.world-map'),board=view.closest('.world-full-board,.hunt-board')||view.parentElement;
 if(!map||!board)return;
 const status=board.closest('.hud-mode')?.querySelector('.hud-status')||board;let bar=status.querySelector('.board-tracking');
 if(!bar){bar=document.createElement('div');bar.className='board-tracking';status.prepend(bar)}
 let t=map._track;
 if(!t||t.key!==trailKey)t=map._track={key:trailKey,path:[current],active:false};
 const path=[...new Set([...visited,current])];
 if(active&&!t.active)t.path=path;
 else if(active&&path.length>1)t.path=path;
 else if(t.path.at(-1)!==current)t.path=[...t.path,current].slice(-7);
 t.active=active;
 const origin=t.path[0],place=worldNodes[current].city===null?'Na estrada':MAPS[worldNodes[current].city].name;
 const leg=worldNodes[current].secretLabel?' · Portal '+worldNodes[current].secretLabel:'';
 const text=place+(active?' · '+remaining+(remaining===1?' passo':' passos'):'')+leg;
 if(bar.textContent!==text)bar.textContent=text;
 for(const tile of map.querySelectorAll('.world-tile')){
  const id=+(tile.dataset.node??tile.dataset.onode);
  tile.classList.toggle('trace-origin',id===origin);
  tile.classList.toggle('trace-walked',t.path.includes(id)&&id!==current);
  tile.classList.toggle('trace-current',id===current);
 }
}
// The killer's public token is a disguise. It walks toward already searched
// cities, step by step, so neither jitter nor unmarked cities expose the role.
function decoyNext(nodes,pos,state,claimedCities,blocked,rnd){
 if(state.stay)return pos;
 const cities=nodes.filter(n=>n.city!==null&&n.id!==pos&&claimedCities.includes(n.city)).map(n=>n.id),shut=new Set(blocked);
 const toward=goal=>{const seen=new Set([pos,...shut]),q=[[pos,null]];while(q.length){const [id,first]=q.shift();for(const l of nodes[id].links){if(seen.has(l)||nodes[id].secretLinks?.includes(l)||nodes[l].city!==null&&l!==goal)continue;const f=first??l;if(l===goal)return f;seen.add(l);q.push([l,f])}}return null};
 let next=state.goal===undefined||state.goal===pos||nodes[state.goal]?.city!==null&&!cities.includes(state.goal)?null:toward(state.goal);
 for(let i=0;next===null&&i<12;i++){const roads=nodes.filter(n=>n.city===null&&n.links.length&&n.id!==pos&&!shut.has(n.id));state.goal=cities.length&&i<8?cities[rnd(cities.length)]:roads[rnd(roads.length)].id;next=toward(state.goal)}
 if(next===null)return pos;
 if(nodes[next].city!==null)state.stay=true;
 return next;
}
