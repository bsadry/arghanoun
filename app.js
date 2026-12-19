'use strict';
const names=['دو','ر','می','فا','سل','لا','سی'];
const semitones=[0,2,4,5,7,9,11];
const keyboard=document.getElementById('keyboard');
const cents=document.getElementById('cents');
const centsValue=document.getElementById('centsValue');
let baseMidi=60;
let ctx;
const active=new Map();
const keyMap=new Map();
const codes={white:['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash'],black:['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote'],grey:['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight']};
const labels={white:'ZXCVBNM,./',black:"ASDFGHJKL;'",grey:'QWERTYUIOP[]'};
const counts={white:0,black:0,grey:0};
const fa=n=>440*Math.pow(2,(n-69)/12);
function audio(){if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx;}
function tone(midi,offset=0){const a=audio(),now=a.currentTime,freq=fa(midi)*Math.pow(2,offset/1200);
 const osc=a.createOscillator(),gain=a.createGain(),filter=a.createBiquadFilter();
 osc.type='triangle';osc.frequency.value=freq;filter.type='lowpass';filter.frequency.value=3100;
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.19,now+.015);gain.gain.exponentialRampToValueAtTime(.09,now+.65);
 osc.connect(filter);filter.connect(gain);gain.connect(a.destination);osc.start(now);
 return {osc,gain,stop(){const t=a.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.0001,t,.08);osc.stop(t+.5);}};
}
function begin(key,pointer){if(active.has(pointer))end(pointer);const voice=tone(Number(key.dataset.midi),Number(key.dataset.cents||0));active.set(pointer,{voice,key});key.classList.add('active');}
function end(pointer){const entry=active.get(pointer);if(!entry)return;entry.voice.stop();active.delete(pointer);if(![...active.values()].some(v=>v.key===entry.key))entry.key.classList.remove('active');}
function addKey(kind,x,midi,label,offset){const k=document.createElement('div');k.className='key '+kind;k.style.left=x+'%';k.dataset.midi=midi;k.dataset.cents=offset;k.setAttribute('role','button');k.setAttribute('aria-label',label);
 const index=counts[kind]++;const code=codes[kind][index];if(code){keyMap.set(code,k);const h=document.createElement('span');h.className='shortcut';h.textContent=labels[kind][index];k.append(h);} if(kind==='white'){const n=document.createElement('span');n.className='note';n.textContent=label;k.append(n);}
 k.addEventListener('pointerdown',e=>{e.preventDefault();k.setPointerCapture(e.pointerId);begin(k,e.pointerId);});
 ['pointerup','pointercancel','lostpointercapture'].forEach(event=>k.addEventListener(event,e=>end(e.pointerId)));
 keyboard.append(k);}
function build(){for(const id of active.keys())end(id);keyboard.replaceChildren();keyMap.clear();counts.white=counts.black=counts.grey=0;
 for(let i=0;i<10;i++){const idx=i%7,oct=Math.floor(i/7);addKey('white',i*100/10,baseMidi+12*oct+semitones[idx],names[idx],0);}
 for(let i=0;i<9;i++){const index=i%7,oct=Math.floor(i/7),midi=baseMidi+12*oct+semitones[index],pos=(i+1)*100/10;
 addKey('grey',pos,midi,names[index]+' سُری',Number(cents.value));
 if(semitones[(i+1)%7]+(i%7===6?12:0)-semitones[index]===2)addKey('black',pos,midi+1,names[index]+' دیز',0);
 }
 // Render grey behind black visually by shifting black toward the player; both remain distinct touch targets.
}
function updateLabels(){centsValue.textContent=Number(cents.value).toLocaleString('fa-IR')+' سنت';document.getElementById('octave').textContent='C'+(Math.floor(baseMidi/12)-1);}
cents.addEventListener('input',()=>{updateLabels();keyboard.querySelectorAll('.grey').forEach(k=>k.dataset.cents=cents.value);});
document.getElementById('octDown').addEventListener('click',()=>{baseMidi=Math.max(36,baseMidi-12);updateLabels();build();});
document.getElementById('octUp').addEventListener('click',()=>{baseMidi=Math.min(84,baseMidi+12);updateLabels();build();});
updateLabels();build();
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;const key=keyMap.get(e.code);if(!key)return;e.preventDefault();if(!e.repeat&&!active.has('kbd:'+e.code))begin(key,'kbd:'+e.code);});
window.addEventListener('keyup',e=>{if(active.has('kbd:'+e.code)){e.preventDefault();end('kbd:'+e.code);}});
window.addEventListener('blur',()=>{for(const id of active.keys())end(id);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const id of active.keys())end(id);});
