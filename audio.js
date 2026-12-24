'use strict';
// Small synthesized sound effects: no audio files to download.
let soundOn=true,soundCtx=null;try{soundOn=localStorage.getItem('aegis-sound')!=='off'}catch{}
function soundReady(){if(!soundOn)return null;try{soundCtx??=new (window.AudioContext||window.webkitAudioContext)();if(soundCtx.state==='suspended')soundCtx.resume();return soundCtx}catch{return null}}
function tone(c,freq,at,len,type='sine',vol=.12,to=freq){const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(c.destination);o.start(t);o.stop(t+len+.03)}
function noise(c,at,len,freq,vol=.15){const b=c.createBuffer(1,Math.ceil(c.sampleRate*len),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(c.destination);s.start(c.currentTime+at)}
const SOUNDS={
 dice:c=>[0,.09,.17,.24,.33].forEach((t,i)=>noise(c,t,.05,1500+i*250,.34)),
 step:c=>noise(c,0,.07,420,.3),
 clue:c=>{tone(c,660,0,.18,'triangle',.11);tone(c,990,.1,.35,'triangle',.1)},
 kill:c=>{tone(c,220,0,.9,'sawtooth',.1,48);noise(c,0,.35,900,.3);tone(c,110,.12,1.1,'sine',.16,40)},
 meeting:c=>[0,.45].forEach(t=>{tone(c,392,t,.7,'sine',.15);tone(c,784,t,.45,'sine',.05)}),
 vote:c=>tone(c,320,0,.09,'square',.045),
 miss:c=>tone(c,300,0,.4,'triangle',.1,170),
 power:c=>{tone(c,280,0,.5,'sine',.12,1100);tone(c,560,.12,.5,'triangle',.07,1700)},
 turn:c=>{tone(c,523,0,.12,'sine',.09);tone(c,784,.09,.2,'sine',.09)},
 win:c=>[523,659,784,1047].forEach((f,i)=>tone(c,f,i*.13,.5,'triangle',.11)),
 lose:c=>[392,349,311,233].forEach((f,i)=>tone(c,f,i*.2,.55,'triangle',.1))
};
function sfx(name){if(document.hidden)return;const c=soundReady();if(c)try{SOUNDS[name]?.(c)}catch{}}
function paintSound(){document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=soundOn?'🔊':'🔇';b.title=soundOn?'Som ligado':'Som desligado';b.setAttribute('aria-label',soundOn?'Desligar o som':'Ligar o som')})}
function soundButton(){const b=document.createElement('button');b.type='button';b.dataset.sound='1';b.onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('aegis-sound',soundOn?'on':'off')}catch{}paintSound();sfx('clue')};return b}
document.querySelector('.topbuttons').prepend(soundButton());paintSound();
