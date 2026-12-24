'use strict';
const ALL_MAPS=MAPS.slice(),defaultConfig={cities:ALL_MAPS.map((_,i)=>i),minutes:5,rounds:5,difficulty:'custom',mission:''};
let config={...defaultConfig,cities:[...defaultConfig.cities]},pendingCities=[...config.cities];
let worldStart=0;
function configRead(){return {cities:[...pendingCities].sort((a,b)=>a-b),minutes:Number($('roundMinutes').value),rounds:Number($('roundLimit').value),difficulty:$('difficulty').value,mission:$('mission').value}}
function applyConfig(next){
 config={cities:[...next.cities],minutes:next.minutes,rounds:next.rounds,difficulty:next.difficulty??'custom',mission:next.mission??''};
 MAPS=next.cities.map(i=>ALL_MAPS[i]);const g=boardLayout(MAPS.length);
 worldNodes.splice(0,worldNodes.length,...addSecretPassages(structuredClone(g.nodes)));worldCities.splice(0,worldCities.length,...g.cities);worldStart=g.start;
}
function configValid(){return pendingCities.length===Number($('cityCount').value)&&(!missions[$('mission').value]||pendingCities.includes(missions[$('mission').value].city))}
function selectConfig(){if(!configValid()){toast('Selecione a quantidade indicada e inclua a cidade da operação.');return false}applyConfig(configRead());return true}
function mapRoads(nodes){return '<svg class="world-road" viewBox="0 0 1672 941" aria-hidden="true">'+nodes.flatMap(n=>n.links.filter(l=>l>n.id&&!n.secretLinks?.includes(l)).map(l=>'<line x1="'+n.x+'" y1="'+n.y+'" x2="'+nodes[l].x+'" y2="'+nodes[l].y+'"/>')).join('')+'</svg>'}
// The roads are drawn for each layout; the cities are separate pieces on top.

// Stone avenues, corners and the golden frame, drawn over the city scenes.
let boardSerial=0;
function boardImage(count){
 const g=boardLayout(count),all=[...g.roads].sort((p,q)=>(q.h>0&&!q.gate)-(p.h>0&&!p.gate)),box=(s,t)=>'x="'+(s.x-t)+'" y="'+(s.y-t)+'" width="'+(s.w+2*t)+'" height="'+(s.h+2*t)+'"',serial=++boardSerial,id=k=>k+'-'+serial,main=all.filter(s=>!s.gate);
 let o='<svg class="board-roads" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="'+id('rh')+'" width="880" height="35" patternUnits="userSpaceOnUse" y="3.5"><image href="assets/road.webp" width="880" height="35" preserveAspectRatio="none"/></pattern><radialGradient id="'+id('rg')+'"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#e2cda0"/><stop offset="1" stop-color="#b09a70"/></radialGradient></defs>';
 for(const [t,op] of [[33,.16],[29,.22],[26,.3]])o+='<g opacity="'+op+'" fill="#050803" transform="translate(0 5)">'+main.map(s=>'<rect '+box(s,t)+' rx="14"/>').join('')+'</g>';
 o+=main.map(s=>'<rect '+box(s,23.5)+' rx="10" fill="#4b3f2d"/>').join('')+main.map(s=>'<rect '+box(s,21.5)+' rx="8" fill="#efe2c2"/>').join('')+main.map(s=>'<rect '+box(s,18.5)+' rx="6" fill="#8d7c5f"/>').join('');
 // The stone texture runs along each avenue; upright streets use it turned on its side.
 o+=main.map(s=>s.h?'<g transform="translate('+s.x+' '+(s.y-17.5)+') rotate(90)"><g transform="translate(0 -21)"><rect y="3.5" width="'+(s.h+35)+'" height="35" fill="url(#'+id('rh')+')"/></g></g>':'<g transform="translate('+(s.x-17.5)+' '+(s.y-21)+')"><rect y="3.5" width="'+(s.w+35)+'" height="35" fill="url(#'+id('rh')+')"/></g>').join('');
 for(const [x,y] of g.places)o+='<circle cx="'+x+'" cy="'+y+'" r="27" fill="#4b3f2d"/><circle cx="'+x+'" cy="'+y+'" r="25" fill="#efe2c2"/><circle cx="'+x+'" cy="'+y+'" r="22" fill="#9c875f"/><circle cx="'+x+'" cy="'+y+'" r="20.5" fill="url(#'+id('rg')+')"/><circle cx="'+x+'" cy="'+y+'" r="14" fill="none" stroke="#b99a5c" stroke-width="1.8"/>';
 return o+'</svg>';
}
// Scenes are 640x416 with the gate at the bottom centre: this is how much of each one its city needs.
const SCENE=[640,416],CITY_BOX=[[330,232],[424,268],[372,226],[384,232],[276,240],[286,236],[286,250],[264,236],[340,262],[392,204],[352,202],[352,206],[372,212]];
function sceneCell(id,c){
 const [mw,mh]=CITY_BOX[id],a=c.w/c.h,h=Math.min(SCENE[1],Math.max(mh,mw/a)),w=h*a,pc=(v,t)=>(v/t*100).toFixed(3)+'%',wide=w>SCENE[0];
 // The gate stays right above the avenue even when the cell is not centred on it.
 const size=(SCENE[0]/w*100).toFixed(2)+'% '+(SCENE[1]/h*100).toFixed(2)+'%',shift=(c.gate-c.x-c.w/2)/c.w*100,left=(50-SCENE[0]/w*50+shift).toFixed(2)+'%',top=(100-SCENE[1]/h*100).toFixed(2)+'%';
 const fade=[c.left?'transparent 0,#000 13%':'#000 0',c.right?'#000 87%,transparent 100%':'#000 100%'].join(','),mask=c.left||c.right?'-webkit-mask-image:linear-gradient(90deg,'+fade+');mask-image:linear-gradient(90deg,'+fade+');':'';
 const grow=c.w*.075,x=c.x-(c.left?grow:0),W2=c.w+(c.left?grow:0)+(c.right?grow:0),pic=n=>'<img class="scene-'+n+(wide?' scene-wide':'')+'" src="assets/scenes/'+n+id+'.webp" alt="" draggable="false" style="left:calc('+(c.x-x)/W2*100+'% + ('+left+')*'+c.w/W2+');top:'+top+';width:'+(SCENE[0]/w*c.w/W2*100).toFixed(2)+'%;height:'+(SCENE[1]/h*100).toFixed(2)+'%">';
 return '<div class="scene" style="left:'+pc(x,W)+';top:'+pc(c.y,H)+';width:'+pc(W2,W)+';height:'+pc(c.h,H)+';'+mask+'">'+pic('d')+pic('n')+'</div>';
}
const PAINTED_PLATES=[[270, 87, 244], [632, 87, 246], [1024, 86, 156], [1364, 85, 156], [201, 363, 250], [517, 363, 254], [812, 362, 242], [1108, 367, 156], [1424, 364, 184], [251, 598, 166], [626, 600, 144], [1022, 600, 182], [1369, 599, 156]];
const fitName=n=>'style="font-size:min(60cqh,'+(165/Math.max(8,n.length)).toFixed(1)+'cqw)"';
function cityLayer(cities){
 const g=boardLayout(cities.length),pc=(v,t)=>(v/t*100).toFixed(3)+'%';
 return '<div class="city-layer" aria-hidden="true">'+cities.map((id,i)=>{const name=ALL_MAPS[id].name;
  if(g.painted){const [x,y,w]=PAINTED_PLATES[i];return '<b class="name-plate" style="left:'+pc(x,1600)+';top:'+pc(y,900)+';width:'+pc(w,1600)+';height:'+pc(42,900)+'"><i '+fitName(name)+'>'+name+'</i></b>'}
  const c=g.cells[i],w=Math.min(c.w*.72,Math.max(150,name.length*13.5+34)*(cities.length<7?1.25:1)),h=cities.length<7?44:36;return '<b class="name-plate" style="left:'+pc(c.gate,W)+';top:'+pc(c.y+(c.open?(cities.length<9?60:46):12)+h/2,H)+';width:'+pc(w,W)+';height:'+pc(h,H)+'"><i '+fitName(name)+'>'+name+'</i></b>'}).join('')+'</div>';
}
function sceneLayer(cities){if(cities.length===13)return '';const g=boardLayout(cities.length);return '<div class="scene-layer" aria-hidden="true">'+cities.map((id,i)=>sceneCell(id,g.cells[i])).join('')+boardImage(cities.length)+'<i class="board-frame"'+(cities.length===2?' style="background-image:url(assets/frame-2.webp)"':'')+'></i></div>'}
function paintBoard(el,count){el.style.background=count===13?"url('assets/board-13.webp') center/100% 100% no-repeat":"url('assets/board-ground.webp') center/100% 100% no-repeat"}
function customMapArt(map){
 map.classList.toggle('painted-board',config.cities.length===13);map.classList.toggle('scene-board',config.cities.length!==13);map.querySelector('.scene-layer')?.remove();mapAmbience(map);map.querySelector('.city-layer')?.remove();paintBoard(map,config.cities.length);
 map.insertAdjacentHTML('afterbegin',sceneLayer(config.cities)+cityLayer(config.cities));
}
// Keep the player's picks and the mission city; complete or trim the rest at random.
function fitCities(n){
 const m=missions[$('mission').value]?.city,first=m===undefined?[]:[m],mine=pendingCities.length===13&&n<13?[]:pendingCities.filter(i=>i!==m);
 const rest=shuffle(ALL_MAPS.map((_,i)=>i).filter(i=>!mine.includes(i)&&i!==m));pendingCities=[...first,...mine,...rest].slice(0,n);
}
function configProblem(){
 if(configValid())return '';
 const n=Number($('cityCount').value),left=n-pendingCities.length,m=missions[$('mission').value];
 if(left>0)return 'Falta marcar '+left+(left===1?' cidade':' cidades')+' nas opções avançadas.';
 return m?'Inclua '+ALL_MAPS[m.city].name+', a cidade da operação escolhida.':'Desmarque '+(-left)+(left===-1?' cidade.':' cidades.');
}
function configPreview(){
 const n=Number($('cityCount').value),valid=configValid();$('cityTag').textContent=n+' cidades';$('citySelectionCount').textContent=pendingCities.length+' / '+n+' cidades selecionadas';
 $('cityOptions').querySelectorAll('input').forEach(b=>{b.checked=pendingCities.includes(+b.value);b.disabled=!b.checked&&pendingCities.length>=n;b.closest('label').classList.toggle('selected',b.checked)});
 $('start').disabled=!valid;$('onlineOpen').disabled=!valid;$('startProblem').textContent=configProblem();$('startProblem').hidden=valid;
 $('mapname').textContent=n===13?'Os 13 territórios':'Mapa com '+n+' cidades';$('mapchapter').textContent='MAPA DA PARTIDA';$('mapbiome').textContent=valid?'Todas as cidades do mapa estão ativas.':'Escolha as cidades que deseja incluir.';
 const hero=$('maphero');hero.classList.remove('subset-preview');{const list=[...pendingCities].sort((a,b)=>a-b);if(list.length>1){paintBoard(hero,list.length);hero.innerHTML=sceneLayer(list)+cityLayer(list)}}
 hero.setAttribute('aria-label',pendingCities.length+' cidades selecionadas');
}
const missions={ferromar:{city:2,text:'Operação Ferromar: operários desaparecem nas docas. Investigue os relatos do porto antes que o agente infiltrado apague as provas.'},lunaris:{city:3,text:'Operação Lunaris: uma cidade perfeita oculta depoimentos contraditórios. Investigue a origem da falsa tranquilidade.'},veyron:{city:9,text:'Operação Veyron: uma descoberta nas ruas vazias leva a um crime. Recupere os relatos antes que o assassino silencie a equipe.'},noxar:{city:12,text:'Operação Noxar: a Torre dos Quatro Pilares esconde um segredo. Descubra quem sabotou a missão.'}};
function configInit(){
 $('difficulty').onchange=()=>{const d={easy:[13,5,3,5],normal:[13,7,4,5],hard:[13,8,5,5]}[$('difficulty').value];if(!d)return;$('cityCount').value=d[0];$('huntcount').value=d[1];$('roundMinutes').value=d[2];$('roundLimit').value=d[3];fitCities(d[0]);configPreview()};
 $('mission').onchange=()=>{const m=missions[$('mission').value];$('missionText').hidden=!m;$('missionText').textContent=m?.text??'';if(m&&!pendingCities.includes(m.city)){if(pendingCities.length>=+$('cityCount').value)pendingCities.pop();pendingCities.push(m.city)}configPreview()};
 $('playTutorial').onclick=playTutorial;

 $('cityCount').innerHTML=Array.from({length:12},(_,i)=>'<option value="'+(i+2)+'" '+(i===11?'selected':'')+'>'+(i+2)+' cidades</option>').join('');
 $('cityOptions').innerHTML=ALL_MAPS.map((m,i)=>'<label class="config-city"><input type="checkbox" value="'+i+'" checked><span>'+m.name+'</span></label>').join('');
 $('cityCount').onchange=()=>{let n=Number($('cityCount').value);fitCities(n);configPreview()};
 $('cityOptions').onchange=e=>{let i=+e.target.value;if(e.target.checked){if(pendingCities.length<Number($('cityCount').value))pendingCities.push(i)}else pendingCities=pendingCities.filter(x=>x!==i);configPreview()};
 $('chooseAllCities').onclick=()=>{pendingCities=[];fitCities(Number($('cityCount').value));configPreview()};
 const oldMode=$('mode').onchange;$('mode').onchange=()=>{oldMode();configPreview()};
 const oldStart=$('start').onclick;$('start').onclick=()=>{if(selectConfig())oldStart()};
 configPreview();
}
function configBack(){MAPS=ALL_MAPS.slice();configPreview()}
function fmtConfigTimer(ms){let s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
configInit();
// Classic and sabotage rounds can end sooner when all competitors finish;
// the configured clock is the maximum duration of a turn cycle.
setInterval(()=>{
 if(typeof classic!=='undefined'&&classic&&!classic.finished&&!$('classic').hidden){let g=classic;if($('classicClock'))$('classicClock').textContent=fmtConfigTimer(g.deadline-Date.now());if(Date.now()>=g.deadline&&!g.busy&&!$('modal').open){g.timedOut=true;cAdvance()}}
 if(typeof game!=='undefined'&&game&&!game.finished&&!$('game').hidden){let g=game;if($('gameClock'))$('gameClock').textContent=fmtConfigTimer(g.deadline-Date.now());if(Date.now()>=g.deadline&&!g.busy&&!$('modal').open)$('end').click()}
},300);
// Small interactive exercise; uses the same branching rules as the actual game.
function playTutorial(){
 let at=0,steps=0,stage='roll',visited=[],nodes=[
 {id:0,x:0,y:1,city:null,links:[1]},
 {id:1,x:1,y:1,city:null,links:[0,2,3]},
 {id:2,x:2,y:1,city:null,links:[1,4]},
 {id:3,x:1,y:0,city:0,links:[1]},
 {id:4,x:3,y:1,city:1,links:[2]}];
 function renderLesson(){
  const options=stage==='walk'?legalDirections(nodes,at,visited):[];
  modal('<h2>Tutorial · aprenda jogando</h2><p>'+({roll:'Role o dado. Neste exercício ele vale 6.',walk:'Escolha uma direção. Nas esquinas, o jogo preserva seus passos.',card:'Você entrou em uma cidade e recebeu uma pista verdadeira.',done:'Você aprendeu a rolar, escolher caminhos e descartar pistas.'}[stage])+'</p><div class="tutorial-map">'+nodes.map(n=>'<span class="'+(n.id===at?'tutorial-here':'')+'" style="grid-column:'+(n.x+1)+';grid-row:'+(n.y+1)+'">'+(n.id===at?'Kian':n.city!==null?['Lunaris','Ferromar'][n.city]:'Casa')+'</span>').join('')+'</div><p><b>Passos: '+steps+'</b></p>'+(stage==='roll'?'<button id="tRoll" class="primary">Rolar dado</button>':stage==='walk'?options.map(i=>'<button data-tmove="'+i+'">'+(nodes[i].city!==null?'Entrar: '+['Lunaris','Ferromar'][nodes[i].city]:nodes[i].x>nodes[at].x?'Direita':'Continuar')+'</button>').join(''):stage==='card'?'<div class="hunt-hint">A katana dourada não foi usada no crime original.</div><button id="tMark">Descartar no caderno</button>':'<p>Katana dourada — descartada ✓</p><button id="tEnd" class="primary">Concluir tutorial</button>'));
  if($('tRoll'))$('tRoll').onclick=()=>{stage='walk';steps=6;renderLesson()};
  $('modalcontent').querySelectorAll('[data-tmove]').forEach(x=>x.onclick=()=>{let {path}=approachingPath(nodes,at,+x.dataset.tmove,steps,visited);visited.push(at,...path);at=path.at(-1);steps-=path.length;if(nodes[at].city!==null){steps=0;stage='card'}renderLesson()});
  if($('tMark'))$('tMark').onclick=()=>{stage='done';renderLesson()};
  if($('tEnd'))$('tEnd').onclick=()=>$('modal').close();
 }
 renderLesson()
}
