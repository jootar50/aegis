'use strict';
const agents=[
{n:'Kian Virel',s:'Kian',c:'#82d8ef',i:'K',ability:'Visão de Éter',desc:'Revela a sala de todos os agentes e um rastro do Eclipse.'},
{n:'Rhen Drakon',s:'Rhen',c:'#e77d68',i:'R',ability:'Chama Azul',desc:'Repara a sabotagem mais próxima e reduz a ameaça em 1.'},
{n:'Tarek',s:'Tarek',c:'#c0afb3',i:'T',ability:'Âncora',desc:'Impede o próximo turno de um agente escolhido.'},
{n:'Aiko',s:'Aiko',c:'#c39af4',i:'A',ability:'Portal',desc:'Permite viajar para qualquer sala não bloqueada neste turno.'},
{n:'Dorian Vance',s:'Dorian',c:'#8cc9a2',i:'D',ability:'Memória Verde',desc:'Revela duas cartas inocentes ainda desconhecidas.'},
{n:'Darius Kain',s:'Darius',c:'#c3ae85',i:'D',ability:'Teia de Éter',desc:'Protege a equipe de uma sabotagem na próxima rodada.'},
{n:'Kaito',s:'Kaito',c:'#b193e3',i:'K',ability:'Supressão',desc:'Bloqueia uma sabotagem inimiga na próxima rodada.'},
{n:'Kael Viremont',s:'Kael',c:'#b5a1e8',i:'K',ability:'Proteção Real',desc:'Protege contra a próxima sabotagem.'},
{n:'Raizen Drakon',s:'Raizen',c:'#e79b4d',i:'R',ability:'Brasa Real',desc:'Repara um sistema e reduz a ameaça.'},
{n:'Serah Kallin',s:'Serah',c:'#a9a8db',i:'S',ability:'Vigilância',desc:'Revela duas cartas inocentes.'},
{n:'Valen Drakon',s:'Valen',c:'#c9845c',i:'V',ability:'Arquivo Drakon',desc:'Revela duas cartas inocentes.'}];
let mapIndex=4; let rooms=MAPS[mapIndex].areas.map(n=>[n,'◆']);
const weapons=['Katana dourada','Lâmina de gelo','Cajado do Eclipse','Adagas de obsidiana','Fios de Éter','Talismã arcano','Chama azul','Nunchaku dourado','Cajado de raízes','Manopla de brasa','Espada curta'];
const agentWeaponIds=[0,6,7,3,8,4,2,1,9,10,5];
function weaponPreview(id){return '<div class="agent-weapon"><span class="weapon-art '+(id===2?'tarek-weapon':'')+'" style="--weapon-x:'+(id%4)*100/3+'%;--weapon-y:'+Math.floor(id/4)*50+'%" aria-hidden="true"></span><span>'+weapons[agentWeaponIds[id]]+'</span></div>'}
const groups=[agents.map(a=>a.n),weapons,rooms.map(r=>r[0])],types=['Suspeito','Artefato','Local'],icons=['♟','⚔','♜'];
let all=groups.flatMap((g,t)=>g.map((n,i)=>({t,i,n,key:t+':'+i})));
const $=id=>document.getElementById(id), pick=a=>a[Math.floor(Math.random()*a.length)],rand=n=>Math.floor(Math.random()*n), shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let selected=0, game=null,tab='cards',timer, art=false;
// Exact original reference art. The face and full-body crops are display-only.
const castGeometry={
 '3d':[
 [[115,0,277,480],[179,0,145,159]],
 [[447,0,305,480],[510,0,145,159]],
 [[782,0,284,480],[859,0,145,159]],
 [[1159,0,271,480],[1208,0,145,159]],
 [[259,488,277,491],[317,490,145,159]],
 [[624,488,278,491],[686,488,145,159]],
 [[996,488,319,491],[1057,488,145,159]]],
 '2d':[
 [[141,0,231,480],[184,0,145,159]],
 [[475,0,272,480],[516,0,145,159]],
 [[788,0,270,480],[850,0,145,159]],
 [[1156,0,250,480],[1195,0,145,159]],
 [[280,500,227,482],[318,500,145,159]],
 [[645,500,252,482],[688,500,145,159]],
 [[997,500,302,482],[1053,500,145,159]]]
};
let castStyle='3d';
const castCrop=([x,y,w,h])=>({size:(1536/w*100).toFixed(3)+'% '+(1024/h*100).toFixed(3)+'%',pos:(x/(1536-w)*100).toFixed(3)+'% '+(y/(1024-h)*100).toFixed(3)+'%'});
const portrait=id=>{if(id>=7)return extraPortrait(id);let body=castCrop(castGeometry[castStyle][id][0]),face=castCrop(castGeometry[castStyle][id][1]);return '<div class="portrait cast-portrait" role="img" aria-label="'+agents[id].n+'" style="--cast-image:url(assets/cast/official-'+castStyle+'.webp);--body-size:'+body.size+';--body-pos:'+body.pos+';--face-size:'+face.size+';--face-pos:'+face.pos+'"></div>'};
const chars=()=>{$('characters').innerHTML=agents.map((a,i)=>'<button class="character '+(selected===i?'selected':'')+'" data-char="'+i+'">'+portrait(i)+'<b>'+a.s+'</b>'+weaponPreview(i)+'<small title="'+POWERS[i].d+'">⚡ '+POWERS[i].n+'</small></button>').join('');$('characters').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=+b.dataset.char;chars()})};
chars();
$('caststyle').onchange=()=>{castStyle=$('caststyle').value;chars()};
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function modal(html,lock=false){$('modalcontent').innerHTML=html;$('close').hidden=lock;if(!$('modal').open)$('modal').showModal()}
$('close').onclick=()=>$('modal').close();$('modal').addEventListener('cancel',e=>{if($('close').hidden)e.preventDefault()});
function chooseMap(i){
 mapIndex=Number(i);const m=MAPS[mapIndex];$('mapselect').value=String(mapIndex);
 $('maphero').style.backgroundImage='url('+mapImage(m)+')';$('maphero').style.backgroundPosition=mapPosition(m.quadrant);
 $('maphero').setAttribute('aria-label','Vista tática de '+m.name);
 $('mapchapter').textContent=m.chapter;$('mapname').textContent=m.name;$('mapbiome').textContent=m.biome;
 $('mapcards').querySelectorAll('button').forEach(b=>{let active=+b.dataset.map===mapIndex;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});
}
$('mapselect').innerHTML=MAPS.map((m,i)=>'<option value="'+i+'">'+m.name+'</option>').join('');
$('mapcards').innerHTML=MAPS.map((m,i)=>'<button class="map-card" data-map="'+i+'" aria-pressed="false"><div class="map-thumb" style="background-image:url('+mapImage(m)+');background-position:'+mapPosition(m.quadrant)+'"></div><span>'+m.name+'</span></button>').join('');
$('mapselect').onchange=()=>chooseMap($('mapselect').value);
$('mapcards').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseMap(b.dataset.map));
chooseMap(mapIndex);
function showAngles(m){modal('<h2>'+m.name+'</h2><p class="muted">'+m.chapter+' · Quatro perspectivas do cenário original</p><img class="atlas" src="'+mapImage(m)+'" alt="Quatro vistas de '+m.name+'"><p class="muted">O tabuleiro usa uma das vistas como cenário; as outras são referências de exploração.</p>');}
$('previewangles').onclick=()=>showAngles(MAPS[mapIndex]);
$('gameangles').onclick=()=>showAngles(game.map);
function log(s){game.log.unshift({r:game.round,s})}
function me(){return game.players[0]}
function alive(){return game.players.filter(p=>!p.out)}
function newGame(){
 const map=MAPS[0];rooms=MAPS.map(m=>[m.name,'◆']);groups[2]=MAPS.map(m=>m.name);all=groups.flatMap((g,t)=>g.map((n,i)=>({t,i,n,key:t+':'+i})));
 const chosen=[selected,...shuffle(agents.map((_,i)=>i).filter(i=>i!==selected)).slice(0,Number($('huntcount').value)-1)];
 const role=$('role').value; const inf=role==='eclipse'?0:role==='random'?rand(chosen.length):1+rand(chosen.length-1);
 const solution=groups.map(g=>rand(g.length));const deck=shuffle(all.filter(c=>solution[c.t]!==c.i));
 const players=chosen.map((id,i)=>({id,room:i%MAPS.length,node:worldCities[i%MAPS.length],hand:[],known:new Set(),out:false,inf:i===inf,heat:0,skip:0,accused:false}));
 deck.forEach((c,i)=>players[i%players.length].hand.push(c));players.forEach(p=>p.known=new Set(p.hand.map(c=>c.key)));
 game={map,players,solution,inf,round:1,limit:config.rounds,duration:config.minutes*60000,deadline:Date.now()+config.minutes*60000,threat:0,blocked:{},guard:0,used:false,rolled:false,move:0,die:0,acted:false,portal:false,solved:false,identified:false,finished:false,busy:false,notes:{},log:[],witnesses:[],lastSab:-2,meet:-2,investigated:[]};
 tab='cards';fullWorldSetup('game');$('board-title').textContent='Os '+MAPS.length+' territórios';$('case-title').textContent='Investigação nos '+MAPS.length+' territórios';log('Um oficial foi encontrado morto. A solução está lacrada. Há um agente infiltrado entre vocês.');$('lobby').hidden=true;$('game').hidden=false;render();toast(me().inf?'Você é um agente secreto do Eclipse.':'Você é um investigador da A.E.G.I.S.');
}
$('start').onclick=newGame;
const distance=(a,b)=>a===b?0:wPath(worldCities[a],worldCities[b]).length;
function reachable(from,to,steps){if(from===to||game.blocked[to])return false;if(game.portal)return true;let q=[[from,0]],seen=new Set([from]);while(q.length){let [r,d]=q.shift();if(d>=steps)continue;for(let i=0;i<9;i++){if(distance(r,i)!==1||seen.has(i)||game.blocked[i])continue;if(i===to)return true;seen.add(i);q.push([i,d+1])}}return false}
function canAct(){return game&&!game.finished&&!game.busy&&!me().out&&!game.acted&&worldNodes[me().node].city!==null}
function render(){
 if(!game)return;const g=game,p=me();$('round').textContent=Math.min(g.round,g.limit)+'/'+g.limit;$('threat').textContent=g.threat+'/6';$('threatbar').style.width=(g.threat/6*100)+'%';$('progress').textContent=(g.solved?'✓':'◯')+' / '+(g.identified?'✓':'◯');
 $('party').innerHTML=g.players.map((a,i)=>'<div class="party-item '+(i===0?'me ':'')+(a.out?'out':'')+'">'+portrait(a.id)+'<div><b>'+agents[a.id].s+(i===0?' · Você':'')+'</b><small>'+(a.out?'Afastado':rooms[a.room][0])+'</small>'+(a.heat>0?'<small style="color:#e2a0b0">Suspeita: '+a.heat+'</small>':'')+'</div></div>').join('');
 $('secret').className=p.inf?'eclipse':'';$('secret').innerHTML='<small>SUA IDENTIDADE SECRETA</small><br><b>'+(p.inf?'✦ Eclipse':'✦ A.E.G.I.S.')+'</b><p class="muted">'+(p.inf?'Sabote até atingir 6 de ameaça ou sobreviva às rodadas configuradas.':'Resolva o crime e encontre o infiltrado.')+'</p>';
 $('skill').textContent=agents[p.id].ability+(g.used?' · usado':'');$('skill').disabled=!canAct()||g.used;$('skilldesc').textContent=agents[p.id].desc+' (1 uso por partida, gasta ação.)';
 fullWorldRender('game',g.players.filter(a=>!a.out).map(a=>({id:a.id,node:a.node})),g.rolled&&!g.busy&&!g.finished&&!p.out&&g.move>0?(g.portal?worldCities.filter(n=>!g.blocked[worldNodes[n].city]):legalDirections(worldNodes,p.node,g.visited??[],worldCities.filter(n=>g.blocked[worldNodes[n].city]))):[],p.id,n=>iAutoMove(n));
 $('die').textContent=g.die||'?';$('roll').disabled=g.rolled||g.busy||g.finished||p.out;$('end').disabled=g.busy||g.finished;$('turntitle').textContent=g.finished?'Operação encerrada':g.busy?'Agentes em ação':p.out?'Você está afastado':'Seu turno';$('turnhint').textContent=g.busy?'A IA está jogando…':p.out?'Avance o turno para acompanhar a operação.':g.acted?'Ação concluída. Encerre seu turno.':g.rolled?'Toque na direção desejada ou realize uma ação.':'Role o dado ou aja na sala atual.';$('boardhint').textContent=g.rolled&&g.move>0?'Movimento disponível: '+g.move+' passos':worldNodes[p.node].city===null?'Na estrada':'Cidade atual: '+rooms[p.room][0];
 const acts=[['suspect','⌕ Levantar suspeita',!canAct()||g.solved],['inspect','▣ Investigar sala',!canAct()],['repair','⚙ Reparar sistema',!canAct()||g.threat===0],['sabotage','✦ Sabotar',!canAct()||!p.inf||g.round-g.lastSab<2],['vote','⚖ Reunião e voto',!canAct()||g.identified||g.round-g.meet<2],['accuse','✉ Acusação final',!canAct()||g.solved||p.accused||p.inf]];
 $('actions').innerHTML=acts.filter(a=>a[0]!=='sabotage'||p.inf).map(a=>'<button data-action="'+a[0]+'" '+(a[2]?'disabled':'')+'>'+a[1]+'</button>').join('');$('actions').querySelectorAll('button').forEach(b=>b.onclick=()=>actions[b.dataset.action]());
 sidebar()
}
function sidebar(){const g=game,p=me();document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));let h='';
 if(tab==='cards'){h='<p class="muted">Estas cartas estão fora da solução. Só você conhece sua mão.</p><div class="cardlist">'+p.hand.map(c=>'<div class="evidence-card">'+cluePictures(c.n)+'<div><small>'+types[c.t]+'</small><b>'+c.n+'</b></div></div>').join('')+'</div>'}
 if(tab==='notes'){h='<p class="muted">✓ = descartado por prova · ? = possível · ★ = sua hipótese. Clique para marcar.</p>'+groups.map((a,t)=>'<div class="notes-group"><h4>'+types[t].toUpperCase()+'</h4>'+a.map((n,i)=>{let k=t+':'+i,known=p.known.has(k);return '<div class="note '+(known?'known':'')+'"><span>'+n+'</span><button data-note="'+k+'" '+(known?'disabled':'')+'>'+(known?'✓':g.notes[k]||'?')+'</button></div>'}).join('')+'</div>').join('')}
 if(tab==='log')h=g.log.map(l=>'<div class="logitem"><small>RODADA '+l.r+'</small>'+l.s+'</div>').join('');
 $('sidebar').innerHTML=h;$('sidebar').querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>{let k=b.dataset.note;g.notes[k]=g.notes[k]==='★'?'✓':g.notes[k]==='✓'?'?':'★';sidebar()})
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;sidebar()});
$('roll').onclick=()=>{if(game.rolled||game.busy)return;game.die=1+rand(6);game.move=game.die;game.visited=[];game.rolled=true;render()};
function consume(){game.acted=true;render();checkWin()}
function clue(p,n=1){let choices=shuffle(all.filter(c=>game.solution[c.t]!==c.i&&!p.known.has(c.key))).slice(0,n);choices.forEach(c=>p.known.add(c.key));return choices}
function suggest(p,guess){let idx=game.players.indexOf(p);for(let offset=1;offset<game.players.length;offset++){let a=game.players[(idx+offset)%game.players.length],matches=a.hand.filter(c=>guess[c.t]===c.i);if(matches.length){let c=pick(matches);p.known.add(c.key);return {a,c}}}return null}
function selectHTML(t, fixed){return '<label>'+types[t]+'</label><select id="guess'+t+'" '+(fixed!==undefined?'disabled':'')+'>'+groups[t].map((n,i)=>'<option value="'+i+'" '+(fixed===i?'selected':'')+'>'+n+(me().known.has(t+':'+i)?' (descartado)':'')+'</option>').join('')+'</select>'}
function accusation(final){modal('<h2>'+(final?'Acusação definitiva':'Formular suspeita')+'</h2><p>'+(final?'Se errar, você perde o direito de acusar novamente. A equipe ainda pode resolver o caso.':'O local é a sala em que você está. Os outros agentes refutarão a hipótese com uma carta, se puderem.')+'</p>'+[0,1,2].map(t=>selectHTML(t,(!final&&t===2)?me().room:undefined)).join('')+'<button class="primary" id="confirm">Confirmar '+(final?'acusação':'suspeita')+'</button>');
 $('confirm').onclick=()=>{let guess=[0,1,2].map(t=>+$('guess'+t).value);if(final){const ok=guess.every((n,t)=>n===game.solution[t]);me().accused=true;if(ok){game.solved=true;log('Você resolveu corretamente o crime!')}else log('Acusação incorreta. Você não poderá acusar novamente.');modal('<h2>'+(ok?'Caso solucionado!':'Acusação incorreta')+'</h2><p>'+(ok?'Agora identifique o infiltrado para vencer.':'A solução permanece secreta. Seus aliados podem continuar investigando.')+'</p>')}else{let ref=suggest(me(),guess);let desc=guess.map((n,t)=>groups[t][n]).join(' · ');log('Sua suspeita: '+desc+'. '+(ref?agents[ref.a.id].s+' apresentou uma carta.':'Ninguém pôde refutar.'));if(ref){modal('<h2>Suspeita refutada</h2><p>'+agents[ref.a.id].n+' mostrou esta carta somente a você:</p><div class="evidence-card"><i>'+icons[ref.c.t]+'</i><div><small>'+types[ref.c.t]+'</small><b>'+ref.c.n+'</b></div></div><p class="muted">A carta foi descartada automaticamente no caderno.</p>')}else modal('<h2>Nenhuma refutação</h2><p>Nenhum outro agente possui as cartas mencionadas. Verifique também sua própria mão antes de acusar.</p>')};consume()}
}
function sabotage(p){if(game.guard>=game.round){game.guard=0;log('Uma proteção de Éter impediu a sabotagem.');return false}game.threat=Math.min(6,game.threat+1);game.blocked[p.room]=game.round+1;game.lastSab=game.round;p.heat++;let nearby=game.players.filter(x=>!x.out&&distance(x.room,p.room)<=1);let witness=nearby.filter(x=>x!==p);if(witness.length){let w=pick(witness);w.heat+=rand(2);game.witnesses.push(p.id);log('Sabotagem em '+rooms[p.room][0]+'. Rastro de Éter detectado perto de '+agents[p.id].s+' e '+agents[w.id].s+'.')}else{game.witnesses.push(p.id);log('Sabotagem em '+rooms[p.room][0]+'. Um sinal suspeito foi associado a '+agents[p.id].s+'.')}return true}
function repair(p){game.threat=Math.max(0,game.threat-1);if(game.blocked[p.room])delete game.blocked[p.room];else{const key=Object.keys(game.blocked)[0];if(key!==undefined)delete game.blocked[key]}log(agents[p.id].s+' reparou um sistema. A ameaça diminuiu.')}
function vote(target,initiator){let active=alive(),votes={};active.forEach(a=>{let choices=active.filter(x=>x!==a);if(!choices.length)return;let t=a===initiator?target: a.inf?pick(choices):shuffle(choices).sort((x,y)=>(y.heat+Math.random()*.9)-(x.heat+Math.random()*.9))[0];votes[t.id]=(votes[t.id]||0)+1});let rank=Object.entries(votes).sort((a,b)=>b[1]-a[1]);let summary=rank.map(([id,n])=>agents[id].s+': '+n).join(' · ');log('Votação — '+summary+'.');game.meet=game.round;if(rank.length===0||rank[1]&&rank[0][1]===rank[1][1]){log('Empate. Ninguém foi afastado.');return 'Empate. Ninguém foi afastado.'}let e=game.players.find(a=>a.id===+rank[0][0]);e.out=true;if(e.inf){game.identified=true;log(agents[e.id].s+' foi identificado como infiltrado do Eclipse!');return agents[e.id].n+' era o infiltrado do Eclipse.'}log(agents[e.id].s+' foi afastado, mas era da A.E.G.I.S.');return agents[e.id].n+' era inocente e foi afastado.'}
const actions={
 suspect:()=>accusation(false),accuse:()=>accusation(true),
 inspect:()=>{let g=game,p=me();if(g.investigated.includes(p.room)){toast('Você já investigou essa sala. Escolha outra.');return}g.investigated.push(p.room);let c=clue(p);log('Você investigou '+rooms[p.room][0]+'.');modal('<h2>Investigação da sala</h2><p>'+(c.length?'Uma evidência exclui a seguinte possibilidade: <b>'+c[0].n+'</b>. O caderno foi atualizado.':'Você já conhece todas as cartas inocentes.')+'</p>');consume()},
 repair:()=>{repair(me());consume();toast('Sistema reparado.')},
 sabotage:()=>{sabotage(me());consume();toast('Ação secreta concluída.')},
 vote:()=>{modal('<h2>Reunião de emergência</h2><p>Vote no agente que deseja afastar. Os demais votarão conforme as suspeitas registradas; um empate não expulsa ninguém.</p><div class="vote-grid">'+alive().filter(a=>a!==me()).map(a=>'<button data-vote="'+a.id+'">'+portrait(a.id)+agents[a.id].s+'</button>').join('')+'</div>');document.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>{let result=vote(game.players.find(a=>a.id===+b.dataset.vote),me());modal('<h2>Resultado da votação</h2><p>'+result+'</p>');consume()})}
};
$('skill').onclick=()=>{if(!canAct()||game.used)return;let p=me(),id=p.id;const apply=()=>{game.used=true;consume()};if(id===2){modal('<h2>Âncora gravitacional</h2><p>Escolha um agente para impedir sua próxima ação.</p><div class="vote-grid">'+alive().filter(a=>a!==p).map(a=>'<button data-anchor="'+a.id+'">'+agents[a.id].s+'</button>').join('')+'</div>');document.querySelectorAll('[data-anchor]').forEach(b=>b.onclick=()=>{game.players.find(a=>a.id===+b.dataset.anchor).skip++;$('modal').close();log('Tarek ancorou '+agents[+b.dataset.anchor].s+'.');apply()});return}
 if(id===0){let last=game.witnesses.at(-1);modal('<h2>Visão de Éter</h2><p>'+game.players.filter(a=>!a.out).map(a=>agents[a.id].s+': '+rooms[a.room][0]).join('<br>')+'</p><p>'+(last===undefined?'Nenhuma assinatura suspeita detectada.':'O último rastro de sabotagem corresponde à assinatura de '+agents[last].s+'.')+'</p>')}
 if(id===1||id===8){if(game.threat>0)repair(p);else game.guard=game.round+1;toast('Chama Azul ativada.')}
 if(id===3){game.portal=true;game.rolled=true;game.move=6;toast('Escolha qualquer cidade desbloqueada.')}
 if(id===4||id===9||id===10){let c=clue(p,2);modal('<h2>Memória Verde</h2><p>'+ (c.length?c.map(x=>x.n+' — descartado').join('<br>'):'Nenhuma carta nova.')+'</p>')}
 if(id===5||id===6||id===7){game.guard=game.round+1;log(agents[p.id].s+' protegeu os sistemas contra a próxima sabotagem.');toast('Proteção ativada.')}
 apply()
};
function candidates(p,t){return groups[t].map((_,i)=>i).filter(i=>!p.known.has(t+':'+i))}
function bot(p){
 if(p.out||game.finished)return;if(p.skip){p.skip--;log(agents[p.id].s+' ficou imobilizado.');return}
 if(worldNodes[p.node].city===null)return;
 if(p.inf){if(game.round-game.lastSab>=2){sabotage(p);return}}
 else if(game.threat>0&&Math.random()<.19){repair(p);return}
 if(!p.inf&&!game.solved&&!p.accused&&groups.every((_,t)=>candidates(p,t).length===1)){const guess=groups.map((_,t)=>candidates(p,t)[0]);p.accused=true;if(guess.every((n,t)=>n===game.solution[t])){game.solved=true;log(agents[p.id].s+' solucionou o crime pela dedução!');return}}
 if(!p.inf&&!game.identified&&game.round-game.meet>=3&&game.round>=4){let top=alive().filter(a=>a!==p).sort((a,b)=>b.heat-a.heat)[0];if(top&&top.heat>=3&&Math.random()<.4){vote(top,p);return}}
 if(Math.random()<.28){clue(p);log(agents[p.id].s+' investigou '+rooms[p.room][0]+'.');return}
 let guess=[pick(candidates(p,0)),pick(candidates(p,1)),p.room];let ref=suggest(p,guess);log(agents[p.id].s+' suspeita de '+groups[0][guess[0]]+' em '+rooms[p.room][0]+'. '+(ref?agents[ref.a.id].s+' refutou.':'Sem refutação.'));if(!ref&&!p.inf){ // No refutation means the unowned cards of the hypothesis are solution cards.
 guess.forEach((v,t)=>{if(!p.known.has(t+':'+v))groups[t].forEach((_,i)=>{if(i!==v)p.known.add(t+':'+i)})})
 }
}
function checkWin(){let g=game;if(g.finished)return true;let winner=null,reason='';if(g.solved&&g.identified){winner='aegis';reason='O crime foi solucionado e o infiltrado identificado.'}else if(g.threat>=6){winner='eclipse';reason='O cenário atingiu o nível máximo de sabotagem.'}else if(g.round>g.limit){winner='eclipse';reason='O prazo da operação se esgotou.'}else if(!alive().some(a=>!a.inf)){winner='eclipse';reason='Todos os investigadores foram afastados.'}if(!winner)return false;g.finished=true;g.busy=false;render();let won=(winner==='eclipse')===me().inf;modal('<p class="eyebrow">OPERAÇÃO ENCERRADA</p><h2>'+(won?'Vitória!':'Derrota')+'</h2><p><b>'+(winner==='aegis'?'A.E.G.I.S. vence':'O Eclipse vence')+'</b> — '+reason+'</p><h3>Solução do crime</h3>'+g.solution.map((i,t)=>'<div class="evidence-card"><i>'+icons[t]+'</i><div><small>'+types[t]+'</small><b>'+groups[t][i]+'</b></div></div>').join('')+'<p style="margin-top:14px">Infiltrado: <b>'+agents[g.players[g.inf].id].n+'</b></p><button class="primary" id="again">Jogar novamente</button>',true);$('again').onclick=()=>{$('modal').close();showLobby()};return true}
$('end').onclick=async()=>{let g=game;if(!g||g.busy||g.finished)return;g.busy=true;render();for(let i=1;i<g.players.length;i++){await new Promise(r=>setTimeout(r,350));if(game!==g||g.finished)return;if(Date.now()>=g.deadline)break;await iBotWalk(g,g.players[i]);if(game!==g||g.finished)return;bot(g.players[i]);render();if(checkWin())return}g.round++;g.deadline=Date.now()+g.duration;Object.keys(g.blocked).forEach(k=>{if(g.blocked[k]<g.round)delete g.blocked[k]});g.acted=false;g.rolled=false;g.die=0;g.move=0;g.portal=false;g.busy=false;render();checkWin()};
function showLobby(){game=null;$('game').hidden=true;$('lobby').hidden=false;configBack()}
$('restart').onclick=()=>{if(!game){showLobby();return}modal('<h2>Abandonar a operação?</h2><p>O progresso desta partida será perdido.</p><button id="yes" class="primary">Nova partida</button>');$('yes').onclick=()=>{$('modal').close();showLobby()}};
$('help').onclick=()=>modal('<h2>Manual da operação</h2><p><b>Investigadores:</b> descubram o suspeito, o artefato e o local do crime e expulsem o infiltrado do Eclipse. O criminoso e o infiltrado podem ser pessoas diferentes.</p><p><b>Eclipse:</b> aumente a ameaça até 6 ou impeça a equipe de vencer até o fim das rodadas configuradas. Sabote uma vez a cada duas rodadas. A sua identidade é secreta.</p><ol><li>Role o dado: o número determina os passos. Toque na direção desejada para caminhar automaticamente.</li><li>Realize uma ação por rodada: suspeita, investigação, reparo, votação, habilidade ou acusação. Você pode agir sem se mover.</li><li>As cartas da sua mão e as reveladas por outros jogadores estão fora da solução. Confira o caderno.</li><li>Todas as cidades escolhidas estão no mesmo mapa. Investigue cada cidade uma vez para obter evidências adicionais. Nenhuma refutação indica que as cartas estão na sua mão ou na solução.</li><li>Observe o registro e o índice de suspeita dos agentes. Reuniões podem afastar inocentes; cartas de agentes afastados continuam sendo usadas para refutar.</li><li>Encerre o turno para as ações dos demais agentes IA. Cada habilidade pode ser usada uma vez por partida.</li></ol><p class="muted">Ameaça, cartas, papéis e solução são reiniciados a cada nova partida.</p>');
