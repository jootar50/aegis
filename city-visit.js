'use strict';
// Personal, ground-level investigation. The case engine allocates the clues;
// this view only displays reports already received by this particular player.
const cityVisitPoints={
 'luminaris-forte':['Pátio de treino','Muralha do forte'],
 'luminaris-capital':['Praça antiga','Rua das bandeiras'],
 'ferromar':['Beco das válvulas','Casa trancada'],
 'lunaris':['Portão principal','Via de luz'],
 'fortaleza-aegis':['Entrada da Ordem','Galeria de Éter'],
 'draconia':['Beco dos mineiros','Passagem de pedra'],
 'conselho':['Mesa do Conselho','Parede vazia'],
 'aurelith':['Banca do mercado','Apanhadores de vento'],
 'dryanthos':['Colunata da Ágora','Fonte da ninfa'],
 'veyron':['Parede das sombras','Avenida Imperial'],
 'isgard':['Rua do Fumeiro','Casa longa'],
 'porto-lume':['Cais de pedra','Escadaria da Montanha'],
 'noxar':['Balança da Intendência','Nave central']
};
function cityVisit(el,city,reports=[],opts={}){
 const m=MAPS[city];if(!m||!el)return;
 clearInterval(el.cityVisitTimer);
 const points=cityVisitPoints[m.id]??m.areas;
 const entries=reports.map((r,i)=>({label:points[i%points.length],text:r}));
 if(opts.action)entries.push({label:opts.actionLabel??'Investigar o local',action:true});
 const esc=dEscape,seen=new Set();
 el.classList.add('city-visit');
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Investigar '+m.name+' em primeira pessoa');
 el.innerHTML='<div class="city-visit-view" aria-label="Arraste para olhar ao redor"><div class="city-visit-art" style="background-image:url('+mapImage(m)+')"></div></div><div class="city-visit-shade"></div>'+
 '<header class="city-visit-top"><div><small>Exploração em primeira pessoa</small><h2>'+esc(m.name)+'</h2><p>'+esc(m.biome)+'</p></div><button type="button" class="city-visit-exit">↩ Voltar ao tabuleiro</button></header>'+
 '<div class="city-visit-clock" hidden></div>'+
 '<div class="city-visit-points">'+entries.map((entry,i)=>'<button class="city-visit-point" data-visit-point="'+i+'" style="--point-x:'+(entries.length===1?50:i%2?72:28)+'%;--point-y:'+(i>1?68:49+i*10)+'%"><span aria-hidden="true">⌕</span><strong>'+esc(entry.label)+'</strong><small>'+ (entry.action?'Investigar':'Examinar pista')+'</small></button>').join('')+'</div>'+
 '<div class="city-visit-footer"><div class="city-visit-status" aria-live="polite"></div><div class="city-look"><button type="button" data-look="-1" aria-label="Olhar à esquerda">‹</button><span>Arraste para olhar ao redor</span><button type="button" data-look="1" aria-label="Olhar à direita">›</button></div></div>'+
 '<article class="city-visit-evidence" hidden><div class="city-visit-evidence-head"><span class="eyebrow">CARTA DE INVESTIGAÇÃO</span><button type="button" class="city-visit-dismiss" aria-label="Fechar carta">×</button></div><h3></h3><div class="city-visit-report"></div><small>'+esc(opts.cardNote??'As informações ficam no seu caderno.')+'</small><button type="button" class="primary city-visit-return">Continuar investigação</button></article>';
 const view=el.querySelector('.city-visit-view'),art=el.querySelector('.city-visit-art'),card=el.querySelector('.city-visit-evidence'),status=el.querySelector('.city-visit-status'),clock=el.querySelector('.city-visit-clock');
 const updateStatus=()=>{status.textContent=entries.length?(seen.size===entries.length?'Investigação concluída. Volte ao tabuleiro.':seen.size+' de '+entries.length+' pontos examinados · toque nos marcadores'):(opts.emptyText??'Este local já foi investigado. Nenhuma pista nova.')};
 const hideCard=()=>{card.hidden=true;el.querySelector('.city-visit-points').hidden=false};
 const close=()=>{clearInterval(el.cityVisitTimer);el.hidden=true;opts.close?.()};
 el.querySelector('.city-visit-exit').onclick=close;el.querySelector('.city-visit-dismiss').onclick=hideCard;el.querySelector('.city-visit-return').onclick=hideCard;
 el.querySelectorAll('[data-visit-point]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.visitPoint,entry=entries[i];if(!entry)return;
  if(!entry.action)sfx('clue');seen.add(i);b.classList.add('examined');b.querySelector('small').textContent='Examinado ✓';updateStatus();
  if(entry.action){close();opts.action();return}
  card.querySelector('h3').textContent=entry.label;card.querySelector('.city-visit-report').innerHTML=opts.renderReport?opts.renderReport(entry.text):illustratedReport(entry.text);
  el.querySelector('.city-visit-points').hidden=true;card.hidden=false;card.querySelector('.city-visit-return').focus();
 });
 // Modest camera pan over the original eye-level illustration. No game movement.
 let panX=0,panY=0,drag=null;
 function pan(x,y){const limitX=Math.max(0,(art.offsetWidth-view.clientWidth)/2),limitY=Math.max(0,(art.offsetHeight-view.clientHeight)/2);panX=Math.max(-limitX,Math.min(limitX,x));panY=Math.max(-limitY,Math.min(limitY,y));art.style.setProperty('--look-x',panX+'px');art.style.setProperty('--look-y',panY+'px')}
 view.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};view.setPointerCapture(e.pointerId);view.classList.add('looking')};
 view.onpointermove=e=>{if(drag?.id===e.pointerId)pan(drag.px+e.clientX-drag.x,drag.py+e.clientY-drag.y)};
 view.onpointerup=view.onpointercancel=()=>{drag=null;view.classList.remove('looking')};
 el.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>pan(panX-Number(b.dataset.look)*view.clientWidth*.22,panY));
 updateStatus();el.hidden=false;
 const tick=()=>{if(el.hidden||!el.isConnected||opts.valid?.()===false){el.hidden=true;clearInterval(el.cityVisitTimer);return}if(opts.clock){clock.hidden=false;clock.textContent='Tempo da rodada · '+opts.clock()}};
 tick();el.cityVisitTimer=setInterval(tick,250);
 el.querySelector('.city-visit-exit').focus({preventScroll:true});
}
function modeCityVisit(mode,city,reports,opts){
 const root=$(mode);let el=root.querySelector('.mode-city-visit');if(!el){el=document.createElement('div');el.className='world-clue mode-city-visit';root.append(el)}
 cityVisit(el,city,reports,opts);
}
