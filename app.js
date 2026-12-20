'use strict';
const names=['دو','ر','می','فا','سل','لا','سی'];
const semitones=[0,2,4,5,7,9,11];
const keyboard=document.getElementById('keyboard');
const cents=document.getElementById('cents');
const centsValue=document.getElementById('centsValue');
let baseMidi=60;
let ctx, output;
const pedalKeys=new Set();
const sustained=new Set();
const pedalStatus=document.getElementById('pedalStatus');
const active=new Map();
const keyMap=new Map();
const codes={white:['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash'],black:['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote'],grey:['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight']};
codes.koron=['Digit2','Digit3',null,'Digit5','Digit6','Digit7',null,'Digit9','Digit0'];
const labels={white:'ZXCVBNM,./',black:"ASDFGHJKL;'",grey:'QWERTYUIOP[]'};
labels.koron=['2','3','','5','6','7','','9','0'];
const counts={white:0,black:0,grey:0,koron:0};
const fa=n=>440*Math.pow(2,(n-69)/12);
function audio(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();output=ctx.createDynamicsCompressor();output.threshold.value=-6;output.knee.value=6;output.ratio.value=12;output.attack.value=.003;output.release.value=.15;output.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume();return ctx;}
function synthTone(midi,offset=0){const a=audio(),now=a.currentTime,freq=fa(midi)*Math.pow(2,offset/1200);
 const osc=a.createOscillator(),gain=a.createGain(),filter=a.createBiquadFilter();
 osc.type='triangle';osc.frequency.value=freq;filter.type='lowpass';filter.frequency.value=3100;
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.19,now+.015);gain.gain.exponentialRampToValueAtTime(.09,now+.65);
 osc.connect(filter);filter.connect(gain);gain.connect(output);osc.start(now);
 gain.gain.exponentialRampToValueAtTime(.0001,now+12);osc.stop(now+12.1);
 return {osc,gain,stop(){const t=a.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.0001,t,.08);try{osc.stop(t+.5);}catch{}}};
}
function begin(key,pointer){if(active.has(pointer))end(pointer);const voice=tone(Number(key.dataset.midi),Number(key.dataset.cents||0));active.set(pointer,{voice,key});key.classList.add('active');}
function end(pointer){const entry=active.get(pointer);if(!entry)return;if(pedalKeys.size){sustained.add(entry.voice);if(sustained.size>64){const oldest=sustained.values().next().value;sustained.delete(oldest);oldest.stop();}}else entry.voice.stop();active.delete(pointer);if(![...active.values()].some(v=>v.key===entry.key))entry.key.classList.remove('active');}
function addKey(kind,x,midi,label,offset,physicalIndex){const k=document.createElement('div');k.className='key '+(kind==='koron'?'grey koron':kind);if(kind==='grey'||kind==='koron')k.dataset.direction=kind==='koron'?-1:1;k.style.left=x+'%';k.dataset.midi=midi;k.dataset.cents=offset;k.setAttribute('role','button');k.setAttribute('aria-label',label);
 const sequential=counts[kind]++;const index=physicalIndex??sequential;const code=codes[kind][index];if(code){keyMap.set(code,k);const h=document.createElement('span');h.className='shortcut';h.textContent=labels[kind][index];k.append(h);} if(kind==='white'){const n=document.createElement('span');n.className='note';n.textContent=label;k.append(n);}
 k.addEventListener('pointerdown',e=>{e.preventDefault();k.setPointerCapture(e.pointerId);begin(k,e.pointerId);});
 ['pointerup','pointercancel','lostpointercapture'].forEach(event=>k.addEventListener(event,e=>end(e.pointerId)));
 keyboard.append(k);}
function releaseSustain(){for(const voice of sustained)voice.stop();sustained.clear();}
function showPedal(){if(pedalStatus){pedalStatus.textContent=pedalKeys.size?'پدال طنین: فعال':'پدال طنین: Shift';pedalStatus.style.color=pedalKeys.size?'#a6e3a1':'';}}
function resetVoices(){pedalKeys.clear();releaseSustain();for(const id of active.keys())end(id);showPedal();}
function build(){resetVoices();keyboard.replaceChildren();keyMap.clear();counts.white=counts.black=counts.grey=counts.koron=0;
 for(let i=0;i<10;i++){const idx=i%7,oct=Math.floor(i/7);addKey('white',i*100/10,baseMidi+12*oct+semitones[idx],names[idx],0);}
 for(let i=0;i<9;i++){const index=i%7,oct=Math.floor(i/7),midi=baseMidi+12*oct+semitones[index],pos=(i+1)*100/10;
 const gap=semitones[(i+1)%7]+(index===6?12:0)-semitones[index];
 if(gap===2){
 addKey('grey',pos-2.4,midi,names[index]+' سُری',Number(cents.value),i);
 keyboard.lastElementChild.classList.add('split');
 addKey('koron',pos+2.4,midi+2,names[(index+1)%7]+' کُرُن',-Number(cents.value),i);
 keyboard.lastElementChild.classList.add('split');
 addKey('black',pos,midi+1,names[index]+' دیز',0,i+1);
 }else{
 addKey('grey',pos,midi,names[index]+' سُری',Number(cents.value),i);
 }
 }
 // Split grey keys flank each whole-tone boundary; black remains accessible below.
}
function updateLabels(){centsValue.textContent=Number(cents.value).toLocaleString('fa-IR')+' سنت';document.getElementById('octave').textContent='C'+(Math.floor(baseMidi/12)-1);}
cents.addEventListener('input',()=>{updateLabels();keyboard.querySelectorAll('.grey').forEach(k=>k.dataset.cents=Number(cents.value)*Number(k.dataset.direction));});
document.getElementById('octDown').addEventListener('click',()=>{baseMidi=Math.max(36,baseMidi-12);updateLabels();build();});
document.getElementById('octUp').addEventListener('click',()=>{baseMidi=Math.min(84,baseMidi+12);updateLabels();build();});
updateLabels();build();
window.addEventListener('keydown',e=>{if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(!e.ctrlKey&&!e.altKey&&!e.metaKey){pedalKeys.add(e.code);showPedal();}return;}if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;const key=keyMap.get(e.code);if(!key)return;e.preventDefault();if(!e.repeat&&!active.has('kbd:'+e.code))begin(key,'kbd:'+e.code);});
window.addEventListener('keyup',e=>{if(e.code==='ShiftLeft'||e.code==='ShiftRight'){pedalKeys.delete(e.code);if(!pedalKeys.size)releaseSustain();showPedal();return;}if(active.has('kbd:'+e.code)){e.preventDefault();end('kbd:'+e.code);}});
window.addEventListener('blur',resetVoices);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetVoices();});

const pianoBuffers=new Map();
const pianoStatus=document.getElementById('pianoStatus');
const pitchNames=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
let pianoLoading;
function loadPiano(){
 if(pianoLoading)return pianoLoading;
 pianoLoading=(async()=>{
 const a=audio();if(pianoStatus)pianoStatus.textContent='در حال بارگذاری صدای پیانو…';
 const script=document.createElement('script');
 await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;script.src='https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/acoustic_grand_piano-mp3.js';document.head.append(script);});
 const bank=window.MIDI?.Soundfont?.acoustic_grand_piano;
 if(!bank)throw Error('Missing piano bank');
 const decode=async(m)=>{const name=pitchNames[m%12]+(Math.floor(m/12)-1);const uri=bank[name];if(!uri)return;const bytes=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0));pianoBuffers.set(m,await a.decodeAudioData(bytes.buffer));};
 await Promise.all([60,62,64,65,67,69,71,72,74,76].map(decode));
 if(!pianoBuffers.size)throw Error('No piano samples');
 if(pianoStatus)pianoStatus.textContent='صدای پیانو آماده است';
 for(let m=36;m<=100;m++){if(!pianoBuffers.has(m))try{await decode(m);}catch{}}
 })().catch(()=>{if(pianoStatus)pianoStatus.textContent='بارگذاری پیانو ناموفق؛ صدای آزمایشی فعال است';pianoLoading=null;});
 return pianoLoading;
}
function tone(midi,offset=0){
 if(!pianoBuffers.size){loadPiano();return synthTone(midi,offset);}
 const a=audio(),now=a.currentTime;
 const nearest=[...pianoBuffers.keys()].reduce((x,y)=>Math.abs(y-midi)<Math.abs(x-midi)?y:x);
 const src=a.createBufferSource(),gain=a.createGain();src.buffer=pianoBuffers.get(nearest);
 src.playbackRate.value=Math.pow(2,(midi-nearest+offset/100)/12);
 gain.gain.value=1.80;src.connect(gain);gain.connect(output);src.start();
 return {stop(){const t=a.currentTime;gain.gain.setTargetAtTime(.0001,t,.09);try{src.stop(t+.5);}catch{}}};
}
document.getElementById('loadPiano')?.addEventListener('click',loadPiano);
