'use strict';
// Presentation layer only: game rules and private/public state remain in existing engines.
const HUD={};
const hudEl=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
function hudMove(parent,...nodes){for(const n of nodes)if(n)parent.append(n)}
function hudToggle(h,open){h.drawer.hidden=!open;h.toggle.setAttribute('aria-expanded',String(open));h.toggle.classList.toggle('is-open',open);if(open)h.toggle.classList.remove('has-news')}
function hudTab(h,tab){for(const b of h.tabButtons)b.setAttribute('aria-selected',String(b.dataset.hudTab===tab));for(const [k,p] of Object.entries(h.panes))p.hidden=k!==tab}
// One flowing dock holds every bottom control: pieces can wrap, never overlap.
function hudDock(root,control,actions,event){
 let d=root.querySelector(':scope>.hud-dock');
 if(!d){d=hudEl('div','hud-dock','<div class="hud-dock-mid"><div class="hud-dock-guide"></div><div class="hud-dock-tools"></div></div><div class="hud-dock-bar"></div>');root.append(d)}
 const bar=d.querySelector('.hud-dock-bar');if(control)bar.append(control);if(actions)bar.append(actions);if(event)bar.querySelector('.hud-control')?.after(event);return d;
}
// Phones: use the whole screen. Rotation is only locked when the player asks for it.
async function goFull(rotate=false){
 const out=document.fullscreenElement;
 try{if(out&&rotate&&!screen.orientation?.type?.startsWith('portrait')){await document.exitFullscreen();return}
  if(!out)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{if(rotate)toast('Seu navegador não abre em tela cheia. Vire o celular deitado para ver o mapa inteiro.');return}
 if(rotate)try{await screen.orientation.lock('landscape')}catch{toast('Vire o celular deitado para ver o mapa inteiro.')}
}
const onPhone=()=>matchMedia('(max-width:750px),(max-height:500px)').matches&&matchMedia('(pointer:coarse)').matches;
function hudTop(root,top){const w=hudEl('div','hud-head'),status=hudEl('div','hud-status');w.append(top,status);root.append(w);return status}
function hudDockTools(root,board){
 const tools=board.querySelector('.world-tools');if(!tools)return;
 const d=hudDock(root);d.querySelector('.hud-dock-tools').replaceChildren(tools);tools.append(soundButton());paintSound();d.querySelector('.direction-guide')?.remove();
}
function hudSetup(mode){
 const offline=mode==='hunt',s=$(mode),root=offline?s:$('oPlay'),prefix=offline?'h':'o';
 const oldHeader=root.querySelector('.board-header'),oldPanel=offline?root.querySelector('.hunt-side'):root.querySelector('.online-layout aside'),oldEvidence=offline?root.querySelector('.hunt-layout>.evidence'):null,oldLog=offline?null:$('oLog').parentElement;
 const top=hudEl('div','hud-top');
 const nav=hudEl('div','hud-nav');
 const exit=hudEl('button','hud-icon','Menu');exit.onclick=()=>offline?$('restart').click():$('oBack').click();nav.append(exit);
 const rules=hudEl('button','hud-icon hud-rules','<span>Regras</span>');rules.setAttribute('aria-label','Regras');rules.onclick=()=>$('help').click();nav.append(rules);
 const full=hudEl('button','hud-icon hud-full','⛶');full.setAttribute('aria-label','Alternar tela cheia');full.title='Tela cheia';full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('O mapa já ocupa a área disponível do navegador.')}catch{toast('Seu navegador não permite o modo tela cheia.')}};nav.append(full);
 const time=hudEl('div','hud-clock');time.innerHTML='<small>REUNIÃO</small>';hudMove(time,$(offline?'hclock':'oTime'));
 const meta=hudEl('div','hud-meta');meta.append(hudEl('small','','Rodada'));hudMove(meta,$(offline?'hround':'oRound'));if(offline){meta.append(hudEl('small','','Vivos'));hudMove(meta,$('hliving'))}else{hudMove(meta,$('oTurn'),$('oTurnTime'))}
 const toggle=hudEl('button','hud-icon hud-drawer-toggle','<span aria-hidden="true">☰</span><span>Investigação</span>');toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',prefix+'HudDrawer');
 hudMove(top,nav,time,meta,toggle);const shield=hudEl('b','hud-shield','🛡 Proteção inicial');shield.title='Ninguém pode ser eliminado até todos jogarem uma vez.';shield.hidden=true;hudTop(root,top).append(shield);
 const drawer=hudEl('aside','hud-drawer');drawer.id=prefix+'HudDrawer';drawer.hidden=true;drawer.setAttribute('aria-label','Painel de investigação');
 const drawerHead=hudEl('div','hud-drawer-head','<h2>Investigação</h2>');const close=hudEl('button','hud-icon','×');close.setAttribute('aria-label','Fechar investigação');drawerHead.append(close);drawer.append(drawerHead);
 const tabbar=hudEl('div','hud-tabs');tabbar.setAttribute('role','tablist');
 const panes={};const tabButtons=[];
 for(const [key,label] of [['news','Notícias'],['cards','Cartas'],['notes','Caderno'],['team','Agentes']]){
  const b=hudEl('button','',label);b.dataset.hudTab=key;b.setAttribute('role','tab');b.setAttribute('aria-controls',prefix+'Hud-'+key);tabbar.append(b);tabButtons.push(b);
  const pane=hudEl('section','hud-pane');pane.id=prefix+'Hud-'+key;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-label',label);panes[key]=pane;
 }
 drawer.append(tabbar);const scroller=hudEl('div','hud-drawer-scroll');Object.values(panes).forEach(p=>scroller.append(p));drawer.append(scroller);root.append(drawer);
 const h={root,drawer,toggle,panes,tabButtons,phase:null,newsCount:0,mode};HUD[mode]=h;
 toggle.onclick=()=>hudToggle(h,drawer.hidden);close.onclick=()=>hudToggle(h,false);
 if(offline){
  const tabs=oldEvidence.querySelector('.tabs');tabs.hidden=true;
  const sidebar=$('hsidebar');
  for(const [key,legacy] of [['news','log'],['cards','hints'],['notes','notebook']]){const b=tabButtons.find(b=>b.dataset.hudTab===key);b.onclick=()=>{hudTab(h,key);panes[key].append(sidebar);tabs.querySelector('[data-htab="'+legacy+'"]').click()}}
  tabButtons[3].onclick=()=>hudTab(h,'team');
  hudMove(panes.team,$('hrolebox'),$('hparty'));
  hudMove(panes.notes,$('hNotebook'),$('hAccuse'));
  hudMove(panes.team,$('hkilleractions'));
 }else{
  hudMove(panes.news,$('oLog'));hudMove(panes.cards,$('oHints'));hudMove(panes.notes,$('oNotebook'),$('oAccuse'));hudMove(panes.team,$('oRole'),$('oPeople'),$('oSecretActions'));
  for(const b of tabButtons)b.onclick=()=>hudTab(h,b.dataset.hudTab);
  const room=hudEl('p','hud-room','Código da sala: ');room.append($('oSmallCode'));panes.team.append(room)
 }
 const exchange=hudEl("button","primary","Trocar pista");exchange.onclick=()=>cardExchangeDialog(mode);panes.team.prepend(exchange);h.exchange=exchange;const meetingExchange=hudEl("button","secondary","Trocar pista");meetingExchange.onclick=()=>cardExchangeDialog(mode);$(offline?"hmeeting":"oMeeting").append(meetingExchange);h.meetingExchange=meetingExchange;
 tabButtons[0].click();
 const briefing=hudEl('div','hud-brief');briefing.hidden=true;const heading=hudEl('h2','','Prepare sua investigação');const role=hudEl('p','hud-role-preview');briefing.append(heading,role);hudMove(briefing,$(offline?'hintro':'oReadyBox'));root.append(briefing);h.brief=briefing;h.role=role;
 const control=hudEl('div','hud-control');
 const location=hudEl('div','hud-location');hudMove(location,$(offline?'hlocation':'oLocation'));
 const line=hudEl('div','hud-control-line');const roll=$(offline?'hroll':'oRoll'),die=$(offline?'hdie':'oDie');roll.textContent='';roll.classList.add('hud-roll');if(!offline)roll.addEventListener('click',()=>{die.classList.remove('rolling');void die.offsetWidth;die.classList.add('rolling')});const label=hudEl('span','','Rolar dado');hudMove(roll,die,label);hudMove(line,roll,$(offline?'hendsteps':'oEnd'),offline?$('hFast'):null);
 const step=hudEl('div','hud-steps');hudMove(step,$(offline?'htravel':'oMoveText'),$(offline?'hdetail':'oMoveSub'));
 control.append(location,line,step);h.shield=shield;h.control=control;
 const event=hudEl('div','hud-event');hudMove(event,$(offline?'hevent':'oMessage'));
 if(!offline){const focus=$('oFocus');focus.textContent='◎';focus.title='Meu personagem';focus.setAttribute('aria-label','Ir para meu personagem');$('oFit').textContent='⤢';$('oFit').title='Mapa inteiro';root.querySelector('#oBoard .world-tools').append(focus)}
 const extra=hudEl('div','hud-actions');const n=hudEl('button','hud-icon','Acusar');n.onclick=()=>$((offline?'h':'o')+'Accuse').click();const note=hudEl('button','hud-icon','Caderno');note.onclick=()=>{$((offline?'h':'o')+'Notebook').click()};const act=hudEl('button','hud-icon','Ações secretas');act.onclick=()=>{hudToggle(h,true);tabButtons[3].click()};const share=hudEl('button','hud-icon','Trocar pista');share.onclick=()=>cardExchangeDialog(mode);const kill=hudEl('button','hud-icon kill-shortcut','Eliminar');kill.onclick=()=>$(offline?'hkill':'oKill').click();const power=hudEl('button','hud-icon power-shortcut','⚡');power.onclick=()=>powerDialog(mode);h.power=power;const more=hudEl('button','hud-icon more-btn','⋯');more.title='Mais ações';note.title='Caderno';more.setAttribute('aria-label','Mais ações');more.onclick=()=>h.dock.classList.toggle('more-open');const wide=hudEl('button','hud-icon wide-btn','⛶ Tela cheia');wide.onclick=()=>{h.dock.classList.remove('more-open');goFull(true)};note.classList.add('note-btn');hudMove(extra,power,n,note,act,share,wide,kill,more);extra.addEventListener('click',e=>{if(!e.target.closest('.more-btn'))h.dock.classList.remove('more-open')});h.rollLabel=label;h.share=share;h.kill=kill;h.dock=hudDock(root,control,extra,event);h.quick={n,note,act};
 if(offline){$('hmeeting').classList.add('hud-modal');$('hnext').classList.add('hud-next')}else{$('oMeeting').classList.add('hud-modal');$('oResult').classList.add('hud-modal')}
 oldHeader.hidden=true;oldPanel.hidden=true;if(oldEvidence)oldEvidence.hidden=true;
 if(oldLog)oldLog.hidden=true;
 return h;
}
function hudSync(mode,phase,newsCount){
 const h=HUD[mode]||hudSetup(mode),section=$(mode),offline=mode==='hunt';section.classList.add('hud-mode');document.body.classList.add('hud-active');
 if(h.phase!==phase){h.phase=phase;h.brief.hidden=phase!=='briefing';h.root.querySelector('.hud-status').hidden=phase!=='explore';if(phase==='briefing'){hudToggle(h,false);h.tabButtons[1].click();h.newsCount=newsCount}else hudToggle(h,false)}
 hudDockTools(h.root,$(offline?'hboard':'oBoard'));h.dock.dataset.phase=phase;h.shield.hidden=!(offline?hProtected():onlineState.protected);
 h.root.dataset.phase=phase;h.dock.classList.toggle('can-kill',!$(offline?'hkill':'oKill').disabled&&!$(offline?'hkilleractions':'oSecretActions').hidden);
 {const text=$(offline?'htravel':'oMoveText').textContent,mine=!$(offline?'hroll':'oRoll').disabled;h.rollLabel.textContent=mine?'Rolar dado':text;h.dock.classList.toggle('my-roll',mine);h.dock.classList.toggle('my-turn',mine||!$(offline?'hendsteps':'oEnd').disabled);
 const line=$(offline?'hevent':'oMessage').textContent;if(line&&line!==h.lastLine){h.lastLine=line;h.dock.classList.add('fresh');clearTimeout(h.freshTimer);h.freshTimer=setTimeout(()=>h.dock.classList.remove('fresh'),4200)}}
 h.role.textContent=$(offline?'hrolebox':'oRole').querySelector('b')?.textContent||'';
 h.control.hidden=phase!=='explore';
 h.quick.n.hidden=$(offline?'hAccuse':'oAccuse').hidden;h.quick.n.disabled=$(offline?'hAccuse':'oAccuse').disabled;
 h.quick.note.hidden=$(offline?'hNotebook':'oNotebook').hidden;
 h.quick.act.hidden=$(offline?'hkilleractions':'oSecretActions').hidden;h.quick.note.disabled=!['explore','meeting','briefing'].includes(phase);h.quick.act.disabled=phase!=='explore';
 const player=offline?hMe():onlineState.me,allowed=player.alive&&!((offline&&hunt.watch))&&['explore','meeting'].includes(phase);h.exchange.hidden=h.meetingExchange.hidden=h.share.hidden=!allowed;h.kill.hidden=h.quick.act.hidden;h.kill.disabled=$(offline?'hkill':'oKill').disabled;{const id=offline?player.id:player.char,used=offline?player.powerUsed:onlineState.power?.used;h.power.hidden=!player.alive||(offline&&hunt.watch)||phase!=='explore';h.power.textContent='⚡ '+(used?'Poder usado':POWERS[id].n);h.power.classList.toggle('power-used',!!used)}const noKills=offline?hKillsLeft()<1:onlineState.killsLeft===0;h.kill.textContent=!h.shield.hidden?'Eliminar 🛡':offline&&hNow()<hunt.killReady?'Eliminar · '+Math.ceil((hunt.killReady-hNow())/1000)+'s':noKills?'Limite da rodada':h.kill.disabled?'Eliminar (sem alvo)':'Eliminar';
 if(newsCount>h.newsCount&&h.drawer.hidden&&phase==='explore')h.toggle.classList.add('has-news');h.newsCount=newsCount;
}

function hudReset(){document.body.classList.remove('hud-active');for(const h of Object.values(HUD)){hudToggle(h,false);h.phase=null;h.root.closest('section#hunt,section#online')?.classList.remove('hud-mode')}}
const hudObserver=new MutationObserver(()=>{if(($('hunt').hidden)&&($('online').hidden||$('oPlay').hidden))hudReset()});for(const id of ['hunt','online','oPlay'])hudObserver.observe($(id),{attributes:true,attributeFilter:['hidden']});
// Make character selection a required visible part of the setup, before the start buttons.
const lobbyActions=hudEl('div','lobby-actions');hudMove(lobbyActions,$('start'),$('onlineOpen'));$('lobby').querySelector('.choose').append(lobbyActions);
$('onlineOpen').style.marginBottom='0';
// Shared public map labels contain only depletion status, never who claimed a city.
function markCityClaims(map,claimed){
 if(!map)return;
 const set=new Set(Array.isArray(claimed)?claimed:Object.keys(claimed??{}).map(Number));
 map.querySelectorAll('.city-tile').forEach(b=>{let n=worldNodes[+(b.dataset.node??b.dataset.onode)];if(!n||n.city===null)return;let used=set.has(n.city);b.classList.toggle('clue-depleted',used);b.title=MAPS[n.city].name+' · '+(used?'Sem pistas novas':'Pistas disponíveis')});
 map.querySelectorAll('.custom-territory').forEach((el,i)=>el.classList.toggle('clue-depleted',set.has(i)));
}
function powerDialog(mode){
 const offline=mode==='hunt',g=offline?hunt:onlineState,id=offline?hMe().id:g.me.char,info=POWERS[id],used=offline?hMe().powerUsed:g.me&&g.power?.used,can=offline?hCanMove()&&!used:g.power?.can;
 const peers=g.players.filter(x=>x.alive&&(offline?x.id:x.char)!==id).map(x=>offline?x.id:x.char),here=offline?hMe().node:g.me.node;
 const options=info.k==='agent'?peers.map(i=>[i,agents[i].n]):info.k==='city'?MAPS.map((m,i)=>[i,m.name]).filter(([i])=>worldCities[i]!==here):[];
 modal('<h2>⚡ '+info.n+'</h2><p>'+info.d+'</p>'+(options.length?'<label for="powerTarget">'+(info.k==='agent'?'Escolha o agente':'Escolha a cidade')+'</label><select id="powerTarget">'+options.map(([v,n])=>'<option value="'+v+'">'+dEscape(n)+'</option>').join('')+'</select>':'')+'<p class="muted">'+(used?'Você já usou seu poder nesta partida.':can?'Só dá para usar uma vez por partida. Os outros veem que você usou.':'Espere a sua vez para usar.')+'</p><button id="powerGo" class="primary" '+(can?'':'disabled')+'>Usar agora</button>');
 $('powerGo').onclick=()=>{const arg=$('powerTarget')?+$('powerTarget').value:null;$('modal').close();if(offline){if(hunt===g&&hCanMove())hUsePower(hMe(),arg,hNow());hRender()}else oRequest('power',arg)};
}
function fakeReportDialog(claimed,people,send){
 const available=MAPS.map((m,i)=>i).filter(i=>!claimed.includes(i));
 if(!available.length){toast('Todas as cidades já foram investigadas.');return}
 modal('<h2>Plantar relato falso</h2><p>Você deixa um depoimento falso numa cidade ainda não investigada. Ele parece igual aos verdadeiros e incrimina quem você escolher.</p><label>Local do relato</label><select id="fakeSite">'+available.map(i=>'<option value="'+i+'">'+MAPS[i].name+'</option>').join('')+'</select><label>Quem incriminar</label><select id="fakeTarget">'+people.map(i=>'<option value="'+i+'">'+agents[i].n+'</option>').join('')+'</select><button id="fakeSubmit" class="primary">Plantar pista</button>');
 $('fakeSubmit').onclick=()=>{let site=+$('fakeSite').value,target=+$('fakeTarget').value;$('modal').close();send(site,target)}
}
function cardExchangeDialog(mode){
 const offline=mode==='hunt',g=offline?hunt:onlineState,p=offline?hMe():g?.me;
 if(!p?.alive||g.watch||!['explore','meeting'].includes(g.phase))return;
 const id=offline?p.id:p.char,peers=g.players.filter(x=>x.alive&&(offline?x.id:x.char)!==id);
 if(!peers.length||!p.hints.length){toast('Nenhum agente ou carta disponível.');return}
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 modal('<h2>Trocar pista</h2><p>Você envia uma carta e continua com a sua cópia. '+(offline?'O outro agente pode mandar uma pista em troca.':'Bots costumam mandar uma pista de volta; amigos respondem se quiserem.')+' Cuidado: ele pode ser o assassino.</p><label for="exchangePeer">Destinatário</label><select id="exchangePeer">'+peers.map(x=>{let i=offline?x.id:x.char;return '<option value="'+i+'">'+agents[i].n+'</option>'}).join('')+'</select><label for="exchangeCard">Qual informação?</label><select id="exchangeCard">'+p.hints.map((c,i)=>'<option value="'+i+'">'+esc(c.text)+'</option>').join('')+'</select><button class="primary" id="exchangeSend">Enviar pista</button>');
 $('exchangeSend').onclick=()=>{let recipient=+$('exchangePeer').value,index=+$('exchangeCard').value;$('modal').close();if(!offline){oRequest('share',{recipient,index});return}if(hunt!==g||!p.alive||!['explore','meeting'].includes(g.phase))return;let peer=peers.find(x=>x.id===recipient),card=p.hints[index];if(!peer?.alive||!card)return;
 if(!peer.hints.some(c=>c.text===card.text))peer.hints.push({...card,source:'Compartilhada por '+hName(p),shared:true});
 const back=peer.hints.find(c=>!p.hints.some(own=>own.text===c.text));if(back&&!peer.killer||back&&Math.random()<.4){p.hints.push({...back,source:'Compartilhada por '+hName(peer),shared:true});hPrivate(p,hName(peer)+' compartilhou uma informação com você.');toast('Informações trocadas. Confira suas cartas.')}else toast('Carta enviada. Nenhuma informação nova recebida.');hRender()
 }
}
