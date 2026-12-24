'use strict';
// Simple first screen: play now, play with friends, learn. Everything else is optional.
{
 const intro=$('lobby').querySelector('.intro'),actions=$('lobby').querySelector('.lobby-actions');
 const main=hudEl('div','menu-main'),agent=hudEl('button','menu-agent');agent.type='button';
 const paintAgent=()=>{agent.innerHTML=portrait(selected)+'<span><small>SEU AGENTE</small><b>'+agents[selected].n+'</b><i>⚡ '+POWERS[selected].n+': '+POWERS[selected].d+'</i></span><em>Trocar</em>'};
 agent.onclick=()=>$('lobby').querySelector('.choose').scrollIntoView({behavior:calmMotion()?'auto':'smooth',block:'start'});
 new MutationObserver(paintAgent).observe($('characters'),{childList:true});paintAgent();
 $('playTutorial').className='secondary big';$('playTutorial').textContent='▶ Como jogar';$('playTutorial').onclick=playFilm;
 actions.append($('playTutorial'));main.append(agent,actions,$('startProblem'));
 const more=hudEl('details','menu-more','<summary>Opções avançadas <small id="menuSummary"></small></summary>');
 intro.querySelector('.tags').after(main);main.after(more);
 for(const box of [...intro.querySelectorAll('.identity')])more.append(box);
 $('mode').insertAdjacentHTML('afterend','<p id="modeText" class="muted"></p>');
 const texts={hunt:'Um assassino está entre vocês. Junte pistas, vote e descubra quem é antes que seja tarde.',huntwatch:'Os bots jogam a caçada e você só assiste.',watch:'Os bots jogam a dedução clássica e você só assiste.',classic:'No estilo Detetive: três cartas lacradas, palpites e uma acusação final.',infiltration:'Impeça as sabotagens do Eclipse, ou jogue do lado dele.'};
 const paint=()=>{const m=$('mode').value;$('modeText').textContent=texts[m];$('menuSummary').textContent=$('mode').selectedOptions[0].textContent+' · '+$('huntcount').value+' personagens · '+$('cityCount').value+' cidades · '+$('roundLimit').value+' × '+$('roundMinutes').value+' min';if(!$('startProblem').hidden)more.open=true};
 more.addEventListener('change',()=>setTimeout(paint));more.addEventListener('click',()=>setTimeout(paint));paint();
 const back=hudEl('button','primary big choose-play','Pronto, jogar agora');back.onclick=()=>$('start').click();$('lobby').querySelector('.choose').append(back);
 for(const id of ['start','resumeSolo'])$(id)?.addEventListener('click',()=>{if(onPhone())goFull()});
}
