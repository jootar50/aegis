'use strict';
let classic=null,ctab='log',cTimer=null;
let cZones=[];const cKey=(t,i)=>t+':'+i;
const cRoom=pos=>cZones.indexOf(pos);
const cNeighbors=pos=>worldNodes[pos].links;
const cWait=ms=>new Promise(r=>setTimeout(r,ms));
const cOldStart=$('start').onclick,cOldHelp=$('help').onclick,cOldRestart=$('restart').onclick;
function cMode(){let m=$('mode').value;$('rolebox').hidden=m!=='infiltration';$('start').textContent=m==='watch'?'Assistir à partida':'Iniciar operação'}
$('mode').onchange=cMode;cMode();
$('start').onclick=()=>{$('mode').value==='infiltration'?cOldStart():cNew($('mode').value==='watch')};
function cNew(watch){
 clearTimeout(cTimer);let map=MAPS[0],gs=[agents.map(x=>x.n),weapons.slice(),MAPS.map(m=>m.name)];cZones=worldCities.slice();
 let active=[selected,...shuffle(agents.map((_,i)=>i).filter(i=>i!==selected)).slice(0,Number($('huntcount').value)-1)];
 let solution=gs.map(x=>rand(x.length));let cards=shuffle(gs.flatMap((g,t)=>g.map((n,i)=>({t,i,n,key:cKey(t,i)}))).filter(c=>c.i!==solution[c.t]));
 let players=active.map(id=>({id,hand:[],known:new Set(),notes:{},out:false,lastGuess:null}));
 cards.forEach((c,i)=>players[i%players.length].hand.push(c));players.forEach(p=>p.hand.forEach(c=>p.known.add(c.key)));
 let pawns=agents.map((_,id)=>({id,pos:cZones[id%cZones.length]}));
 classic={map,gs,solution,players,pawns,watch,view:selected,round:1,maxRounds:config.rounds,duration:config.minutes*60000,deadline:Date.now()+config.minutes*60000,turn:0,die:0,remaining:0,visited:new Set(),entered:false,acted:false,rolled:false,busy:false,running:watch,finished:false,log:[],weaponAt:{},event:'O envelope confidencial foi lacrado. As cartas restantes foram distribuídas. Nenhum investigador conhece a solução.'};
 $('lobby').hidden=true;$('game').hidden=true;$('classic').hidden=false;ctab=watch?'log':'cards';
 fullWorldSetup('classic');
 $('classic-mode-label').textContent=watch?'MODO ESPECTADOR · IA × IA':'DEDUÇÃO CLÁSSICA · JOGADOR × IA';$('classic-title').textContent='Mistério nos '+MAPS.length+' territórios';$('cboardname').textContent='Os '+MAPS.length+' territórios';
 $('cviewer').innerHTML=watch?'<label class="cview-label" for="cviewselect">Ponto de vista (opcional)</label><select class="cview" id="cviewselect"><option value="-1">Mesa pública — sem cartas privadas</option>'+players.map(p=>'<option value="'+p.id+'">'+agents[p.id].s+'</option>').join('')+'</select>':'';
 if(watch){classic.view=-1;$('cviewselect').onchange=()=>{classic.view=+$('cviewselect').value;cSidebar()}}
 cLog(classic.event);cStartTurn();cRender();if(watch)cSchedule();
}
function cLog(s){classic.log.unshift({r:classic.round,s});if(classic.log.length>250)classic.log.pop();classic.event=s}
function cPlayer(){return classic.players[classic.turn]}
function cPawn(id){return classic.pawns[id]}
function cCanHuman(){return classic&&!classic.watch&&!classic.busy&&!classic.finished&&classic.turn===0&&!cPlayer().out}
function cStartTurn(){let g=classic;g.die=0;g.remaining=0;g.rolled=false;g.acted=false;g.entered=false;g.visited=new Set([cPawn(cPlayer().id).pos]);}
function cBlocked(pos,id){return cRoom(pos)<0&&classic.pawns.some(p=>p.id!==id&&p.pos===pos)}
function cSteps(pos,id,visited){return cNeighbors(pos).filter(n=>!visited.has(n)&&!cBlocked(n,id))}
function cRoll(){let g=classic;g.die=1+rand(6);g.remaining=g.die;g.rolled=true;cLog(agents[cPlayer().id].s+' tirou '+g.die+' no dado.');return g.die}
function cMove(pos){let g=classic,p=cPlayer(),pawn=cPawn(p.id);if(!g.remaining||!cSteps(pawn.pos,p.id,g.visited).includes(pos))return false;pawn.pos=pos;g.visited.add(pos);g.remaining--;if(cRoom(pos)>=0){g.entered=true;g.remaining=0;cLog(agents[p.id].s+' entrou em '+g.gs[2][cRoom(pos)]+'.')}return true}
function cRender(){
 let g=classic;if(!g)return;let p=cPlayer(),can=cCanHuman(),pos=cPawn(p.id).pos,steps=can&&g.remaining>0?cSteps(pos,p.id,g.visited):[];
 $('cround').textContent=g.round+'/'+g.maxRounds;$('cturn').textContent=agents[p.id].s;$('cdie').textContent=g.die||'?';$('cstatus').textContent=g.finished?'Caso encerrado':agents[p.id].s+(!g.watch&&g.turn===0?(g.busy?' · caminhando / investigando':' · sua vez'):' · '+(g.watch?'IA':'adversário'));
 $('csteps').textContent=g.finished?'O resultado está no registro.':g.remaining>0?g.remaining+' casas restantes':g.entered?'No local '+g.gs[2][cRoom(pos)]:g.rolled?'Movimento concluído':'Aguardando o dado.';
 $('chint').textContent=g.finished?'Partida concluída.':can?'Toque numa casa iluminada para caminhar automaticamente.':'Acompanhe as ações no registro.';
 $('cparty').innerHTML=agents.map((a,id)=>{let x=g.players.find(p=>p.id===id);return '<div class="party-item '+(x&&x===p?'cactive ':'')+(!x?'cneutral ':'')+(x?.out?'out':'')+'">'+portrait(id)+'<div><b>'+a.s+(x&&!g.watch&&x===g.players[0]?' · Você':'')+'</b><small>'+(!x?'Peão neutro':x.out?'Eliminado':x.hand.length+' cartas')+'</small></div></div>'}).join('');
 fullWorldRender('classic',g.pawns.map(x=>({id:x.id,node:x.pos})),steps,cPlayer().id,n=>cAutoMove(n));
 $('croll').disabled=!can||g.rolled||g.acted;$('cpass').hidden=true;
 $('csuggest').disabled=!can||!g.entered||g.acted;$('caccuse').disabled=!can||g.acted;$('cend').disabled=!can;
 $('cwatch-controls').hidden=!g.watch;$('cplay').textContent=g.running?'Pausar':'Assistir';$('cplay').disabled=g.finished;$('cstep').disabled=g.finished||g.running||g.busy;
 $('cevent').textContent=g.event;cSidebar();
}
function cSidebar(){let g=classic;if(!g)return;let p=g.watch?g.players.find(x=>x.id===g.view):g.players[0];
 document.querySelectorAll('[data-ctab]').forEach(b=>b.classList.toggle('active',b.dataset.ctab===ctab));
 let h='';if(ctab==='log'){h='<div class="classic-log">'+g.log.map(l=>'<div class="logitem"><small>RODADA '+l.r+'</small>'+l.s+'</div>').join('')+'</div>'}
 else if(!p){h='<p class="muted">As informações privadas ficam ocultas na visão pública. Selecione o ponto de vista de um agente para acompanhar suas deduções.</p>'}
 else if(ctab==='cards'){h='<p class="muted">Cartas privadas de '+agents[p.id].s+' — não fazem parte do envelope.</p><div class="cardlist">'+p.hand.map(c=>'<div class="evidence-card">'+cluePictures(c.n)+'<div><small>'+types[c.t]+'</small><b>'+c.n+'</b></div></div>').join('')+'</div>'}
 else{h='<p class="muted">✓ descartado por carta ou dedução · ★ hipótese pessoal.</p>'+g.gs.map((a,t)=>'<div class="notes-group"><h4>'+types[t].toUpperCase()+'</h4>'+a.map((n,i)=>{let k=cKey(t,i),known=p.known.has(k);return '<div class="note '+(known?'known':'')+'"><span>'+n+'</span><button data-cnote="'+k+'" '+(known||g.watch?'disabled':'')+'>'+(known?'✓':p.notes[k]||'?')+'</button></div>'}).join('')+'</div>').join('')}
 $('csidebar').innerHTML=h;$('csidebar').querySelectorAll('[data-cnote]').forEach(b=>b.onclick=()=>{let k=b.dataset.cnote;p.notes[k]=p.notes[k]==='★'?'✓':p.notes[k]==='✓'?'?':'★';cSidebar()});
}
document.querySelectorAll('[data-ctab]').forEach(b=>b.onclick=()=>{ctab=b.dataset.ctab;cSidebar()});
$('croll').onclick=()=>{if(cCanHuman()&&!classic.rolled){cRoll();cRender()}};

$('cangles').onclick=()=>showAngles(classic.map);
function cSelect(t,fixed){let g=classic;return '<label>'+types[t]+'</label><select id="cg'+t+'" '+(fixed!==undefined?'disabled':'')+'>'+g.gs[t].map((n,i)=>'<option value="'+i+'" '+(i===fixed?'selected':'')+'>'+n+(cPlayer().known.has(cKey(t,i))?' (descartado)':'')+'</option>').join('')+'</select>'}
function cOpenGuess(final){if(!cCanHuman()||classic.acted||(!final&&!classic.entered))return;let where=cRoom(cPawn(cPlayer().id).pos);modal('<h2>'+(final?'Acusação definitiva':'Levantar suspeita')+'</h2><p>'+(final?'Se errar, será eliminado da disputa, mas suas cartas continuam disponíveis para refutar.':'O local é aquele em que seu peão acaba de entrar.')+'</p>'+[0,1,2].map(t=>cSelect(t,!final&&t===2?where:undefined)).join('')+'<button class="primary" id="cconfirm">Confirmar</button>');$('cconfirm').onclick=async()=>{const guess=[0,1,2].map(t=>+$('cg'+t).value);$('modal').close();if(final){cAccuse(cPlayer(),guess);cRender();if(!classic.finished)cAdvance()}else{classic.busy=true;classic.acted=true;classic.remaining=0;cRender();await cSuggest(cPlayer(),guess);if(classic){classic.busy=false;cRender();let current=classic;if($('modal').open)afterWorldModal(()=>{if(classic===current&&!current.finished)cAdvance()});else cAdvance()}}}}
$('csuggest').onclick=()=>cOpenGuess(false);$('caccuse').onclick=()=>cOpenGuess(true);$('cend').onclick=()=>{if(cCanHuman())cAdvance()};
function cInfer(p,guess){guess.forEach((i,t)=>{if(!p.hand.some(c=>c.t===t&&c.i===i))classic.gs[t].forEach((_,j)=>{if(i!==j)p.known.add(cKey(t,j))})})}
async function cSuggest(p,guess){
 let g=classic,idx=g.players.indexOf(p);cPawn(guess[0]).pos=cZones[guess[2]];g.weaponAt[guess[1]]=guess[2];
 cLog(agents[p.id].s+' suspeita: '+guess.map((x,t)=>g.gs[t][x]).join(' · ')+'.');cRender();
 if(g.watch){await cWait(Math.min(650,+$('cspeed').value/2));if(classic!==g||g.finished)return;}
 let ref=null,card=null;
 for(let j=1;j<g.players.length;j++){let q=g.players[(idx+j)%g.players.length],matches=q.hand.filter(c=>guess[c.t]===c.i);if(!matches.length)continue;ref=q;
 if(!g.watch&&q===g.players[0]&&!q.out&&p!==q&&matches.length>1){
 card=await new Promise(resolve=>{modal('<h2>Mostre uma carta em segredo</h2><p>'+agents[p.id].s+' fez uma suspeita. Você possui '+matches.length+' cartas correspondentes. Escolha exatamente uma para mostrar.</p>'+matches.map((c,i)=>'<button data-c-ref="'+i+'" class="evidence-card" style="width:100%;margin:8px 0">'+c.n+'</button>').join(''),true);$('modalcontent').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('modal').close();resolve(matches[+b.dataset.cRef])})});
 }else card=pick(matches);break}
 if(classic!==g)return;
 if(ref){p.known.add(card.key);cLog(agents[ref.id].s+' refutou a suspeita de '+agents[p.id].s+' com uma carta secreta.');if(!g.watch&&p===g.players[0])modal('<h2>Uma pista foi revelada</h2><p>'+agents[ref.id].s+' mostrou somente a você:</p><div class="evidence-card"><i>'+icons[card.t]+'</i><div><small>'+types[card.t]+'</small><b>'+card.n+'</b></div></div><p class="muted">A carta foi riscada do seu caderno.</p>')}
 else{cInfer(p,guess);cLog('Ninguém pôde refutar a suspeita de '+agents[p.id].s+'.');if(!g.watch&&p===g.players[0])modal('<h2>Ninguém refutou</h2><p>As cartas que não estão na sua própria mão estão no envelope. O caderno foi atualizado.</p>')}
}
function cCandidates(p,t){return classic.gs[t].map((_,i)=>i).filter(i=>!p.known.has(cKey(t,i)))}
function cAccuse(p,guess){let g=classic;g.acted=true;if(guess.every((v,t)=>v===g.solution[t])){cLog(agents[p.id].s+' acertou a acusação definitiva!');cFinish(p)}else{p.out=true;cLog(agents[p.id].s+' errou a acusação e foi eliminado. Suas cartas continuam privadas para refutação.');if(g.players.every(x=>x.out))cFinish(null)}}
function cFinish(p){let g=classic;g.finished=true;g.running=false;clearTimeout(cTimer);g.event=p?agents[p.id].n+' resolveu o caso!':'Nenhum investigador resolveu o caso.';cRender();modal('<h2>'+g.event+'</h2><p>O envelope confidencial foi aberto.</p>'+g.solution.map((i,t)=>'<div class="evidence-card" style="margin-bottom:8px"><i>'+icons[t]+'</i><div><small>'+types[t]+'</small><b>'+g.gs[t][i]+'</b></div></div>').join('')+'<button id="cagain" class="primary">Nova partida</button>');$('cagain').onclick=()=>{$('modal').close();cExit()}}
function cPath(from,to,id){let q=[[from,[]]],seen=new Set([from]);while(q.length){let [pos,path]=q.shift();if(pos===to)return path;for(let n of cNeighbors(pos)){if(seen.has(n)||cBlocked(n,id))continue;seen.add(n);q.push([n,[...path,n]])}}return null}
function cChooseTarget(p){let pos=cPawn(p.id).pos;let targets=cCandidates(p,2).filter(i=>cZones[i]!==pos);if(!targets.length)targets=cZones.map((_,i)=>i).filter(i=>cZones[i]!==pos);return shuffle(targets).map(i=>({i,path:cPath(pos,cZones[i],p.id)})).filter(x=>x.path&&x.path.length).sort((a,b)=>a.path.length-b.path.length)[0]}
async function cBotTurn(){
 let g=classic;if(!g||g.finished||g.busy)return;g.busy=true;cRender();let p=cPlayer();
 if([0,1,2].every(t=>cCandidates(p,t).length===1)){cAccuse(p,[0,1,2].map(t=>cCandidates(p,t)[0]));if(!g.finished){g.busy=false;cAdvance()}return}
 let target=cChooseTarget(p);
 {cRoll();cRender();await cWait(g.watch?Math.min(450,+$('cspeed').value/3):250);if(classic!==g||g.finished)return;
 if(target)for(let next of movementPath(worldNodes,cPawn(p.id).pos,target.path[0],g.die)){if(!cMove(next))break;cRender();await cWait(g.watch?Math.min(170,+$('cspeed').value/6):50);if(classic!==g||g.finished)return;if(!g.remaining)break}}
 if(g.entered){let guess=[pick(cCandidates(p,0)),pick(cCandidates(p,1)),cRoom(cPawn(p.id).pos)];await cSuggest(p,guess);if(classic!==g||g.finished)return;g.acted=true}
 if(!g.finished&&[0,1,2].every(t=>cCandidates(p,t).length===1))cAccuse(p,[0,1,2].map(t=>cCandidates(p,t)[0]));
 g.busy=false;if(!g.finished)cAdvance();
}
function cAdvance(){let g=classic;if(!g||g.finished)return;g.busy=false;g.remaining=0;if(g.timedOut){g.timedOut=false;g.turn=g.players.length-1}let prevRound=g.round,tries=0;do{g.turn=(g.turn+1)%g.players.length;if(g.turn===0)g.round++;tries++}while(g.players[g.turn].out&&tries<g.players.length);if(tries>=g.players.length&&g.players[g.turn].out){cFinish(null);return}if(g.round>g.maxRounds){g.round=g.maxRounds;cFinish(null);return}if(g.round!==prevRound)g.deadline=Date.now()+g.duration;cStartTurn();cRender();cSchedule()}
function cSchedule(){let g=classic;clearTimeout(cTimer);if(!g||g.finished||g.busy||(!g.watch&&g.turn===0))return;if(g.watch&&!g.running)return;cTimer=setTimeout(()=>{if(classic===g)cBotTurn()},g.watch?+$('cspeed').value:400)}
$('cplay').onclick=()=>{if(!classic||classic.finished)return;classic.running=!classic.running;cRender();cSchedule()};
$('cstep').onclick=()=>{if(classic&&!classic.running&&!classic.busy)cBotTurn()};
$('cspeed').onchange=cSchedule;
function cExit(){clearTimeout(cTimer);classic=null;$('classic').hidden=true;$('lobby').hidden=false;$('game').hidden=true;configBack()}
$('restart').onclick=()=>{if(!classic)return cOldRestart();modal('<h2>Abandonar esta partida?</h2><button id="cquit" class="primary">Voltar ao menu</button>');$('cquit').onclick=()=>{$('modal').close();cExit()}};
$('help').onclick=()=>{if(!classic&&$('mode').value==='infiltration')return cOldHelp();modal('<h2>Como jogar a dedução clássica</h2><ol><li>Três cartas secretas (suspeito, artefato e local) formam o envelope. As restantes são distribuídas. Todos os agentes são posicionados, inclusive os peões neutros.</li><li>Role o dado uma vez e toque na direção para caminhar automaticamente pelos caminhos entre as cidades selecionadas. Entrar em um local encerra o movimento; vários peões podem ocupar o mesmo local.</li><li>As passagens secretas ligam cidades selecionadas em extremidades opostas, ao custo de um passo do dado. Escolha o portal identificado pela letra para aparecer diretamente na cidade de destino; chegar à cidade encerra o movimento.</li><li>Ao entrar em um local, formule uma suspeita. O peão suspeito e a arma são levados até lá. Na ordem dos turnos, o primeiro jogador que possuir pelo menos uma carta correspondente deve mostrar uma, somente ao investigador.</li><li>As cartas mostradas são riscadas no caderno. Uma suspeita sem refutação confirma as cartas que não estão na sua mão.</li><li>Acuse quando souber a solução. Se acertar, vence; se errar, sai da disputa e suas cartas continuam disponíveis para refutação.</li></ol><p>No modo espectador, as IAs jogam automaticamente. Pause, avance um turno, ajuste a velocidade ou acompanhe as cartas de um agente.</p>')};
