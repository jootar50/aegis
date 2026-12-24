'use strict';
// Narrated, animated guide to the rules. Drawn with the game's own art; no video file to load.
const filmFace=(i,cls='',style='')=>'<div class="ff '+cls+'" style="'+style+'">'+portrait(i)+'</div>';
const filmWalker=(i,cls='',style='')=>'<div class="fw '+cls+'" style="--sprite-id:'+i+';--agent-color:'+agents[i].c+';'+extraSprite(i)+style+'"><div class="walk-sprite"></div></div>';
const filmCard=(text,cls='',style='')=>'<div class="fc '+cls+'" style="'+style+'">'+text+'</div>';
const filmStones=(n,y=70)=>Array.from({length:n},(_,i)=>'<i class="fs" style="left:'+(16+i*68/(n-1))+'%;top:'+(y-Math.sin(i/(n-1)*3.14)*9)+'%;--k:'+i+'"></i>').join('');
const FILM=[
 {bg:'noxar',t:'Um crime, um culpado',say:'Aconteceu um crime. O assassino é um de vocês, e só ele sabe disso.',html:()=>[0,3,6,1,9].map((c,i)=>filmFace(c,'pop'+(i===2?' culprit':''),'left:'+(14+i*18)+'%;top:46%;--k:'+i)).join('')},
 {bg:'fortaleza-aegis',t:'Descubra três coisas',say:'Os investigadores precisam descobrir quem foi, com qual arma e em qual cidade.',html:()=>[['Quem?',portrait(6)],['Com qual arma?',weaponPreview(3)],['Onde?','<span class="fcity" style="background-image:url(assets/maps/isgard.webp)"></span>']].map(([a,b],i)=>filmCard(b+'<b>'+a+'</b>','big flip','left:'+(20+i*30)+'%;top:46%;--k:'+i*2)).join('')},
 {bg:'luminaris-capital',t:'Na sua vez, role o dado',say:'Na sua vez, role o dado e escolha o caminho. Entrar numa cidade encerra o turno.',html:()=>filmStones(7)+'<div class="fdie">5</div>'+filmWalker(0,'walk-across')+'<div class="fgate" style="left:84%;top:66%">Cidade</div>'},
 {bg:'lunaris',t:'Quem chega primeiro acha as pistas',say:'O primeiro a entrar numa cidade encontra duas pistas. A cada rodada, surgem pistas novas em algumas cidades.',html:()=>filmCard('Um depoimento aponta para <b>Kaito, Aiko ou Rhen</b>.','slide','left:29%;top:44%;--k:0')+filmCard('Marcas combinam com <b>Adagas, Katana ou Fios de Éter</b>.','slide','left:71%;top:44%;--k:3')},
 {bg:'conselho',t:'Risque o que não foi',say:'Use o caderno para riscar o que já foi descartado. Troque pistas com os outros, mas cuidado: um depoimento pode ser falso.',html:()=>'<div class="fbook">'+['Kaito','Rhen','Katana dourada','Porto Lume'].map((n,i)=>'<p style="--k:'+(i+1)*1.5+'"><span>'+n+'</span></p>').join('')+'<p><span class="keep">Aiko</span></p></div>'+filmCard('Pista falsa?','stamp','left:78%;top:40%;--k:8')},
 {bg:'veyron',t:'O disfarce do assassino',say:'O boneco do assassino no mapa é um disfarce. Ele parece estar num lugar, mas está em outro. Repare em quem quase nunca acha pistas novas.',html:()=>filmWalker(6,'decoy','left:28%;top:74%')+'<div class="flabel" style="left:28%;top:84%">O que todos veem</div>'+filmWalker(6,'ghost','left:72%;top:74%')+'<div class="flabel red" style="left:72%;top:84%">Onde ele está</div>'},
 {bg:'draconia',t:'Cuidado com a companhia',say:'O assassino pode eliminar quem estiver na mesma cidade. No começo, ninguém morre até todos jogarem uma vez. E existe um limite de mortes por rodada.',html:()=>filmFace(9,'victim','left:34%;top:46%')+filmFace(6,'attacker','left:66%;top:46%')+'<div class="fslash"></div>'+filmCard('Até 6 personagens: 1 por rodada<br>De 7 a 9: 2 por rodada','late','left:50%;top:82%')},
 {bg:'aurelith',t:'Cada agente tem um poder',say:'Cada personagem tem um poder, que só pode ser usado uma vez por partida. Guarde para a hora certa.',html:()=>[3,2,5,4].map((c,i)=>'<div class="fpower" style="left:'+(17+i*22)+'%;top:46%;--k:'+i*1.6+'">'+portrait(c)+'<b>⚡ '+POWERS[c].n+'</b></div>').join('')},
 {bg:'conselho',t:'A reunião',say:'Quando o tempo acaba, todos se reúnem e votam. Só é condenado quem recebe mais da metade dos votos. Um inocente condenado perde o próximo turno.',html:()=>'<div class="ftable"></div>'+[0,3,9,1,6].map((c,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;return filmFace(c,'seated'+(c===6?' voted':''),'left:'+(50+33*Math.cos(a))+'%;top:'+(48+34*Math.sin(a))+'%;--k:'+i)}).join('')},
 {bg:'porto-lume',t:'Como vencer',say:'Os investigadores vencem condenando o assassino, ou com uma acusação final que acerte tudo. O assassino vence se sobrar só um investigador, ou se ninguém o descobrir até o fim. Boa caçada!',html:()=>filmCard('<b>Investigadores</b>Condenar o assassino na votação<br>ou acertar pessoa, arma e cidade','big win','left:28%;top:46%;--k:0')+filmCard('<b>Assassino</b>Deixar só um investigador<br>ou passar despercebido até o fim','big lose','left:72%;top:46%;--k:6')}
];
let filmVoice=true,filmRun=0;
function playFilm(){
 let at=0,paused=false,left=0,last=0,spoken=false,run=++filmRun;const calm=calmMotion(),synth=window.speechSynthesis;
 modal('<div class="film"><h2 id="filmTitle"></h2><div class="film-stage" id="filmStage"></div><p class="film-text" id="filmText" aria-live="polite"></p><div class="film-bar">'+FILM.map((_,i)=>'<button type="button" data-film="'+i+'" aria-label="Parte '+(i+1)+'"><i></i></button>').join('')+'</div><div class="film-ctrl"><button type="button" id="filmBack">Voltar</button><button type="button" id="filmPause">Pausar</button><button type="button" id="filmNext" class="primary">Avançar</button><button type="button" id="filmVoice"></button></div></div>');
 $('modal').classList.add('film-open');
 const live=()=>run===filmRun&&$('modal').open&&$('filmStage'),voiceLabel=()=>{$('filmVoice').textContent=filmVoice?'🔊 Narração':'🔇 Narração'};
 function speak(){
  synth?.cancel();spoken=true;if(!filmVoice||!synth)return;
  const u=new SpeechSynthesisUtterance(FILM[at].say);u.lang='pt-BR';u.rate=1.04;const v=synth.getVoices().find(v=>/pt[-_]BR/i.test(v.lang));if(v)u.voice=v;
  const mine=at;spoken=false;u.onend=u.onerror=()=>{if(mine===at)spoken=true};try{synth.speak(u)}catch{spoken=true}
 }
 function show(i){
  at=Math.max(0,Math.min(FILM.length-1,i));const s=FILM[at];left=Math.max(6500,s.say.length*62);last=performance.now();
  $('filmTitle').textContent=s.t;$('filmText').textContent=s.say;$('filmStage').innerHTML='<div class="film-bg" style="background-image:url(assets/maps/'+s.bg+'.webp)"></div><div class="film-scene">'+s.html()+'</div>';
  document.querySelectorAll('[data-film]').forEach((b,k)=>{b.classList.toggle('done',k<at);b.classList.toggle('now',k===at);b.firstChild.style.width=k<at?'100%':'0'});
  $('filmBack').disabled=at===0;$('filmNext').textContent=at===FILM.length-1?'Treinar um turno':'Avançar';speak();
 }
 const total=()=>Math.max(6500,FILM[at].say.length*62);
 function pause(v){paused=v;last=performance.now();$('filmPause').textContent=v?'Continuar':'Pausar';$('filmStage').classList.toggle('paused',v);if(v)synth?.pause();else synth?.resume()}
 function next(){if(at===FILM.length-1){stop();playTutorial()}else{if(paused)pause(false);show(at+1)}}
 function stop(){if(run===filmRun)filmRun++;synth?.cancel();$('modal').classList.remove('film-open');$('modal').removeEventListener('close',stop)}
 function loop(now){if(!live()){stop();return}if(!paused){left-=now-last;const b=document.querySelector('[data-film="'+at+'"] i');if(b)b.style.width=Math.min(100,100*(1-left/total()))+'%';if(left<=0&&(spoken||left<-9000)&&at<FILM.length-1)show(at+1)}last=now;requestAnimationFrame(loop)}
 $('modal').addEventListener('close',stop);
 $('filmBack').onclick=()=>{if(paused)pause(false);show(at-1)};$('filmNext').onclick=next;$('filmPause').onclick=()=>pause(!paused);
 $('filmVoice').onclick=()=>{filmVoice=!filmVoice;voiceLabel();if(filmVoice)speak();else{synth?.cancel();spoken=true}};
 document.querySelectorAll('[data-film]').forEach(b=>b.onclick=()=>{if(paused)pause(false);show(+b.dataset.film)});
 voiceLabel();show(0);if(calm)pause(true);requestAnimationFrame(loop);
}
function rulesDialog(online){
 const row=(t,items)=>'<section><h3>'+t+'</h3><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul></section>';
 modal('<div class="rules"><h2>Regras da Caçada</h2><button class="primary" id="rulesFilm">▶ Ver a explicação animada</button>'+
 row('Objetivo',['<b>Investigadores:</b> descobrir quem é o assassino, a arma e a cidade do crime.','<b>Assassino:</b> não ser descoberto.'])+
 row('No seu turno',['Role o dado uma vez e escolha o caminho. Nas bifurcações, você decide de novo.','Entrar numa cidade encerra o turno. O primeiro a chegar recebe duas pistas.','Cada turno tem até 35 segundos.'].concat(online?['Se alguém sair por mais de 45 segundos, a IA joga no lugar até a pessoa voltar.']:[]))+
 row('Pistas',['As três cartas iniciais são sempre verdadeiras.','Juntas, as pistas verdadeiras sempre resolvem o caso.','A cada rodada, metade das cidades investigadas ganha pistas novas. A cidade de uma eliminação sempre ganha.','O assassino pode plantar um depoimento falso por rodada, igual aos verdadeiros.'])+
 row('O assassino',['O boneco dele no mapa é um disfarce. A posição real é secreta.','Ele elimina quem estiver na mesma cidade, com espera de 35 a 60 segundos entre as mortes.','Ninguém pode ser eliminado até todos jogarem uma vez.','Limite por rodada: 1 morte com até 6 personagens, 2 com 7 ou mais.'])+
 row('Reunião',['No fim do tempo, todos votam. É preciso mais da metade dos votos para condenar.','Um inocente condenado perde o próximo turno.'])+
 row('Acusação final',['Na sua vez, acerte pessoa, arma e cidade para vencer na hora.','Se errar, perde o turno e não acusa de novo, mas ainda vota.'])+
 row('Fim da partida',['Investigadores vencem ao condenar o assassino ou acertar a acusação final.','O assassino vence se sobrar um só investigador ou se acabar a última rodada.'])+
 '<section><h3>Poderes (um uso por partida)</h3><dl class="power-list">'+POWERS.map((p,i)=>'<div><dt>'+agents[i].s+' · '+p.n+'</dt><dd>'+p.d+'</dd></div>').join('')+'</dl></section></div>');
 $('rulesFilm').onclick=playFilm;
}
