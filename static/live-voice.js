/* Alenaz live voice (WebRTC). Short-lived client secrets; no persistent API key in browser. */
(() => {
"use strict";
const $=id=>document.getElementById(id);
const dialog=$("liveVoiceDialog"),openButton=$("liveVoiceButton");
const closeButton=$("endLiveVoice"),muteButton=$("muteLiveVoice");
const retryButton=$("retryLiveVoice"),speakerButton=$("enableLiveAudio");
const statusLabel=$("liveVoiceState"),caption=$("liveVoiceCaption");
const player=$("liveVoiceAudio"),timerLabel=$("liveVoiceTimer");
const qualityChoice=$("liveVoiceQuality");
const qualityKey="alenaz_voice_quality_v1";
const allowedQualities=new Set(["balanced","smart"]);
let voiceQuality="balanced";
try{
  const saved=window.localStorage?.getItem(qualityKey);
  if(allowedQualities.has(saved))voiceQuality=saved;
}catch(_){}
if(qualityChoice){
  qualityChoice.value=voiceQuality;
  qualityChoice.addEventListener("change",()=>{
    if(!allowedQualities.has(qualityChoice.value))return;
    voiceQuality=qualityChoice.value;
    try{window.localStorage?.setItem(qualityKey,voiceQuality);}catch(_){}
  });
}

let peer=null,media=null,channel=null,abort=null;
let ticker=null,connectionTimer=null,active=false,connecting=false,muted=false;
let generation=0,started=0,assistantText="",assistantContinuations=0;
const t=key=>window.AlenazLanguages?.translate?.(key)||key;
let currentStatusKey="liveConnecting",captionKey=null,lastSpeaker=null,lastSpokenText="";
function status(key){currentStatusKey=key;if(statusLabel)statusLabel.textContent=t(key);}
function captionStatus(key){captionKey=key;lastSpeaker=null;lastSpokenText="";if(caption)caption.textContent=t(key);}
function setControl(el,key){
  if(!el)return;
  const child=el.querySelector?.(".gui-button-label");
  if(child){child.setAttribute("data-alenaz-i18n",key);child.textContent=t(key);}
  else el.textContent=t(key);
}
function refreshLanguage(){
  status(currentStatusKey);
  if(captionKey)captionStatus(captionKey);
  else if(lastSpeaker)display(lastSpeaker,lastSpokenText);
  if(openButton){openButton.title=t(active||connecting?"guiCallOpen":"guiStartCall");openButton.setAttribute("aria-label",openButton.title);}
  setControl(muteButton,muted?"guiUnmute":"guiMute");
  setControl(closeButton,"guiEndCall");setControl(retryButton,"guiRetryCall");setControl(speakerButton,"guiSpeaker");
}
window.addEventListener("alenaz:language-changed",refreshLanguage);
window.addEventListener("alenaz:ui-translated",refreshLanguage);
const visible=(el,on)=>el?.classList.toggle("hidden",!on);
const formatTime=seconds=>{
  const n=Math.max(0,Math.floor(seconds));
  return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
};
function display(speaker,text){
  if(!caption)return;
  const value=String(text||"").trim().slice(0,600);
  if(value){captionKey=null;lastSpeaker=speaker;lastSpokenText=value;caption.textContent=t(speaker)+": "+value;}
}
function timeDisplay(seconds=0){
  if(timerLabel)timerLabel.textContent=formatTime(seconds);
}
function setUi(show){
  visible(dialog,show);
  openButton?.setAttribute("aria-pressed",String(show&&(active||connecting)));
  openButton?.classList.toggle("live-active",show&&(active||connecting));
  if(openButton){openButton.title=t(show?"guiCallOpen":"guiStartCall");openButton.setAttribute("aria-label",openButton.title);}
  if(muteButton){muteButton.setAttribute("aria-pressed","false");setControl(muteButton,"guiMute");}
  muted=false;
}
function clean(){
  if(ticker){clearInterval(ticker);ticker=null;}
  if(connectionTimer){clearTimeout(connectionTimer);connectionTimer=null;}
  if(abort){abort.abort();abort=null;}
  if(channel){try{channel.close();}catch(_){}channel=null;}
  if(peer){try{peer.close();}catch(_){}peer=null;}
  if(media){media.getTracks().forEach(track=>track.stop());media=null;}
  if(player){
    player.onwaiting=null;player.onstalled=null;player.onplaying=null;
    try{player.pause();}catch(_){}
    player.srcObject=null;
  }
  connecting=false;active=false;started=0;assistantContinuations=0;
}
function end(reason){
  generation++;
  clean();
  setUi(false);
  visible(retryButton,false);
  visible(speakerButton,false);
  status(reason||"liveEnded");
  if(reason&&$("voiceStatus"))$("voiceStatus").textContent=t(reason);
}
function fail(reason){
  generation++;
  clean();
  // Keep the dialog visible so an iPhone user can actually read the failure.
  setUi(true);
  status(reason);
  visible(retryButton,true);
  visible(speakerButton,false);
  captionStatus("liveCheckPermission");
  if(timerLabel)timeDisplay();
}
function handleEvent(raw){
  let event;
  try{event=JSON.parse(raw);}catch(_){return;}
  switch(event?.type){
    case "session.created":
    case "session.updated":
      status("liveConnected");break;
    case "input_audio_buffer.speech_started":
      assistantContinuations=0;
      status("liveListening");break;
    case "input_audio_buffer.speech_stopped":
      status("liveThinking");break;
    case "conversation.item.input_audio_transcription.completed":
      // Avoid browser translation of captions; show the provider's original script.
      display("guiYou",event.transcript);break;
    case "response.created":
      assistantText="";status("liveAnswering");break;
    case "response.output_audio_transcript.delta":
    case "response.audio_transcript.delta":
      assistantText+=(event.delta||"");
      display("Alenaz",assistantText);break;
    case "response.output_audio_transcript.done":
    case "response.audio_transcript.done":
      display("Alenaz",event.transcript||assistantText);break;
    case "response.done": {
      const incomplete=event.response?.status==="incomplete" &&
        event.response?.status_details?.reason==="max_output_tokens";
      // A lengthy answer may still reach the model's hard per-response token
      // ceiling. Attempt one in-conversation continuation rather than cutting
      // off. Never retry indefinitely or on unrelated failures.
      if(incomplete && assistantContinuations<1 && channel?.readyState==="open"){
        assistantContinuations++;
        status("liveContinuing");
        try{
          channel.send(JSON.stringify({
            type:"response.create",
            response:{
              output_modalities:["audio"],
              instructions:"Continue the immediately preceding unfinished answer without repeating the beginning. Finish the explanation coherently, in the same spoken language, and end complete sentences."
            }
          }));
        }catch(_){status("liveAnswerIncomplete");}
      }else{
        status(incomplete?"liveAnswerIncomplete":"liveYourTurn");
      }
      break;
    }
    case "error":
      status("liveAudioError");break;
  }
}
function waitForIce(pc){
  if(pc.iceGatheringState==="complete")return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let timer;
    const stop=()=>{clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",check);};
    const check=()=>{if(pc.iceGatheringState==="complete"){stop();resolve();}};
    pc.addEventListener("icegatheringstatechange",check);
    timer=setTimeout(()=>{stop();reject(new Error("liveIceTimeout"));},8000);
  });
}
async function fetchWithDeadline(url,options,ms){
  const controller=new AbortController();
  abort=controller;
  const t=setTimeout(()=>controller.abort(),ms);
  try{return await fetch(url,{...options,signal:controller.signal});}
  finally{clearTimeout(t);if(abort===controller)abort=null;}
}
async function enableAudio(){
  if(!player?.srcObject){status("liveAudioWait");return;}
  try{
    player.muted=false;
    await player.play();
    visible(speakerButton,false);
    status("liveSpeakerEnabled");
  }catch(_){
    visible(speakerButton,true);
    status("liveTapSpeaker");
  }
}
async function start(){
  if(active||connecting){end("liveEnded");return;}
  if(window.AlenazVoice?.isRecording?.()){
    if($("voiceStatus"))$("voiceStatus").textContent=t("liveRecordingFirst");
    return;
  }
  if(!window.RTCPeerConnection||!navigator.mediaDevices?.getUserMedia){
    setUi(true);
    fail("liveUnsupported");
    return;
  }
  window.AlenazVoice?.stopSpeech?.();
  const id=++generation;
  connecting=true;setUi(true);
  visible(retryButton,false);visible(speakerButton,false);
  timeDisplay();
  captionStatus("liveIntroCaption");
  status("liveRequestingMic");
  try{
    const localStream=await navigator.mediaDevices.getUserMedia({
      audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}
    });
    if(id!==generation){localStream.getTracks().forEach(t=>t.stop());return;}
    media=localStream;
    status("liveStartingService");
    const session=await fetchWithDeadline("/api/voice/realtime_session",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        mode:$("modeSelect")?.value||"auto",
        voice:window.AlenazVoice?.selected?.()||"marin",
        armenian_variant:window.AlenazVoice?.armenianVariant?.()||"auto",
        quality:voiceQuality,
        language:window.AlenazLanguages?.get?.()||"en"
      })
    },15000);
    const response=await session.json().catch(()=>({}));
    if(!session.ok)throw Error(session.status===429?"liveRateLimited":voiceQuality==="smart"?"liveSmartUnavailable":"liveVoiceStartFailed");
    if(typeof response.client_secret!=="string" || !response.client_secret.startsWith("ek_"))
      throw Error("liveInvalidToken");
    if(id!==generation)return;

    const connection=new RTCPeerConnection();
    peer=connection;
    connection.onconnectionstatechange=()=>{
      if(id!==generation)return;
      if(connection.connectionState==="failed")fail("liveRetryNetwork");
      if(connection.connectionState==="disconnected"){
        status("liveReconnecting");
        if(connectionTimer)clearTimeout(connectionTimer);
        connectionTimer=setTimeout(()=>{
          if(id===generation&&connection.connectionState==="disconnected")
            fail("liveConnectionLost");
        },10000);
      }else if(connectionTimer){clearTimeout(connectionTimer);connectionTimer=null;}
    };
    connection.ontrack=event=>{
      if(id!==generation||!player)return;
      player.srcObject=event.streams?.[0]||new MediaStream([event.track]);
      player.autoplay=true;player.playsInline=true;player.muted=false;
      // Safari may suspend audio on an output route or visibility change.
      const audioInterrupted=()=>{
        if(id!==generation || !(active||connecting))return;
        visible(speakerButton,true);
        status("liveAudioInterrupted");
      };
      player.onwaiting=audioInterrupted;
      player.onstalled=audioInterrupted;
      player.onplaying=()=>{if(id===generation){visible(speakerButton,false);status("liveConnected");}};
      event.track?.addEventListener?.("mute",audioInterrupted);
      event.track?.addEventListener?.("unmute",()=>{
        if(id===generation && (active||connecting))status("liveConnected");
      });
      void player.play().then(()=>visible(speakerButton,false))
        .catch(()=>{if(id===generation){visible(speakerButton,true);status("liveSpeakerNeeded");}});
    };
    localStream.getTracks().forEach(track=>connection.addTrack(track,localStream));
    channel=connection.createDataChannel("oai-events");
    channel.addEventListener("message",ev=>handleEvent(ev.data));
    channel.addEventListener("open",()=>{if(id===generation)status("liveConnected");});
    channel.addEventListener("close",()=>{if(id===generation&&active)fail("liveChannelClosed");});

    const offer=await connection.createOffer();
    await connection.setLocalDescription(offer);
    await waitForIce(connection);
    if(id!==generation)return;
    status("liveStartingCall");
    const answer=await fetchWithDeadline("https://api.openai.com/v1/realtime/calls",{
      method:"POST",
      headers:{Authorization:"Bearer "+response.client_secret,"Content-Type":"application/sdp"},
      body:connection.localDescription.sdp,
    },18000);
    if(!answer.ok)throw Error("liveProviderFailed");
    const sdp=await answer.text();
    if(id!==generation)return;
    await connection.setRemoteDescription({type:"answer",sdp});
    if(id!==generation)return;

    connecting=false;active=true;started=Date.now();
    setUi(true);
    status("liveConnected");
    // Display elapsed time only; do not end the call at an arbitrary browser
    // countdown. The provider may end its own session after up to 60 minutes.
    const tick=()=>timeDisplay(Math.floor((Date.now()-started)/1000));
    ticker=setInterval(tick,1000);tick();
  }catch(error){
    if(id!==generation)return;
    const valid=new Set(["liveVoiceStartFailed","liveSmartUnavailable","liveRateLimited","liveInvalidToken","liveProviderFailed","liveIceTimeout"]);
    const message=error?.name==="NotAllowedError"?"liveMicDenied"
      :error?.name==="AbortError"?"liveTimeout"
      :valid.has(error?.message)?error.message:"liveUnavailable";
    fail(message);
  }
}
openButton?.addEventListener("click",()=>{if(dialog&&!dialog.classList.contains("hidden"))end("liveEnded");else void start();});
closeButton?.addEventListener("click",()=>end("liveEnded"));
retryButton?.addEventListener("click",()=>{end();void start();});
speakerButton?.addEventListener("click",()=>{void enableAudio();});
muteButton?.addEventListener("click",()=>{
  if(!media)return;
  muted=!muted;
  media.getAudioTracks().forEach(t=>{t.enabled=!muted;});
  setControl(muteButton,muted?"guiUnmute":"guiMute");
  muteButton.setAttribute("aria-pressed",String(muted));
  status(muted?"liveMicMuted":"liveMicOn");
});
dialog?.addEventListener("keydown",event=>{if(event.key==="Escape")end("liveEnded");});
window.addEventListener("alenaz:before-chat-switch",()=>{if(active||connecting)end();});
window.addEventListener("pagehide",()=>{if(active||connecting)end();});
document.addEventListener?.("visibilitychange",()=>{
  if(document.visibilityState!=="visible" || !active || !player?.srcObject)return;
  if(player.paused){visible(speakerButton,true);status("liveAudioInterrupted");}
});
refreshLanguage();
window.AlenazLiveVoice={isActive:()=>connecting||active,end,quality:()=>voiceQuality};
})();
