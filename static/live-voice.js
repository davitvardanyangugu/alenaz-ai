/* Browser WebRTC live voice: true speech-to-speech with short-lived server-minted credentials.
 * Alenaz's long-lived provider key never enters the browser. No audio is stored in chat history.
 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const dialog=$("liveVoiceDialog");
  const opener=$("liveVoiceButton");
  const finish=$("endLiveVoice");
  const mute=$("muteLiveVoice");
  const label=$("liveVoiceState");
  const transcript=$("liveVoiceCaption");
  const remote=$("liveVoiceAudio");
  let pc=null, mic=null, dc=null, timeout=null, controller=null;
  let connecting=false, active=false, muted=false, runId=0, assistantText="";
  const MAX_MS=240000;

  const state = text => {if(label)label.textContent=text;};
  function setUi(on){
    opener?.setAttribute("aria-pressed",String(on));
    opener?.classList.toggle("live-active",on);
    if(opener)opener.title=on?"End live voice conversation":"Start live voice conversation";
    dialog?.classList.toggle("hidden",!on);
    if(mute){mute.textContent="Mute mic";mute.setAttribute("aria-pressed","false");}
    muted=false;
  }
  function cleanup(){
    if(timeout){clearTimeout(timeout);timeout=null;}
    if(controller){controller.abort();controller=null;}
    if(dc){try{dc.close();}catch(_){}dc=null;}
    if(pc){try{pc.close();}catch(_){}pc=null;}
    if(mic){mic.getTracks().forEach(t=>t.stop());mic=null;}
    if(remote){remote.pause();remote.srcObject=null;}
    connecting=false;active=false;
  }
  function end(reason){
    runId++;
    cleanup();
    setUi(false);
    state(reason||"Live voice call ended.");
    if(reason && $("voiceStatus"))$("voiceStatus").textContent=reason;
  }
  function displayLine(speaker,text){
    if(!transcript)return;
    const safe=String(text||"").trim().slice(0,450);
    if(safe)transcript.textContent=speaker+": "+safe;
  }
  function eventReceived(data){
    let event;
    try{event=JSON.parse(data);}catch(_){return;}
    switch(event?.type){
      case "session.created":
      case "session.updated":
        state("Connected. Speak in any supported language.");break;
      case "input_audio_buffer.speech_started":
        state("Listening to you…");break;
      case "input_audio_buffer.speech_stopped":
        state("Thinking…");break;
      case "conversation.item.input_audio_transcription.completed":
        displayLine("You",event.transcript);break;
      case "response.created":
        assistantText="";state("Alenaz is replying…");break;
      case "response.output_audio_transcript.delta":
      case "response.audio_transcript.delta":
        assistantText+=(event.delta||"");
        displayLine("Alenaz",assistantText);break;
      case "response.output_audio_transcript.done":
      case "response.audio_transcript.done":
        displayLine("Alenaz",event.transcript||assistantText);break;
      case "response.done":
        state("Your turn. Keep talking or interrupt.");break;
      case "error":
        state("Live audio error. End the call and try again.");break;
    }
  }
  function waitForIce(peer){
    if(peer.iceGatheringState==="complete")return Promise.resolve();
    return new Promise((resolve,reject)=>{
      let timeoutId;
      function done(){clearTimeout(timeoutId);peer.removeEventListener("icegatheringstatechange",check);resolve();}
      function check(){if(peer.iceGatheringState==="complete")done();}
      peer.addEventListener("icegatheringstatechange",check);
      timeoutId=setTimeout(()=>{peer.removeEventListener("icegatheringstatechange",check);reject(new Error("Couldn't establish a microphone connection."));},10000);
    });
  }
  async function start(){
    if(active||connecting){end("Live voice call ended.");return;}
    if(window.AlenazVoice?.isRecording?.()){
      state("Stop recording your voice message before starting live talk.");return;
    }
    if(!window.RTCPeerConnection||!navigator.mediaDevices?.getUserMedia){
      state("Live calls require HTTPS, microphone permission and a modern browser.");
      if($("voiceStatus"))$("voiceStatus").textContent="Live voice is unavailable in this browser.";
      return;
    }
    window.AlenazVoice?.stopSpeech?.();
    const id=++runId;
    connecting=true;
    setUi(true);
    if(transcript)transcript.textContent="Your audio is sent securely to the AI provider for this live call.";
    state("Allow microphone access to connect…");
    controller=new AbortController();
    try{
      mic=await navigator.mediaDevices.getUserMedia({
        audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}
      });
      if(id!==runId){mic.getTracks().forEach(t=>t.stop());return;}
      state("Preparing secure live audio…");
      const response=await fetch("/api/voice/realtime_session",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          mode:$("modeSelect")?.value||"auto",
          voice:window.AlenazVoice?.selected?.()||"marin"
        }),
        signal:controller.signal
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Live voice cannot connect right now.");
      if(!data.client_secret || typeof data.client_secret!=="string")
        throw new Error("The voice service returned no connection token.");
      if(id!==runId)return;

      pc=new RTCPeerConnection();
      pc.onconnectionstatechange=()=>{
        if(id!==runId)return;
        if(pc.connectionState==="failed"||pc.connectionState==="disconnected"){
          end("Live connection lost. You can start a new call.");
        }
      };
      pc.ontrack=event=>{
        if(!remote||id!==runId)return;
        remote.srcObject=event.streams?.[0]||new MediaStream([event.track]);
        remote.play().catch(()=>state("Tap the play audio control if your browser blocks sound."));
      };
      mic.getTracks().forEach(track=>pc.addTrack(track,mic));
      dc=pc.createDataChannel("oai-events");
      dc.addEventListener("message",e=>eventReceived(e.data));
      dc.addEventListener("open",()=>state("Connected. Talk naturally; Alenaz will answer aloud."));
      dc.addEventListener("close",()=>{if(id===runId&&active)end("Live voice connection closed.");});

      const offer=await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIce(pc);
      if(id!==runId)return;
      state("Connecting voice call…");
      const answer=await fetch("https://api.openai.com/v1/realtime/calls",{
        method:"POST",
        headers:{
          Authorization:"Bearer "+data.client_secret,
          "Content-Type":"application/sdp"
        },
        body:pc.localDescription.sdp,
        signal:controller.signal
      });
      if(!answer.ok)throw new Error("The provider couldn't start this live voice session.");
      const sdp=await answer.text();
      if(id!==runId)return;
      await pc.setRemoteDescription({type:"answer",sdp});
      connecting=false;active=true;
      state("Connected. Speak in your language.");
      timeout=setTimeout(()=>end("Live call limit reached (4 minutes). Start another if available."),MAX_MS);
    }catch(err){
      if(id!==runId)return;
      const msg=err?.name==="NotAllowedError"?"Microphone permission was denied. Enable it in your browser settings."
        :err?.name==="AbortError"?"The connection was canceled."
        :err?.message||"Live voice is temporarily unavailable.";
      end(msg);
    }
  }
  opener?.addEventListener("click",()=>{void start();});
  finish?.addEventListener("click",()=>end("Live voice call ended."));
  mute?.addEventListener("click",()=>{
    if(!mic)return;
    muted=!muted;
    mic.getAudioTracks().forEach(t=>{t.enabled=!muted;});
    mute.textContent=muted?"Unmute mic":"Mute mic";
    mute.setAttribute("aria-pressed",String(muted));
    state(muted?"Microphone muted.":"Microphone on. Keep talking.");
  });
  dialog?.addEventListener("keydown",event=>{if(event.key==="Escape")end("Live voice call ended.");});
  window.addEventListener("alenaz:before-chat-switch",()=>{if(active||connecting)end("Live voice call ended.");});
  window.addEventListener("pagehide",()=>{if(active||connecting)end();});
  window.AlenazLiveVoice={isActive:()=>connecting||active,end};
})();
