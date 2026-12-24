'use strict';
let hunt=null,hInterval=null,hTab='hints';
const hOldStart=$('start').onclick,hOldHelp=$('help').onclick,hOldRestart=$('restart').onclick,hOldMode=$('mode').onchange;
const hModes=['hunt','huntwatch'],hIsMode=()=>hModes.includes($('mode').value),hNow=()=>Date.now();
const hDuration=300000,hCooldown=45000;
const hLive=()=>hunt.players.filter(p=>p.alive),hMe=()=>hunt.players[0],hKiller=()=>hunt.players.find(p=>p.killer),hCity=i=>MAPS[i].name;
const hWeaponNames=weapons.slice(),hName=p=>agents[p.id].n;
function hMode(){hOldMode();let m=$('mode').value,on=true;$('huntsetup').hidden=!on;$('huntrole').disabled=m==='huntwatch'||m==='watch'||m==='classic';$('huntrole').hidden=!hModes.includes(m);$('huntrole').previousElementSibling.hidden=!hModes.includes(m);$('mapselectbox').hidden=on;$('mapchooser').hidden=on;$('start').textContent=m==='huntwatch'?'Assistir à caçada':m==='hunt'?'Jogar agora':$('start').textContent;$('previewangles').hidden=on;$('maphero').classList.toggle('world-preview',on);
 if(on){$('maphero').style.backgroundImage='url(assets/board.webp)';$('maphero').innerHTML='';$('mapchapter').textContent='TABULEIRO COMPLETO';$('mapname').textContent='Os 13 territórios';$('mapbiome').textContent='Todos os cenários em uma única partida.';$('maphero').setAttribute('aria-label','Os treze cenários de A.E.G.I.S.')}else{$('maphero').innerHTML='';chooseMap(mapIndex)}
}
$('mode').onchange=hMode;hMode();
$('start').onclick=()=>{if(!hIsMode())return hOldStart();hNew($('mode').value==='huntwatch')};
function hTruth(kind,ids,text){return {kind,ids,text,false:false}}
function hNew(watch){eDismiss();
 clearInterval(hInterval);let count=Number($('huntcount').value)||5,ids=[selected,...shuffle(agents.map((_,i)=>i).filter(i=>i!==selected)).slice(0,count-1)];
 let role=watch?'random':$('huntrole').value,ki=role==='killer'?0:role==='detective'?1+rand(count-1):rand(count);
 const players=ids.map((id,i)=>({id,killer:i===ki,alive:true,city:null,node: worldStart,botTarget:null,botSteps:0,transit:null,ready:0,hints:[],seen:new Set(),lure:null}));
 hunt={players,killerId:ids[ki],weapon:rand(hWeaponNames.length),crimeCity:rand(MAPS.length),watch,phase:'briefing',round:1,deadline:0,dest:null,die:null,steps:0,card:false,log:[],event:'O crime aconteceu. O assassino está entre os participantes. Leia suas cartas iniciais antes de iniciar.',duration:config.minutes*60000,maxRounds:config.rounds,clues:[],fake:null,killReady:0,lastVote:null,meetingAt:0,verdict:null};
 hunt.claimed={};hunt.turn=0;hunt.turnReady=0;hunt.turnDeadline=0;hunt.startCity=null;hunt.marks=[];hunt.accused=false;$('hStartCity').innerHTML=dCityOptions();const evidence=evidenceCase(ids,hunt.killerId,hunt.weapon,hunt.crimeCity,agents.map(a=>a.n),hWeaponNames,MAPS.map(m=>m.name),shuffle,config.difficulty==='easy'?4:3);hunt.clues=evidence.reports;players.forEach((p,i)=>p.hints=evidence.hands[i]);
 $('lobby').hidden=true;$('game').hidden=true;$('classic').hidden=true;$('hunt').hidden=false;hTab='hints';hLog(hunt.event);if(missions[config.mission])hLog(missions[config.mission].text);
 wSetup();
 hRender();
}
function hNote(k,t){(hunt.history??=[]).push({r:hunt.round,k,t})}
function hShift(ms){const g=hunt;for(const k of ['deadline','killReady','turnReady','turnDeadline','meetingAt'])if(g[k])g[k]+=ms;g.players.forEach(p=>{if(p.ready)p.ready+=ms;if(p.transit)p.transit.until+=ms})}
function hLog(t){hunt.log.unshift({r:hunt.round,t});if(hunt.log.length>100)hunt.log.pop();hunt.event=t}
function hPrivate(p,t){if(!hunt.watch&&p===hMe())hunt.event=t}
function hCase(){const g=hunt;return caseCards(g.players.map(p=>p.id),g.killerId,g.weapon,g.crimeCity,agents.map(a=>a.n),hWeaponNames,MAPS.map(m=>m.name),shuffle)}
function hSkips(p){if(!p.skip)return false;p.skip=false;p.played=true;hLog(hName(p)+' perdeu a vez.');return true}
function hKillsLeft(){return Math.max(0,killCap(hunt.players.length)-(hunt.killsRound??0))}
function hRefresh(){
 const g=hunt,scenes=(g.scenes??[]),fresh=refreshCities(Object.keys(g.claimed).map(Number),scenes,hCase(),shuffle,MAPS.length);g.scenes=[];
 for(const f of fresh){g.clues[f.city]=f.cards;delete g.claimed[f.city]}
 if(fresh.length)hLog('Há pistas novas em '+fresh.map(f=>hCity(f.city)+(f.scene?' (cena do crime)':'')).join(', ')+'.');
}
function hUsePower(p,arg,now){
 const g=hunt,info=POWERS[p.id],who=hLive().find(x=>x.id===arg&&x!==p);
 if(p.powerUsed||!p.alive||p.transit||hCurrent()!==p||g.phase!=='explore'||info.k==='agent'&&!who||info.k==='city'&&(!MAPS[arg]||worldCities[arg]===p.node))return false;
 const fresh=pool=>shuffle(pool).find(c=>!p.hints.some(h=>h.text===c.text)&&!(c.kind==='exclude'&&c.ids[0]===p.id));let card=null,source=info.n;
 if(p.id===4)card=fresh(hCase().pool);if(p.id===10)card=fresh(hCase().pool.filter(c=>c.kind==='weaponExclude'));if(p.id===9){card=fresh(who.hints);source='Vigilância: carta de '+hName(who)}
 if([4,9,10].includes(p.id)&&!card){if(p===hMe())toast('Não há carta nova para receber.');return false}
 if(p.id===0){const s=Object.keys(g.secretClaims??{}).map(c=>hCity(+c));card={text:s.length?'O assassino investigou em segredo: '+s.join(', ')+'.':'O assassino não investigou nenhuma cidade em segredo até agora.'}}
 if(card)p.hints.push({...card,source,shared:true});
 if(p.id===1)p.extra=true;if(p.id===2)who.skip=true;if(p.id===5)who.guard=true;if(p.id===6)g.killReady=now+hRecharge();if(p.id===7)p.guard=true;if(p.id===8)p.six=true;
 p.powerUsed=true;const line=hName(p)+' usou '+info.n+(p.id===2?' em '+hName(who):'')+'.';hLog(line);hNote('power',line);sfx('power');
 if(p===hMe()&&!g.watch){if(card){hPrivate(p,card.text);modal('<h2>'+info.n+'</h2>'+illustratedClue(card.text,source)+'<p class="muted">A carta ficou guardada em Investigação.</p>')}else hPrivate(p,info.d)}
 if(p.id===3){p.node=worldCities[arg];p.city=arg;p.route=[];const open=hOpenClaims();if(p.killer){if(open.length)p.coverNode=worldCities[pick(open)];if(p.cover)p.cover.goal=undefined}hCollect(p,arg,true);hNextTurn(now)}
 return true;
}
function hBotPower(p,now){
 if(p.powerUsed||rand(4)||[6,7].includes(p.id)&&p.killer)return;const free=MAPS.map((_,i)=>i).filter(i=>!Object.hasOwn(hunt.claimed,i)&&worldCities[i]!==p.node);if(p.id===3&&!free.length)return;
 hUsePower(p,POWERS[p.id].k==='agent'?pick(hLive().filter(x=>x!==p)).id:POWERS[p.id].k==='city'?pick(free):null,now);
}
function hRecharge(){return config.difficulty==='easy'?60000:config.difficulty==='hard'?35000:hCooldown}
function hCurrent(){return hunt?.players[hunt.turn]}
function hCanMove(){return hunt&&!hunt.watch&&hunt.phase==='explore'&&hCurrent()===hMe()&&hMe().alive&&!hMe().transit&&!hunt.card}
// Cities the killer searched in disguise stay unmarked for everyone else until the meeting.
function hOpenClaims(){return Object.keys(hunt.claimed).map(Number).filter(c=>!hunt.secretClaims?.[c])}
function hPublicClaims(){return !hunt.watch&&hMe().killer?hunt.claimed:hOpenClaims()}
function hProtected(){return !!hunt&&hunt.phase==='explore'&&hunt.round===1&&hLive().some(p=>!p.played)}
function hCanKill(){return hunt&&!hProtected()&&hKillsLeft()>0&&!hunt.watch&&hunt.phase==='explore'&&hMe().alive&&hMe().killer&&!hMe().transit&&!hunt.card}
function hNextTurn(now){let g=hunt;if(g.phase!=='explore')return;const previous=hCurrent();if(previous){previous.played=true;if(previous.cover)previous.cover.stay=false;previous.route=[];previous.pauseAtGate=false;}if(previous?.extra&&previous.alive)previous.extra=false;else do{g.turn=(g.turn+1)%g.players.length}while(!hCurrent().alive||hSkips(hCurrent()));g.die=null;g.steps=0;g.visited=[];g.turnReady=now+700;g.turnDeadline=now+35000;hRender();if(!g.watch&&hCurrent()===hMe()){sfx('turn');$('worldViewport')?.mapCamera?.track(worldNodes[hMe().node])}}

function hStartRound(){
 let g=hunt;if(!g||!['briefing','between'].includes(g.phase))return;if($('modal').open)$('modal').close();
 let first=g.phase==='briefing';if(first&&!g.watch&&g.startCity===null){toast('Escolha uma cidade inicial.');return}let now=hNow();if(!first)hRefresh();g.killsRound=0;g.players.forEach(p=>{p.guard=false});g.phase='explore';g.deadline=now+g.duration;g.killReady=now+10000;g.fake=null;g.sabotage=null;g.alibi=false;g.dest=null;g.die=null;g.steps=0;g.visited=[];g.card=false;g.lastVote=null;g.turn=0;while(!hCurrent().alive||hSkips(hCurrent()))g.turn=(g.turn+1)%g.players.length;g.turnReady=now+700;g.turnDeadline=now+35000;
 g.players.forEach(p=>{p.transit=null;p.route=[];p.pauseAtGate=false;p.ready=now+rand(2000);p.lure=null;p.botTarget=null;p.botSteps=0;if(first){let c=p===hMe()&&!g.watch?g.startCity:rand(MAPS.length);p.node=worldCities[c];p.city=c;p.coverNode=p.node;hCollect(p,c)}});if(first)g.secretClaims={};
 hLog('Rodada '+g.round+' iniciada. '+config.minutes+' minuto(s) para investigar os territórios.');hRender();wFocus(smallScreen());$('hboard').scrollIntoView({block:'nearest',behavior:'smooth'});clearInterval(hInterval);hInterval=setInterval(hTick,120)
}
function hCollect(p,city,arrival=false){
 let g=hunt,fake=g.fake?.city===city?g.fake:null;
 if(Object.hasOwn(g.claimed,city)){if(!p.killer&&g.secretClaims)delete g.secretClaims[city];if(p===hMe()&&!g.watch)wCard([],city);return}
 g.claimed[city]=true;if(p.killer)(g.secretClaims??={})[city]=true;let cards=g.clues[city].map((c,i)=>fake&&i===fake.slot?fake:c);p.seen.add(city+":real");for(const c of cards){p.hints.push({...c,source:hCity(city)});}
 hPrivate(p,'Você chegou a '+hCity(city)+' e recebeu duas pistas.');if(p===hMe()&&!g.watch)wCard(cards,city)
}
function hPlant(p,target,plantCity){let g=hunt;if(!p.alive||!p.killer||p.transit||p.city===null||g.fake||!g.players.some(x=>x.id===target&&x!==p)||Object.hasOwn(g.claimed,plantCity)||!MAPS[plantCity]||g.phase!=='explore')return false;g.fake={...hCase().lie(plantCity,target),round:g.round};hNote('fake',hName(p)+' plantou uma pista falsa em '+hCity(plantCity)+' para incriminar '+agents[target].n+'.');hPrivate(p,'Pista falsa plantada em '+hCity(plantCity)+' para incriminar '+agents[target].n+'.');return true}
function hEliminate(p,victim,now,weapon=rand(weapons.length)){
 let g=hunt;if(hProtected()||hKillsLeft()<1||g.phase!=='explore'||!p.killer||!p.alive||p.transit||!victim.alive||victim.killer||victim.transit||p.city===null||p.city!==victim.city||now<g.killReady)return false;
 if(!Number.isInteger(weapon)||weapon<0||weapon>=weapons.length)return false;if(victim.guard){victim.guard=false;g.killReady=now+hRecharge();const line='Uma proteção salvou '+hName(victim)+' em '+hCity(p.city)+'!';hLog(line);hNote('shield',line);if(!g.watch)toast(line);return true}g.killsRound=(g.killsRound??0)+1;(g.scenes??=[]).push({city:p.city,victim:victim.id});victim.alive=false;if(victim===hMe()){g.card=false;if($('worldClue'))$('worldClue').hidden=true}victim.eliminationWeapon=weapon;victim.eliminatedCity=p.city;victim.transit=null;hNote('kill',hName(p)+' eliminou '+hName(victim)+' em '+hCity(p.city)+' com '+weapons[weapon]+'.');g.killReady=now+hRecharge();hLog(hName(victim)+' foi eliminado em '+hCity(p.city)+'. O assassino não foi identificado.');
 if(hLive().filter(x=>!x.killer).length<=1)hFinish(false,'O assassino deixou apenas um investigador vivo.');else if(hCurrent()===victim)hNextTurn(now);eAnnounce(victim.id,victim.eliminatedCity);return true
}
function hBotDestination(p){
 let g=hunt;
 if(p.killer){
  const occupied=hLive().filter(x=>!x.killer&&!x.transit&&x.city!==null&&x.city!==p.city);
  if(occupied.length&&Math.random()<.8)return pick(occupied).city;
 }
 const places=MAPS.map((_,i)=>i).filter(i=>i!==p.city);let unseen=places.filter(i=>!Object.hasOwn(g.claimed,i));const pool=unseen.length?unseen:places,profile=[1.35,.2,1.9,.45,1.1,1.6,.65,.8,.3,1.45,1.2][p.id]??1;
 return pool.map(i=>({i,score:Math.random()*(p.id===1||p.id===3?7:3)-wPath(p.node,worldCities[i]).length*profile+(p.id===4&&g.clues[i].some(c=>c.kind==='possible')?2:0)})).sort((a,b)=>b.score-a.score)[0]?.i??pick(places)
}
function hTickAt(now){
 let g=hunt;if(!g||g.phase!=='explore')return;
 if(now>=g.deadline){hMeeting(now);return}
 for(const p of hLive()){if(p.transit&&now>=p.transit.until)wLand(p,now)}
 // Only the killer can inspect potential targets, and other agents never see the killer's location.
 let k=hKiller();if((g.watch||k!==hMe())&&k.city!==null&&!k.transit){
   if(!g.fake&&Math.random()<.009){let available=MAPS.map((_,i)=>i).filter(i=>!Object.hasOwn(g.claimed,i));if(available.length){let site=pick(available);hPlant(k,pick(hLive().filter(x=>!x.killer)).id,site)}}
   let victims=hLive().filter(p=>!p.killer&&p.city===k.city&&!p.transit);
   if(victims.length&&now>=g.killReady)hEliminate(k,pick(victims),now);
   if(g.phase!=='explore')return
 }
 let active=hCurrent();if(!active?.alive)return;if(active.transit)return;if((g.watch||active!==hMe())&&now>=g.turnReady){if(g.die===null)hBotPower(active,now);if(hCurrent()===active&&g.phase==='explore'&&now>=g.turnReady)wBotMove(active,now)}else if(active===hMe()&&!g.card&&now>=g.turnDeadline){hNextTurn(now)}
}
function hTick(){if(!hunt)return;let g=hunt,now=hNow();if(g.fast&&(g.watch||!hMe().alive))hShift(-600);hTickAt(now);
 if(g.phase==='meeting'&&(g.watch||!hMe().alive)&&now>=g.meetingAt+6500)hVote(null,null);
 if(g.phase==='between'&&(g.watch||!hMe().alive)&&now>=g.meetingAt+12000)hStartRound();
 if(!g.lastRender||now-g.lastRender>=450){g.lastRender=now;hRender()}else wUpdate()
}
function hWeaponOptions(){$('hweapon').innerHTML='<option value="">Não sei</option>'+hWeaponNames.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')}
function hMeeting(now){let g=hunt;if(g.phase!=='explore')return;g.phase='meeting';g.meetingAt=now;g.secretClaims={};g.players.forEach(p=>{p.transit=null;p.route=[];p.pauseAtGate=false;p.city=worldNodes[p.node].city});g.dest=null;g.steps=0;g.card=false;if($('worldClue'))$('worldClue').hidden=true;hLog('Tempo encerrado! Reunião de emergência. Os sobreviventes devem votar em um suspeito.');sfx('meeting');
 g.talk=shuffle(hLive().filter(p=>g.watch||p!==hMe())).map(p=>({id:p.id,t:botLine(agents.map(a=>a.n),MAPS.map(m=>m.name),p.id,p.hints,hLive().map(x=>x.id),p.killer,rand)}));
 hWeaponOptions();
 hRender()
}
function hScores(p){
 let candidates=hLive().filter(x=>x!==p);let score=new Map(candidates.map(x=>[x.id,0]));
 for(const hint of p.hints){if(hint.kind==='exclude')hint.ids.forEach(i=>{if(score.has(i))score.set(i,score.get(i)-4)});if(hint.kind==='possible')for(const x of candidates)score.set(x.id,score.get(x.id)+(hint.ids.includes(x.id)?1:-2))}
 return score
}
function hBotVote(p){
 let others=hLive().filter(x=>x!==p);if(p.killer){let detectives=others.filter(x=>!x.killer);return pick(detectives).id}
 let score=hScores(p);return others.map(x=>({id:x.id,score:(score.get(x.id)||0)*(p.id===4||p.id===5?2:1)+Math.random()*(p.id===1||p.id===3?5:1)})).sort((a,b)=>b.score-a.score)[0]?.id??null
}
function hVote(vote,weapon){
 let g=hunt;if(!g||g.phase!=='meeting')return;let tally={},votes=[];
 for(let p of hLive()){let v=(!g.watch&&p===hMe())?vote:hBotVote(p);if(v===p.id||!hLive().some(x=>x.id===v))v=null;if(v!==null)tally[v]=(tally[v]||0)+1;votes.push({p:p.id,v})}
 let rank=Object.entries(tally).sort((a,b)=>b[1]-a[1]),top=rank.length&&rank[0][1]>hLive().length/2?+rank[0][0]:null;
 let summary=votes.map(x=>agents[x.p].s+': '+(x.v===null?'abstenção':agents[x.v].s)).join(' · ');
 g.lastVote={summary,top,round:g.round,votes:votes.map(x=>({p:x.p,v:x.v})),correct:top===g.killerId};hNote('vote',top===null?'A votação terminou sem ninguém apontado.':agents[top].n+' foi o mais votado.');const reveal=g.lastVote;if(!g.watch&&weapon!==null&&weapon!==''&&weapon!==undefined)g.weaponGuess=Number(weapon);hLog('Votação: '+summary+'.');
 if(top===g.killerId){hFinish(true,'Mais da metade da mesa votou no assassino.',reveal);return}
 if(g.round>=g.maxRounds){hFinish(false,'O assassino permaneceu oculto até o fim das rodadas.',reveal);return}
 if(top!==null){const wrong=g.players.find(x=>x.id===top);if(wrong)wrong.skip=true}
 g.phase='between';g.meetingAt=hNow();g.round++;g.fake=null;
 hLog(top===null?'Ninguém teve mais da metade dos votos. O assassino continua ativo.':agents[top].n+' era inocente e perde o próximo turno. O assassino continua ativo.');hRender();voteReveal(reveal)
}
function hFinish(detectives,reason,reveal){let g=hunt;g.phase='finished';if(typeof hForget==='function')hForget();g.card=false;if($('worldClue'))$('worldClue').hidden=true;g.verdict=detectives;clearInterval(hInterval);hLog((detectives?'Investigadores venceram! ':'O assassino venceu! ')+reason+' O criminoso era '+agents[g.killerId].n+'; arma: '+hWeaponNames[g.weapon]+'; local do crime original: '+hCity(g.crimeCity)+'.');hRender();const me=hMe(),show=()=>{if(hunt!==g)return;const role=g.watch?'watch':me.killer?'killer':'detective';sfx(endingFor(role,detectives,me.alive)[1]);modal(endingHtml(role,detectives,me.alive,reason,{killer:g.killerId,weapon:hWeaponNames[g.weapon],city:hCity(g.crimeCity),history:g.history,guess:g.weaponGuess===undefined||me.killer?'':'Seu palpite de arma: '+hWeaponNames[g.weaponGuess]+(g.weaponGuess===g.weapon?' (certo!)':' (errado)')})+'<button id="hagain" class="primary">Nova partida</button>');$('hagain').onclick=()=>{$('modal').close();hExit()}};if(reveal)voteReveal(reveal,show);else show()}
function hRender(){
 let g=hunt;if(!g)return;let p=hMe(),seconds=g.phase==='explore'?Math.max(0,Math.ceil((g.deadline-hNow())/1000)):g.phase==='briefing'||g.phase==='between'?g.duration/1000:0;
 $('hround').textContent=g.round+'/'+g.maxRounds;$('hclock').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');$('hclock').classList.toggle('urgent',g.phase==='explore'&&seconds<=30);
 $('hliving').textContent=hLive().length+'/'+g.players.length;$('hphase').textContent=hProtected()?'Proteção inicial · ninguém pode ser eliminado':{briefing:'Preparação · cartas iniciais',explore:'Investigação por turnos',meeting:'Reunião e votação',between:'Aguardando nova rodada',finished:'Partida encerrada'}[g.phase];
 $('hparty').innerHTML=g.players.map(a=>'<div class="party-item '+(!a.alive?'out':'')+'">'+portrait(a.id)+'<div><b>'+hName(a)+(a===p&&!g.watch?' · Você':'')+'</b><small>'+(a.alive?'Ativo':'Eliminado'+(a.eliminatedCity!==undefined?' em '+hCity(a.eliminatedCity):''))+'</small></div></div>').join('');
 $('hrolebox').className='hunt-role '+(!g.watch&&p.killer?'killer':'');$('hrolebox').innerHTML=g.watch?'<b>Modo espectador</b><small>Identidades ocultas até a conclusão.</small>':!p.alive?'<b>Você foi eliminado</b><small>Assista aos sobreviventes.</small>':p.killer?'<b>Você é o assassino</b><small>Arma do crime original: '+hWeaponNames[g.weapon]+'. Os outros veem um disfarce seu no mapa, nunca sua posição real.</small>':'<b>Você é investigador</b><small>Descubra o assassino, a arma e o local.</small>';
 $('hintro').hidden=g.phase!=='briefing';if(g.phase==='briefing')$('hbrief').innerHTML=g.watch?'<p class="muted">Cada agente recebeu 3 pistas privadas.</p>':p.hints.filter(h=>h.source.startsWith('Carta inicial')).map(x=>illustratedClue(x.text,x.source)).join('');$('hmeeting').hidden=g.phase!=='meeting';$('hnext').hidden=g.phase!=='between'||g.watch||!p.alive;
 $('hlocation').textContent=g.watch?'Modo espectador':p.transit?'Em movimento':p.city===null?'Na estrada':hCity(p.city);
 const can=hCanMove();wUpdate();
 $('hStartChoice').hidden=g.watch;$('hstart').disabled=g.phase==='briefing'&&!g.watch&&g.startCity===null;
 $('hStartPreview').textContent=g.startCity===null?'Toque na cidade no mapa ou selecione na lista.':'Você começará em '+hCity(g.startCity)+'.';
 $('hNotebook').hidden=g.watch;$('hAccuse').hidden=g.watch||p.killer;$('hAccuse').disabled=!can||g.accused;
 if(g.phase==='briefing'&&!g.watch){$('worldTiles').querySelectorAll('[data-node]').forEach(b=>{let c=worldNodes[+b.dataset.node].city;b.disabled=c===null;b.classList.toggle('start-target',c!==null);b.classList.toggle('start-selected',c!==null&&c===g.startCity)})}else{$('worldTiles').querySelectorAll('.start-target,.start-selected').forEach(b=>b.classList.remove('start-target','start-selected'))}

 $('hdie').textContent=hCurrent()===p&&!g.watch?(g.die||'?'):'—';$('htravel').textContent=!p.alive?'Você está observando':hCurrent()!==p||g.watch?'Vez de '+agents[hCurrent()?.id??p.id].s:p.transit?'Caminhando…':g.steps>0?g.steps+' '+(g.steps===1?'passo disponível':'passos disponíveis'):'Sua vez · role o dado';
 $('hFast').hidden=!(g.watch||!p.alive)||g.phase!=='explore';$('hFast').textContent=g.fast?'Velocidade normal':'Acelerar ⏩';
 $('hdetail').textContent=hCurrent()!==p||g.watch?'Aguarde a volta dos outros jogadores.':p.transit?'Percorrendo o caminho automaticamente.':g.die!==null?'Selecione a direção azul ou a entrada dourada. O personagem para nas bifurcações.':'Uma rolagem por turno. Entrar na cidade encerra a vez.';
 $('hroll').disabled=!can||g.die!==null||g.card;$('hroll').hidden=g.watch||!p.alive;
 $('hendsteps').hidden=g.watch||!p.alive;$('hendsteps').disabled=!can||g.die===null||g.card;
 $('hkilleractions').hidden=g.watch||!p.killer||!p.alive||g.phase!=='explore';$('hfalse').disabled=!can||p.city===null||!!g.fake||Object.keys(g.claimed).length===MAPS.length;$('hSabotage').disabled=!can||!!g.sabotage||config.difficulty==='easy';$('hAlibi').disabled=!can||!!g.alibi||config.difficulty==='easy';
 $('hkill').disabled=!hCanKill()||p.city===null||hNow()<g.killReady||!hLive().some(x=>!x.killer&&!x.transit&&x.city===p.city);
 $('hkill').textContent=!hProtected()&&hKillsLeft()<1?'Limite da rodada atingido':hProtected()?'Proteção inicial':hNow()<g.killReady?'Eliminar · '+Math.ceil((g.killReady-hNow())/1000)+'s':'Eliminar personagem';
 if(g.phase==='meeting'){$('hMeetingVictims').innerHTML=meetingVictims(g.players.filter(x=>!x.alive).map(x=>({id:x.id,city:x.eliminatedCity})));$('hmeetingtext').textContent=g.watch||!p.alive?'A IA está analisando as pistas e votará automaticamente.':'Ouça a mesa, toque em quem você suspeita e confirme o voto.';
 councilTable($('hvotes'),{key:g.round+':'+g.meetingAt,me:g.watch?null:p.id,canVote:!g.watch&&p.alive,seats:g.players.map(x=>({id:x.id,dead:!x.alive,city:x.eliminatedCity})),talk:(g.talk??[]).slice(0,1+Math.floor((hNow()-g.meetingAt)/2600)),vote:id=>hVote(id,$('hweapon').value)});$('hskip').hidden=g.watch||!p.alive;$('hweapon').disabled=g.watch||!p.alive}
 $('hevent').textContent=g.event;hSidebar();hudSync('hunt',g.phase,g.log.length)
}
function hSidebar(){let g=hunt;if(!g)return;let p=hMe();document.querySelectorAll('[data-htab]').forEach(b=>b.classList.toggle('active',b.dataset.htab===hTab));
 if(hTab==='notebook'&&!g.watch){let key=JSON.stringify([g.marks,p.hints.length,g.players.map(x=>x.id)]);if($('hsidebar').dataset.noteKey!==key){$('hsidebar').dataset.noteKey=key;$('hsidebar').innerHTML=dNotesHtml(g.players.map(x=>x.id),g.marks,[...p.seen].map(x=>+x.split(':')[0]),p.killer?null:p.id);dBind($('hsidebar'),g.marks,()=>{$('hsidebar').dataset.noteKey=JSON.stringify([g.marks,p.hints.length,g.players.map(x=>x.id)])})}return}$('hsidebar').dataset.noteKey='';if(hTab==='log'){$('hsidebar').innerHTML='<div class="classic-log">'+g.log.map(x=>illustratedClue(x.t,'RODADA '+x.r)).join('')+'</div>';return}
 if(g.watch){$('hsidebar').innerHTML='<p class="muted">As dicas e localizações são privadas. Acompanhe os acontecimentos no registro.</p>';return}
 $('hsidebar').innerHTML='<p class="muted">Suas dicas privadas · '+p.hints.length+' recebidas. Uma pista encontrada pode ser falsa.</p>'+[...p.hints].reverse().map(x=>illustratedClue(x.text,x.source)).join('')
}
document.querySelectorAll('[data-htab]').forEach(b=>b.onclick=()=>{hTab=b.dataset.htab;hSidebar()});
function hChooseStart(c){if(!hunt||hunt.phase!=='briefing'||hunt.watch)return;hunt.startCity=c;$('hStartCity').value=c===null?'':String(c);if(c!==null){hMe().node=worldCities[c];hMe().city=c;}hRender()}
$('hStartCity').onchange=()=>hChooseStart($('hStartCity').value===''?null:+$('hStartCity').value);
$('hNotebook').onclick=()=>{if(hunt&&!hunt.watch)dOpenNotes(hunt.players.map(x=>x.id),hunt.marks,[...hMe().seen].map(x=>+x.split(':')[0]),()=>{},hMe().killer?null:hMe().id)};
$('hAccuse').onclick=()=>{if(!hCanMove()||hunt.accused||hMe().killer)return;dAccusation(hLive().filter(x=>x!==hMe()).map(x=>x.id),hunt.marks,(suspect,weapon,city)=>{if(!hCanMove()||hunt.accused)return;hunt.accused=true;hunt.weaponGuess=weapon;hNote('accuse','Você acusou '+agents[suspect].n+', com '+weapons[weapon]+', em '+hCity(city)+'.');if(suspect===hunt.killerId&&weapon===hunt.weapon&&city===hunt.crimeCity)hFinish(true,'Você identificou corretamente o assassino, a arma e o local do crime.');else{hNextTurn(hNow());hPrivate(hMe(),'Acusação incorreta. Você não pode fazer outra acusação final, mas ainda pode investigar e votar.');hRender();toast('Acusação incorreta.')}},'Se errar, você perde o turno e os passos restantes e não poderá acusar novamente, mas ainda pode votar.');};
$('hstart').onclick=hStartRound;$('hnext').onclick=hStartRound;$('hskip').onclick=()=>hVote(null,$('hweapon').value);
$('hroll').onclick=()=>{if(!hCanMove()||hunt.die!==null||hunt.card)return;let g=hunt;g.die=hMe().six?6:1+rand(6);hMe().six=false;g.steps=g.die;const die=$('hdie');die.classList.remove('rolling');void die.offsetWidth;die.classList.add('rolling');sfx('dice');hPrivate(hMe(),'Você tirou '+g.die+'. Escolha a direção. O personagem caminha até a próxima escolha; você decide nas esquinas.');hRender()};
$('hendsteps').onclick=()=>{if(hCanMove()&&!hunt.card&&hunt.die!==null)hNextTurn(hNow())};
$('hfalse').onclick=()=>{if(!hCanMove()||!hMe().killer)return;fakeReportDialog(Object.keys(hunt.claimed).map(Number),hLive().filter(x=>x!==hMe()).map(x=>x.id),(site,target)=>{if(hPlant(hMe(),target,site))hRender()})};
$('hkill').onclick=()=>{if(!hCanKill())return;let victims=hLive().filter(x=>!x.killer&&!x.transit&&x.city===hMe().city);if(!victims.length)return;modal('<h2>Eliminar personagem</h2><p>Escolha qualquer arma, independentemente de quem ela pertence, e um investigador presente nesta cidade. O crime original continua com sua arma secreta.</p><label for="hKillWeapon">Arma desta eliminação</label><select id="hKillWeapon">'+freeWeaponOptions()+'</select><div class="vote-grid">'+victims.map(x=>'<button data-hkill="'+x.id+'">'+portrait(x.id)+agents[x.id].s+'</button>').join('')+'</div>');$('modalcontent').querySelectorAll('[data-hkill]').forEach(b=>b.onclick=()=>{let weapon=+$('hKillWeapon').value;$('modal').close();if(hEliminate(hMe(),hunt.players.find(x=>x.id===+b.dataset.hkill),hNow(),weapon)){if(hunt.phase!=='finished')hPrivate(hMe(),'Eliminação registrada com '+weapons[weapon]+'. Sua identidade e arma permanecem ocultas.');hRender()}})};
function hExit(){if(typeof hSave==='function')hSave();eDismiss();clearInterval(hInterval);hunt=null;$('hunt').hidden=true;$('lobby').hidden=false;configBack()}
$('restart').onclick=()=>{if(!hunt)return hOldRestart();modal('<h2>Voltar ao menu?</h2><p>A partida fica salva neste aparelho.</p><button id="hquit" class="primary">Voltar ao menu</button>');$('hquit').onclick=()=>{$('modal').close();hExit()}};
$('help').onclick=()=>{if(!hunt&&!hIsMode())return hOldHelp();rulesDialog(false)};
$('hSabotage').onclick=()=>{if(!hCanMove()||!hMe().killer||hunt.sabotage)return;sabotageDialog(hLive().map(p=>p.node),id=>{if(!hCanMove()||hunt.sabotage||!safeSabotageNodes(worldNodes,hLive().map(p=>p.node)).includes(id))return;hunt.sabotage={node:id};hNote('block','Você bloqueou uma passagem.');hLog('Passagem bloqueada até a próxima rodada.');hRender()})};
$('hAlibi').onclick=()=>{if(!hCanMove()||!hMe().killer||hunt.alibi)return;alibiDialog(hLive().map(p=>p.id),({char,city})=>{if(!hCanMove()||hunt.alibi)return;hunt.alibi=true;hNote('rumor','Você espalhou que '+agents[char].n+' foi visto em '+hCity(city)+'.');hLog('Relato não confirmado: '+agents[char].n+' foi visto em '+hCity(city)+'.');hRender()})};

$('hFast').onclick=()=>{if(hunt){hunt.fast=!hunt.fast;hRender()}};
