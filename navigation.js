'use strict';
// One browser history entry guards the game screen, including Android back.
// When already in the menu, normal browser navigation remains available.
const navScreen=()=>['hunt','classic','game','online'].find(id=>!$(id).hidden);
let navArmed=history.state?.aegisScreen===true,navGoingBack=false;
function navSync(){
 const active=!!navScreen();
 if(active&&!navArmed&&!navGoingBack){
  history.replaceState({...history.state,aegisScreen:false},'',location.href);
  history.pushState({...history.state,aegisScreen:true},'',location.href);navArmed=true;
 }else if(!active&&navArmed){navArmed=false;navGoingBack=true;history.back()}
 const resume=$('resumeOnline');if(resume)resume.hidden=!sessionStorage.getItem('aegis-paused-online');
}
function navMenu(){
 if($('modal').open)$('modal').close();
 const id=navScreen();if(id==='hunt')hExit();else if(id==='classic')cExit();else if(id==='game')showLobby();else if(id==='online')oLeave();
 window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>{
 if(navGoingBack){navGoingBack=false;navArmed=false;const u=new URL(location.href);u.searchParams.delete('sala');history.replaceState({...history.state,aegisScreen:false},'',u);navSync();return}
 if(navScreen()){navArmed=false;navMenu()}
});
const resume=document.createElement('button');resume.id='resumeOnline';resume.className='secondary big';resume.textContent='Retomar sala online';resume.hidden=true;$('onlineOpen').insertAdjacentElement('afterend',resume);
resume.onclick=()=>{try{const saved=JSON.parse(sessionStorage.getItem('aegis-paused-online'));if(!saved?.room||!saved?.secret)return;oEntry();onlineSession=saved;sessionStorage.setItem('aegis-online-session',JSON.stringify(saved));sessionStorage.removeItem('aegis-menu');clearInterval(onlinePoll);onlinePoll=setInterval(()=>oRequest('state'),500);oRequest('state')}catch{sessionStorage.removeItem('aegis-paused-online');navSync();toast('Sala indisponível. Crie uma nova sala.')}};
// Clicking the game's Menu control has the same in-app navigation as Back.
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!navScreen())return;if(b.id==='oBack'||(b.classList.contains('hud-icon')&&b.textContent.trim()==='Menu')){e.preventDefault();e.stopImmediatePropagation();navMenu()}},true);
const navObserver=new MutationObserver(navSync);for(const id of ['hunt','classic','game','online','lobby'])navObserver.observe($(id),{attributes:true,attributeFilter:['hidden']});
navSync();
