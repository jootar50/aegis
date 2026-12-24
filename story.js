'use strict';
// Vote reveal, role-specific endings and case summary, shared by solo and online.
let revealTimers=[];
function voteReveal(vote,done){
 revealTimers.forEach(clearTimeout);revealTimers=[];
 const rows=vote.votes,count=new Map();
 modal('<div class="vote-reveal"><h2>Votos da rodada '+vote.round+'</h2><div class="reveal-list">'+rows.map(r=>'<div class="reveal-row"><span>'+portrait(r.p)+'<b>'+agents[r.p].s+'</b></span><i>→</i><span>'+(r.v===null?'<b class="muted">Abstenção</b>':portrait(r.v)+'<b>'+agents[r.v].s+'</b>')+'</span></div>').join('')+'</div><p class="reveal-verdict" aria-live="polite"></p><button class="primary reveal-next">Continuar</button></div>');
 const box=$('modalcontent').querySelector('.vote-reveal'),els=[...box.querySelectorAll('.reveal-row')],verdict=box.querySelector('.reveal-verdict');
 const text=vote.top===null?'Ninguém teve mais da metade dos votos.':agents[vote.top].n+' foi condenado pela mesa…'+(vote.correct?' e era o assassino!':' mas não era o assassino.');
 const all=()=>{revealTimers.forEach(clearTimeout);els.forEach(e=>e.classList.add('shown'));verdict.textContent=text;verdict.classList.add('shown')};
 const gap=calmMotion()?0:480;els.forEach((e,i)=>revealTimers.push(setTimeout(()=>{e.classList.add('shown');sfx('vote')},300+i*gap)));revealTimers.push(setTimeout(()=>{all();sfx(vote.correct?'clue':'miss')},500+els.length*gap));
 let used=false;const finish=()=>{if(used)return;used=true;$('modal').removeEventListener('close',finish);revealTimers.forEach(clearTimeout);done?.()};
 box.querySelector('.reveal-next').onclick=()=>{if(!verdict.classList.contains('shown')){all();return}$('modal').close()};
 $('modal').addEventListener('close',finish);
}
const calmMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function endingFor(role,investigators,alive){
 if(role==='watch')return investigators?['Investigadores venceram!','win']:['O assassino venceu!','lose'];
 if(role==='killer')return investigators?['Você foi descoberto!','lose']:['Crime perfeito!','win'];
 return investigators?[alive?'Caso encerrado!':'Justiça feita!','win']:['O assassino escapou!','lose'];
}
function endingLead(role,investigators,alive){
 if(role==='killer')return investigators?'Os investigadores ligaram as pistas até você.':'Ninguém conseguiu provar que foi você.';
 if(role==='watch')return '';
 return investigators?(alive?'Sua equipe desmascarou o culpado.':'Mesmo eliminado, você ajudou a equipe a vencer.'):(alive?'O culpado estava entre vocês o tempo todo.':'Você caiu, e o culpado saiu livre.');
}
function caseSummary(r){
 const icons={kill:'🗡️',fake:'🎭',block:'🚧',rumor:'🗣️',vote:'🗳️',accuse:'⚖️',shield:'🛡',power:'⚡'};
 return '<div class="case-solution">'+portrait(r.killer)+'<div><small>O CRIME ORIGINAL</small><b>'+dEscape(agents[r.killer].n)+'</b><span>'+dEscape(r.weapon)+' · '+dEscape(r.city??'local desconhecido')+'</span></div></div>'+(r.guess?'<p>'+dEscape(r.guess)+'</p>':'')+'<h3>Como tudo aconteceu</h3><ol class="case-timeline">'+((r.history??[]).length?r.history.map(h=>'<li><small>Rodada '+h.r+'</small><span>'+(icons[h.k]??'•')+' '+dEscape(h.t)+'</span></li>').join(''):'<li><span>Ninguém foi eliminado e nenhuma pista falsa foi plantada.</span></li>')+'</ol>';
}
function endingHtml(role,investigators,alive,reason,data){const [title,mood]=endingFor(role,investigators,alive);return '<div class="ending ending-'+mood+'"><h2>'+title+'</h2><p class="ending-lead">'+endingLead(role,investigators,alive)+'</p><p>'+dEscape(reason)+'</p>'+caseSummary(data)+'</div>'}
