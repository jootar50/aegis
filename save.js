'use strict';
// Solo match kept on this device. Clocks are stored relative to the save moment,
// so the match resumes exactly where it stopped.
const SAVE_KEY='aegis-solo-v6';let hSavedAt=0;
function hSave(){
 if(!hunt||hunt.watch||hunt.phase==='finished')return;
 try{const {lastRender,...g}=hunt;localStorage.setItem(SAVE_KEY,JSON.stringify({at:hNow(),config,g:{...g,card:false,players:g.players.map(p=>({...p,seen:[...p.seen]}))}}))}catch{}
 hSavedAt=hNow();
}
function hSaved(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s?.g?.players?.length&&s.config?.cities?.length?s:null}catch{return null}}
function hForget(){try{localStorage.removeItem(SAVE_KEY)}catch{}}
function hResume(){
 const s=hSaved();if(!s){hForget();saveButton();toast('Não há partida salva.');return}
 eDismiss();clearInterval(hInterval);applyConfig(s.config);const g=s.g,shift=hNow()-s.at;
 for(const k of ['deadline','killReady','turnReady','turnDeadline','meetingAt'])if(g[k])g[k]+=shift;
 g.players.forEach(p=>{p.seen=new Set(p.seen);if(p.ready)p.ready+=shift;if(p.transit)p.transit.until+=shift});
 hunt=g;selected=g.players[0].id;
 $('lobby').hidden=true;$('game').hidden=true;$('classic').hidden=true;$('hunt').hidden=false;hTab='hints';
 $('hStartCity').innerHTML=dCityOptions();if(g.startCity!==null)$('hStartCity').value=String(g.startCity);
 if(g.phase==='meeting')hWeaponOptions();
 wSetup();hRender();if(g.phase!=='briefing')hInterval=setInterval(hTick,120);
 requestAnimationFrame(()=>wFocus(smallScreen()));
}
const saveResume=document.createElement('button');saveResume.id='resumeSolo';saveResume.className='primary big';saveResume.hidden=true;saveResume.onclick=hResume;$('start').insertAdjacentElement('beforebegin',saveResume);
function saveButton(){const s=hSaved();saveResume.hidden=!s;if(s)saveResume.textContent='Continuar partida · '+agents[s.g.players[0].id].s+', rodada '+s.g.round+' de '+s.g.maxRounds}
new MutationObserver(saveButton).observe($('lobby'),{attributes:true,attributeFilter:['hidden']});
setInterval(()=>{if(hunt&&hNow()-hSavedAt>1500)hSave()},500);
addEventListener('pagehide',hSave);
saveButton();
