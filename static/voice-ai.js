/* Alenaz AI voice: spoken text and short recordings sent to the configured AI provider. */
(function () {
"use strict";
const $=id=>document.getElementById(id);
const VOICES=["marin","cedar","coral","alloy","sage","nova"];
const ARMENIAN_VARIANTS=["auto","eastern","western"];
const ARMENIAN_VARIANT_KEY="alenaz_armenian_voice_variant_v1";
let armenianVariant="auto";
try{
  const saved=localStorage.getItem(ARMENIAN_VARIANT_KEY);
  if(ARMENIAN_VARIANTS.includes(saved))armenianVariant=saved;
}catch(_){}
const variantChoice=$("armenianVoiceVariant");
if(variantChoice)variantChoice.value=armenianVariant;
variantChoice?.addEventListener("change",()=>{
  if(!ARMENIAN_VARIANTS.includes(variantChoice.value))return;
  armenianVariant=variantChoice.value;
  try{localStorage.setItem(ARMENIAN_VARIANT_KEY,armenianVariant);}catch(_){}
  stopSpeech();
});
let voice="marin";
try {const stored=localStorage.getItem("alenaz_ai_voice_v1");if(VOICES.includes(stored))voice=stored;}catch(_){}
const choice=$("aiVoiceChoice");
if(choice)choice.value=voice;
choice?.addEventListener("change",()=>{
  if(!VOICES.includes(choice.value))return;
  voice=choice.value;
  try{localStorage.setItem("alenaz_ai_voice_v1",voice);}catch(_){}
  status("noteVoiceSelected");
});
const t=key=>window.AlenazLanguages?.translate?.(key)||key;
let lastStatusKey="";
function status(key){
  lastStatusKey=key||"";
  if($("voiceStatus"))$("voiceStatus").textContent=key?t(key):"";
}
function updateVoiceButton(){
  const btn=$("voiceButton");if(!btn)return;
  const key=recording?"guiStopRecording":"guiRecord";
  btn.title=t(key);btn.setAttribute("aria-label",t(key));
}
window.addEventListener("alenaz:language-changed",()=>{status(lastStatusKey);updateVoiceButton();});
window.addEventListener("alenaz:ui-translated",()=>{status(lastStatusKey);updateVoiceButton();});
function readable(input){
  return String(input||"")
    .replace(/!\[[^\]]*\]\([^)]*\)/g,"")
    .replace(/\[([^\]]{1,180})\]\(https?:\/\/[^)]+\)/g,"$1")
    .replace(/https?:\/\/\S+/g,"")
    .replace(/\x60{1,3}/g,"")
    .replace(/[\\*_#>~|]/g," ")
    .replace(/\p{Extended_Pictographic}/gu,"")
    .replace(/[\uFE0E\uFE0F]/g,"")
    .replace(/\[\d+\]/g,"")
    .replace(/[ \t]{2,}/g," ").trim().slice(0,1300);
}
// Keep completed clips in RAM so Listen can be replayed without additional AI charges.
// Nothing is saved to disk or shared with another session. The cache is bounded.
const VOICE_CACHE_MAX_ITEMS = 16;
const VOICE_CACHE_MAX_BYTES = 10 * 1024 * 1024;
const voiceCache = new Map();
let voiceCacheBytes = 0;
function cachedClip(key) {
  const clip = voiceCache.get(key);
  if (clip) {
    voiceCache.delete(key);
    voiceCache.set(key, clip); // Recently used first when evicting.
  }
  return clip || null;
}
function rememberClip(key, clip) {
  if (!clip || !clip.size || clip.size > VOICE_CACHE_MAX_BYTES) return;
  if (voiceCache.has(key)) {
    voiceCacheBytes -= voiceCache.get(key).size;
    voiceCache.delete(key);
  }
  while (voiceCache.size && (voiceCache.size >= VOICE_CACHE_MAX_ITEMS || voiceCacheBytes + clip.size > VOICE_CACHE_MAX_BYTES)) {
    const oldest = voiceCache.keys().next().value;
    voiceCacheBytes -= voiceCache.get(oldest).size;
    voiceCache.delete(oldest);
  }
  voiceCache.set(key, clip);
  voiceCacheBytes += clip.size;
}
let player=null,url=null,abort=null,activeButton=null;
let playbackGeneration=0;
function stopSpeech(){
  playbackGeneration++;
  if(abort){abort.abort();abort=null;}
  if(player){
    const previous=player;player=null;
    previous.onended=null;previous.onerror=null;previous.onstalled=null;previous.onwaiting=null;previous.onplaying=null;
    try{previous.pause();previous.removeAttribute?.("src");previous.load?.();}catch(_){}
  }
  if(url){try{URL.revokeObjectURL(url);}catch(_){}url=null;}
  if(activeButton){activeButton.textContent=t("guiListen");activeButton.disabled=false;activeButton.setAttribute("aria-pressed","false");activeButton=null;}
}
async function play(input,button){
  if(button&&button===activeButton){stopSpeech();status("notePlaybackStopped");return;}
  stopSpeech();
  const generation=playbackGeneration;
  const text=readable(input);
  if(!text){status("noteNoText");return;}
  activeButton=button||null;
  if(button){button.textContent=t("guiStopListen");button.setAttribute("aria-pressed","true");}
  const rate=window.AlenazPremiumLab?.voiceRate?.()||1;
  const cacheKey=JSON.stringify([voice,armenianVariant,rate,text]);
  const fromCache=cachedClip(cacheKey);
  status(fromCache?"noteReplaying":"noteGenerating");
  abort=new AbortController();
  const signal=abort.signal;
  try{
    let blob=fromCache;
    if(!blob){
      const resp=await fetch("/api/voice/speak",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({text,voice,speed:rate,armenian_variant:armenianVariant}),signal
      });
      if(!resp.ok)throw new Error("noteVoiceUnavailable");
      blob=await resp.blob();
      if(signal.aborted)return;
      rememberClip(cacheKey,blob);
    }
    if(signal.aborted||generation!==playbackGeneration)return;
    if(!blob?.size){status("noteAudioError");stopSpeech();return;}
    url=URL.createObjectURL(blob);
    const audio=new Audio();
    player=audio;
    audio.preload="auto";
    audio.src=url;
    audio.onended=()=>{if(generation===playbackGeneration){stopSpeech();status("");}};
    audio.onerror=()=>{if(generation===playbackGeneration){stopSpeech();status("noteAudioError");}};
    audio.onstalled=()=>{if(generation===playbackGeneration)status("noteAudioInterrupted");};
    audio.onwaiting=()=>{if(generation===playbackGeneration)status("noteAudioInterrupted");};
    audio.onplaying=()=>{if(generation===playbackGeneration)status(fromCache?"notePlayingCache":"notePlayingNew");};
    await audio.play();
    if(signal.aborted||generation!==playbackGeneration)return;
    status(fromCache?"notePlayingCache":"notePlayingNew");
  }catch(err){
    if(!signal.aborted && generation===playbackGeneration){
      stopSpeech();
      status(err.name==="NotAllowedError"?"noteVoiceRetry":"noteVoiceUnavailable");
    }
  }finally{if(abort?.signal===signal)abort=null;}
}
let recorder=null,stream=null,chunks=[],timer=null,recording=false,busy=false,pendingVoiceTurn=false;
function resetMic(){
  recording=false;
  if(timer){clearTimeout(timer);timer=null;}
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  const b=$("voiceButton");
  if(b){b.classList?.toggle?.("is-recording",false);b.setAttribute("aria-pressed","false");updateVoiceButton();}
}
function mimeForRecorder(){
  const types=["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/ogg"];
  return types.find(type=>window.MediaRecorder?.isTypeSupported?.(type))||"";
}
async function transcribe(blob,mime){
  const button=$("voiceButton");busy=true;if(button)button.disabled=true;
  status("noteTranscribing");
  try{
    if(!blob.size)throw Error("noteEmpty");
    if(blob.size>2*1024*1024)throw Error("noteTooLarge");
    const ext=mime.includes("mp4")?"m4a":mime.includes("ogg")?"ogg":"webm";
    const data=new FormData();
    data.append("audio",blob,"recording."+ext);
    data.append("armenian_variant",armenianVariant);
    const resp=await fetch("/api/voice/transcribe",{method:"POST",body:data});
    const answer=await resp.json().catch(()=>({}));
    if(!resp.ok)throw Error(answer.error||"noteTranscriptionUnavailable");
    const transcript=String(answer.text||"").trim();
    if(!transcript)throw Error("noteNoClearSpeech");
    const input=$("promptInput");
    const canAutoSend = !!input && !input.value.trim() && !$("sendButton")?.classList.contains("stop-button");
    if(input){
      input.value=input.value.trim()?input.value.trim()+"\n"+transcript:transcript;
      input.dispatchEvent(new Event("input",{bubbles:true}));
    }
    if(canAutoSend){
      pendingVoiceTurn=true;
      status("noteSent");
      $("sendButton")?.click();
    } else {
      status("noteDraft");
      input?.focus();
    }
  }catch(err){const known=new Set(["noteEmpty","noteTooLarge","noteTranscriptionUnavailable","noteNoClearSpeech"]);status(known.has(err?.message)?err.message:"noteVoiceError");}
  finally{
    busy=false;
    if(button)button.disabled=!!$("sendButton")?.classList.contains("stop-button");
    resetMic();
  }
}
function stopRecording(){
  if(recorder?.state!=="recording")return;
  recorder.stop();status("noteProcessing");
}
async function toggleRecording(){
  if(busy)return;
  if(window.AlenazLiveVoice?.isActive?.()){
    status("noteEndLiveFirst");return;
  }
  if(recording){stopRecording();return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    status("noteMicUnsupported");
    return;
  }
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const preferred=mimeForRecorder();
    recorder=new MediaRecorder(stream,preferred?{mimeType:preferred}:undefined);
    const mime=(recorder.mimeType||preferred||"audio/webm").split(";")[0];
    chunks=[];
    recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
    recorder.onerror=()=>{resetMic();status("noteMicFailed");};
    recorder.onstop=()=>{
      const blob=new Blob(chunks,{type:mime});
      chunks=[];recorder=null;resetMic();void transcribe(blob,mime);
    };
    recorder.start();recording=true;
    const button=$("voiceButton");
    if(button){button.classList?.toggle?.("is-recording",true);button.setAttribute("aria-pressed","true");updateVoiceButton();}
    status("noteRecording");
    timer=setTimeout(stopRecording,20000);
  }catch(_){resetMic();status("noteMicDenied");}
}
window.addEventListener("alenaz:voice-reply", event=>{
  const response = event?.detail?.text;
  if(response)void play(response);
});
updateVoiceButton();
window.AlenazVoice={play,stopSpeech,toggleRecording,selected:()=>voice,
  armenianVariant:()=>armenianVariant,
  consumePendingVoiceTurn:()=>{const active=pendingVoiceTurn;pendingVoiceTurn=false;return active;},
  isRecording:()=>recording||busy};
})();