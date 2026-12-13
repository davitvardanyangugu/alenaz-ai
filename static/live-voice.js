/* Alenaz live voice (WebRTC). Short-lived client secrets; no persistent API key in browser. */
(() => {
"use strict";
const $=id=>document.getElementById(id);
const dialog=$("liveVoiceDialog"),openButton=$("liveVoiceButton");
const closeButton=$("endLiveVoice"),muteButton=$("muteLiveVoice");
const retryButton=$("retryLiveVoice"),speakerButton=$("enableLiveAudio");
const statusLabel=$("liveVoiceState"),caption=$("liveVoiceCaption");
const player=$("liveVoiceAudio"),timerLabel=$("liveVoiceTimer");

const DEFAULT_SECONDS=600;
let peer=null,media=null,channel=null,abort=null,expiryTimer=null;
let ticker=null,connectionTimer=null,active=false,connecting=false,muted=false;
let generation=0,started=0,assistantText="";
const status=message=>{if(statusLabel)statusLabel.textContent=message;};
const visible=(el,on)=>el?.classList.toggle("hidden",!on);
const formatTime=seconds=>{
  const n=Math.max(0,Math.floor(seconds));
  return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
};
function display(speaker,text){
  if(!caption)return;
  const value=String(text||"").trim().slice(0,600);
  if(value)caption.textContent=speaker+": "+value;
}
function timeDisplay(seconds=0){
  if(timerLabel)timerLabel.textContent=formatTime(seconds)+" / "+formatTime(DEFAULT_SECONDS);
}
function setUi(show){
  visible(dialog,show);
  openButton?.setAttribute("aria-pressed",String(show&&(active||connecting)));
  openButton?.classList.toggle("live-active",show&&(active||connecting));
  if(openButton)openButton.title=show?"Live call open":"Start a live voice conversation";
  if(muteButton){muteButton.textContent="Mute mic";muteButton.setAttribute("aria-pressed","false");}
  muted=false;
}
function clean(){
  if(expiryTimer){clearTimeout(expiryTimer);expiryTimer=null;}
  if(ticker){clearInterval(ticker);ticker=null;}
  if(connectionTimer){clearTimeout(connectionTimer);connectionTimer=null;}
  if(abort){abort.abort();abort=null;}
  if(channel){try{channel.close();}catch(_){}channel=null;}
  if(peer){try{peer.close();}catch(_){}peer=null;}
  if(media){media.getTracks().forEach(track=>track.stop());media=null;}
  if(player){try{player.pause();}catch(_){}player.srcObject=null;}
  connecting=false;active=false;started=0;
}
function end(reason){
  generation++;
  clean();
  setUi(false);
  visible(retryButton,false);
  visible(speakerButton,false);
  status(reason||"Call ended.");
  if(reason&&$("voiceStatus"))$("voiceStatus").textContent=reason;
}
function fail(reason){
  generation++;
  clean();
  // Keep the dialog visible so an iPhone user can actually read the failure.
  setUi(true);
  status(reason);
  visible(retryButton,true);
  visible(speakerButton,false);
  if(caption)caption.textContent="Check your microphone permission and internet connection, or send a voice message instead.";
  if(timerLabel)timeDisplay();
}
function handleEvent(raw){
  let event;
  try{event=JSON.parse(raw);}catch(_){return;}
  switch(event?.type){
    case "session.created":
    case "session.updated":
      status("Connected. Speak naturally in your language.");break;
    case "input_audio_buffer.speech_started":
      status("Listening…");break;
    case "input_audio_buffer.speech_stopped":
      status("Thinking…");break;
    case "conversation.item.input_audio_transcription.completed":
      // Avoid browser translation of captions; show the provider's original script.
      display("You",event.transcript);break;
    case "response.created":
      assistantText="";status("Alenaz is answering…");break;
    case "response.output_audio_transcript.delta":
    case "response.audio_transcript.delta":
      assistantText+=(event.delta||"");
      display("Alenaz",assistantText);break;
    case "response.output_audio_transcript.done":
    case "response.audio_transcript.done":
      display("Alenaz",event.transcript||assistantText);break;
    case "response.done":
      status("Your turn. Keep talking.");break;
    case "error":
      status("Alenaz received an audio error. If it persists, end the call and reconnect.");break;
  }
}
function waitForIce(pc){
  if(pc.iceGatheringState==="complete")return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let timer;
    const stop=()=>{clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",check);};
    const check=()=>{if(pc.iceGatheringState==="complete"){stop();resolve();}};
    pc.addEventListener("icegatheringstatechange",check);
    timer=setTimeout(()=>{stop();reject(new Error("The microphone connection timed out."));},8000);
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
  if(!player?.srcObject){status("Waiting for Alenaz's audio stream…");return;}
  try{
    player.muted=false;
    await player.play();
    visible(speakerButton,false);
    status("Speaker enabled. You can talk now.");
  }catch(_){
    visible(speakerButton,true);
    status("Tap Enable speaker again, or allow audio playback in Safari.");
  }
}
async function start(){
  if(active||connecting){end("Call ended.");return;}
  if(window.AlenazVoice?.isRecording?.()){
    if($("voiceStatus"))$("voiceStatus").textContent="Stop the voice message recording before starting a call.";
    return;
  }
  if(!window.RTCPeerConnection||!navigator.mediaDevices?.getUserMedia){
    setUi(true);
    fail("Live calling requires HTTPS and a browser with WebRTC microphone support.");
    return;
  }
  window.AlenazVoice?.stopSpeech?.();
  const id=++generation;
  connecting=true;setUi(true);
  visible(retryButton,false);visible(speakerButton,false);
  timeDisplay();
  if(caption)caption.textContent="Listening automatically. Captions should appear in the original writing system.";
  status("Requesting microphone access…");
  try{
    const localStream=await navigator.mediaDevices.getUserMedia({
      audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}
    });
    if(id!==generation){localStream.getTracks().forEach(t=>t.stop());return;}
    media=localStream;
    status("Connecting to Alenaz's voice service…");
    const session=await fetchWithDeadline("/api/voice/realtime_session",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        mode:$("modeSelect")?.value||"auto",
        voice:window.AlenazVoice?.selected?.()||"marin"
      })
    },15000);
    const response=await session.json().catch(()=>({}));
    if(!session.ok)throw Error(response.error||"Could not start the voice service.");
    if(typeof response.client_secret!=="string" || !response.client_secret.startsWith("ek_"))
      throw Error("Voice provider did not supply a valid connection token.");
    if(id!==generation)return;

    const connection=new RTCPeerConnection();
    peer=connection;
    connection.onconnectionstatechange=()=>{
      if(id!==generation)return;
      if(connection.connectionState==="failed")fail("Voice connection failed. Check your connection and retry.");
      if(connection.connectionState==="disconnected"){
        status("Reconnecting audio…");
        if(connectionTimer)clearTimeout(connectionTimer);
        connectionTimer=setTimeout(()=>{
          if(id===generation&&connection.connectionState==="disconnected")
            fail("Audio connection was lost. Tap Retry call.");
        },6000);
      }else if(connectionTimer){clearTimeout(connectionTimer);connectionTimer=null;}
    };
    connection.ontrack=event=>{
      if(id!==generation||!player)return;
      player.srcObject=event.streams?.[0]||new MediaStream([event.track]);
      player.autoplay=true;player.playsInline=true;player.muted=false;
      void player.play().then(()=>visible(speakerButton,false))
        .catch(()=>{visible(speakerButton,true);status("Tap Enable speaker to hear Alenaz.");});
    };
    localStream.getTracks().forEach(track=>connection.addTrack(track,localStream));
    channel=connection.createDataChannel("oai-events");
    channel.addEventListener("message",ev=>handleEvent(ev.data));
    channel.addEventListener("open",()=>{if(id===generation)status("Connected. Talk naturally in your language.");});
    channel.addEventListener("close",()=>{if(id===generation&&active)fail("The voice channel closed. Tap Retry call.");});

    const offer=await connection.createOffer();
    await connection.setLocalDescription(offer);
    await waitForIce(connection);
    if(id!==generation)return;
    status("Starting the call…");
    const answer=await fetchWithDeadline("https://api.openai.com/v1/realtime/calls",{
      method:"POST",
      headers:{Authorization:"Bearer "+response.client_secret,"Content-Type":"application/sdp"},
      body:connection.localDescription.sdp,
    },18000);
    if(!answer.ok)throw Error("The voice provider could not connect the call ("+answer.status+").");
    const sdp=await answer.text();
    if(id!==generation)return;
    await connection.setRemoteDescription({type:"answer",sdp});
    if(id!==generation)return;

    connecting=false;active=true;started=Date.now();
    setUi(true);
    status("Connected. Talk naturally in your language.");
    // Client-side duration limit, not a provider-level spending or session cap.
    const maxSeconds=Math.min(600,Math.max(60,Number(response.max_seconds)||DEFAULT_SECONDS));
    const until=Date.now()+maxSeconds*1000;
    const tick=()=>{
      const elapsed=Math.floor((Date.now()-started)/1000);
      timeDisplay(elapsed);
      if(Date.now()>=until)end("Ten-minute call limit reached. Start another call if available.");
    };
    ticker=setInterval(tick,1000);tick();
    expiryTimer=setTimeout(()=>end("Ten-minute call limit reached. Start another call if available."),maxSeconds*1000);
  }catch(error){
    if(id!==generation)return;
    const message=error?.name==="NotAllowedError"?"Microphone access was denied. Allow it in Safari settings and retry."
      :error?.name==="AbortError"?"Voice connection timed out. Check your connection and retry."
      :error?.message||"Live voice is temporarily unavailable.";
    fail(message);
  }
}
openButton?.addEventListener("click",()=>{if(dialog&&!dialog.classList.contains("hidden"))end("Call ended.");else void start();});
closeButton?.addEventListener("click",()=>end("Call ended."));
retryButton?.addEventListener("click",()=>{end();void start();});
speakerButton?.addEventListener("click",()=>{void enableAudio();});
muteButton?.addEventListener("click",()=>{
  if(!media)return;
  muted=!muted;
  media.getAudioTracks().forEach(t=>{t.enabled=!muted;});
  muteButton.textContent=muted?"Unmute mic":"Mute mic";
  muteButton.setAttribute("aria-pressed",String(muted));
  status(muted?"Microphone muted.":"Microphone on. Keep talking.");
});
dialog?.addEventListener("keydown",event=>{if(event.key==="Escape")end("Call ended.");});
window.addEventListener("alenaz:before-chat-switch",()=>{if(active||connecting)end();});
window.addEventListener("pagehide",()=>{if(active||connecting)end();});
window.AlenazLiveVoice={isActive:()=>connecting||active,end};
})();
