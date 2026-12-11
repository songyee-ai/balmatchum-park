// Calm, long-breath playback of the bundled forest recording.
// The birdsong never stops (silent gaps read as the sound cutting out), but it
// is slowed a little, softened with a low-pass filter and carried on a slow
// swell so it rises and settles over many seconds instead of chirping at one
// constant level. Each voice takes a different stretch of the recording at a
// slightly different speed, so the short source does not repeat as one loop.
export function createNatureSound(url){
const nature={url,trimStart:1.3,trimEnd:.9,fade:4.5,span:[8,10.5],rate:[.72,.8],breath:[22,27],floor:.4,tone:3600,
  context:null,master:null,swell:null,bus:null,buffer:null,loading:null,nextStart:0,nextBreath:0,lastOffset:-9,timer:0};
const fadeInCurve=Float32Array.from({length:64},(_,i)=>Math.sin(i/63*Math.PI/2)),fadeOutCurve=Float32Array.from(fadeInCurve).reverse();
const between=([low,high])=>low+Math.random()*(high-low);
// One breath: floor -> peak -> floor, flat at both ends so breaths join smoothly.
const breathCurve=(from,peak)=>Float32Array.from({length:96},(_,i)=>nature.floor+(peak-nature.floor)*Math.sin(Math.PI*(from+(1-from)*i/95))**2);
function loadNature(){
  // Called from the click itself so the audio context is allowed to start.
  if(!nature.context){
    const context=nature.context=new (window.AudioContext||window.webkitAudioContext)();
    nature.master=context.createGain();nature.master.gain.value=0;nature.master.connect(context.destination);
    nature.swell=context.createGain();nature.swell.gain.value=nature.floor;nature.swell.connect(nature.master);
    nature.bus=context.createBiquadFilter();nature.bus.type='lowpass';nature.bus.frequency.value=nature.tone;nature.bus.Q.value=.5;nature.bus.connect(nature.swell);
  }
  if(!nature.loading)nature.loading=fetch(nature.url).then(response=>{if(!response.ok)throw new Error('nature sound unavailable');return response.arrayBuffer();})
    .then(data=>nature.context.decodeAudioData(data)).then(buffer=>{nature.buffer=buffer;}).catch(error=>{nature.loading=null;throw error;});
  return nature.loading;
}
function applyNatureVolume(value){if(nature.master)nature.master.gain.setTargetAtTime(value/100,nature.context.currentTime,.04);}
function scheduleNature(){
  const {context,buffer,bus,swell}=nature;if(!buffer||context.state!=='running')return;
  const now=context.currentTime,usable=buffer.duration-nature.trimStart-nature.trimEnd;
  if(nature.nextStart<now)nature.nextStart=now+.05;
  while(nature.nextStart<now+6){
    const at=nature.nextStart,span=Math.min(usable,between(nature.span)),rate=between(nature.rate),wall=span/rate,fade=Math.min(nature.fade,wall/3),room=usable-span;
    let offset=Math.random()*room;
    if(room>0&&Math.abs(offset-nature.lastOffset)<room/4)offset=(offset+room/2)%room;
    nature.lastOffset=offset;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.playbackRate.value=rate;source.connect(gain);gain.connect(bus);gain.gain.value=0;
    gain.gain.setValueCurveAtTime(fadeInCurve,at,fade);gain.gain.setValueCurveAtTime(fadeOutCurve,at+wall-fade,fade);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(at,nature.trimStart+offset,span);
    nature.nextStart=at+wall-fade;
  }
  // The first breath starts part-way up so switching the sound on is heard at once.
  let from=nature.nextBreath?0:.3;
  if(nature.nextBreath<now)nature.nextBreath=now+.05;
  while(nature.nextBreath<now+6){
    const length=between(nature.breath)*(1-from);
    swell.gain.setValueCurveAtTime(breathCurve(from,.86+Math.random()*.14),nature.nextBreath,length);
    nature.nextBreath+=length+.005;from=0;
  }
}
async function resumeNature(){
  await nature.context.resume();scheduleNature();
  if(!nature.timer)nature.timer=setInterval(scheduleNature,1000);
}
function pauseNature(){if(nature.context)nature.context.suspend();}

return Object.assign(nature,{load:loadNature,volume:applyNatureVolume,schedule:scheduleNature,resume:resumeNature,pause:pauseNature});
}
