'use strict';
let eTimer;
function eDismiss(){clearTimeout(eTimer);const el=$('eliminationAlert');if(typeof el.hidePopover==='function'&&el.matches(':popover-open'))el.hidePopover();el.hidden=true}
function eAnnounce(victim,city){eDismiss();const el=$('eliminationAlert');$('eliminationPortrait').innerHTML=portrait(victim);$('eliminationName').textContent=agents[victim].n;$('eliminationCity').textContent='Local: '+MAPS[city].name;el.hidden=false;sfx('kill');if(!calmMotion()){document.body.classList.remove('strike');void document.body.offsetWidth;document.body.classList.add('strike');setTimeout(()=>document.body.classList.remove('strike'),1000)}if(typeof el.showPopover==='function')el.showPopover();eTimer=setTimeout(eDismiss,8500)}
$('eliminationClose').onclick=eDismiss;
