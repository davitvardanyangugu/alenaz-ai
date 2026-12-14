/** Mocked WebRTC behavior: no microphone, network, or paid API calls. */
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../static/live-voice.js"),"utf8");

class Element {
  constructor(id){
    this.id=id;this.listeners={};this.attributes={};this.textContent="";this.title="";
    this.classList={
      values:new Set(["hidden"]),
      add(k){this.values.add(k)},remove(k){this.values.delete(k)},
      contains(k){return this.values.has(k)},
      toggle(k,enabled){if(enabled)this.add(k);else this.remove(k);}
    };
    this.pause=()=>{};
    this.play=async()=>{};
  }
  addEventListener(k,fn){(this.listeners[k]||=[]).push(fn)}
  click(){for(const fn of this.listeners.click||[])fn({target:this})}
  setAttribute(k,v){this.attributes[k]=v}
}
function setup({failToken=false}={}){
  const elements=new Map(),tracks=[{enabled:true,stopped:false,stop(){this.stopped=true;}}],events={};
  const get=id=>elements.get(id)||(elements.set(id,new Element(id)),elements.get(id));
  const requests=[];
  let peer=null,language="en";
  const UI={
    en:{guiYou:"You",guiMute:"Mute mic",guiUnmute:"Unmute mic",guiEndCall:"End call",
      liveVoiceStartFailed:"Unable to start live voice.",liveConnected:"Connected. Speak naturally in your language.",
      liveListening:"Listening…",liveThinking:"Thinking…"},
    hy:{guiYou:"Դու",guiMute:"Անջատել խոսափողը",guiUnmute:"Միացնել խոսափողը",
      guiEndCall:"Ավարտել զանգը",liveVoiceStartFailed:"Չհաջողվեց գործարկել ձայնային ծառայությունը։",
      liveConnected:"Կապը հաստատված է։ Խոսիր քո լեզվով։",liveListening:"Լսում եմ…",liveThinking:"Մտածում եմ…"}
  };
  class Channel{
    constructor(){this.listeners={};this.readyState="open";this.sent=[]}
    send(value){this.sent.push(JSON.parse(value))}
    addEventListener(name,fn){(this.listeners[name]||=[]).push(fn)}
    close(){for(const fn of this.listeners.close||[])fn();}
  }
  class Peer{
    constructor(){peer=this;this.iceGatheringState="complete";this.connectionState="new";this.channel=new Channel();this.closed=false}
    addTrack(){}
    createDataChannel(){return this.channel}
    async createOffer(){return {type:"offer",sdp:"mock-sdp-offer"}}
    async setLocalDescription(desc){this.localDescription=desc}
    async setRemoteDescription(desc){this.remoteDescription=desc}
    close(){this.closed=true}
    addEventListener(){}
    removeEventListener(){}
  }
  const context=vm.createContext({
    document:{getElementById:get},
    window:{
      RTCPeerConnection:Peer,
      AlenazVoice:{selected:()=>"marin",armenianVariant:()=>"western",stopSpeech(){},isRecording:()=>false},
      AlenazLanguages:{translate:key=>(UI[language]||UI.en)[key]||key},
      addEventListener:(k,fn)=>(events[k]||=[]).push(fn)
    },
    navigator:{mediaDevices:{getUserMedia:async()=>({
      getTracks:()=>tracks,getAudioTracks:()=>tracks
    })}},
    RTCPeerConnection:Peer,
    MediaStream:class{},
    AbortController,clearTimeout,setTimeout,clearInterval,setInterval,
    fetch:async(url,options)=>{
      requests.push({url,options});
      if(url==="/api/voice/realtime_session")return {
        ok:!failToken,json:async()=>failToken?({error:"Unable to start live voice."}):({client_secret:"ek_mock_123",provider_max_seconds:3600})
      };
      if(url==="https://api.openai.com/v1/realtime/calls")return {
        ok:true,text:async()=>"mock-sdp-answer"
      };
      throw Error("Unexpected fetch");
    },
  });
  vm.runInContext(code,context);
  return {context,get,events,tracks,requests,peer:()=>peer,
    setLanguage(code){language=code;for(const fn of events["alenaz:language-changed"]||[])fn({detail:{language:code}});}
  };
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
test("live call obtains short-lived token, connects WebRTC, mutes and releases microphone",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  assert.equal(x.requests.length,2);
  assert.equal(x.requests[0].url,"/api/voice/realtime_session");
  assert.deepEqual(JSON.parse(x.requests[0].options.body),{mode:"auto",voice:"marin",armenian_variant:"western",quality:"balanced",language:"en"});
  assert.equal(x.requests[1].url,"https://api.openai.com/v1/realtime/calls");
  assert.equal(x.requests[1].options.headers.Authorization,"Bearer ek_mock_123");
  assert.equal(x.peer().remoteDescription.sdp,"mock-sdp-answer");
  assert.equal(x.get("liveVoiceTimer").textContent,"00:00");
  assert.doesNotMatch(code,/expiryTimer|DEFAULT_SECONDS/);
  assert.equal(x.get("liveVoiceButton").attributes["aria-pressed"],"true");
  x.get("muteLiveVoice").click();
  assert.equal(x.tracks[0].enabled,false);
  x.get("muteLiveVoice").click();
  assert.equal(x.tracks[0].enabled,true);
  x.get("endLiveVoice").click();
  assert.equal(x.peer().closed,true);
  assert.equal(x.tracks[0].stopped,true);
  assert.equal(x.get("liveVoiceButton").attributes["aria-pressed"],"false");
});
test("chat navigation ends an open live call",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  for(const listener of x.events["alenaz:before-chat-switch"]||[])listener({});
  assert.equal(x.tracks[0].stopped,true);
  assert.equal(x.peer().closed,true);
});

test("voice service errors stay visible with a retry action, rather than flashing away",async()=>{
  const x=setup({failToken:true});
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  assert.equal(x.get("liveVoiceDialog").classList.contains("hidden"),false);
  assert.equal(x.get("retryLiveVoice").classList.contains("hidden"),false);
  assert.match(x.get("liveVoiceState").textContent,/Unable to start live voice/);
  assert.equal(x.tracks[0].stopped,true);
  x.get("endLiveVoice").click();
  assert.equal(x.get("liveVoiceDialog").classList.contains("hidden"),true);
});
test("captions remain native script, not automatically translated",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  const event={type:"conversation.item.input_audio_transcription.completed",transcript:"Բարև աշխարհ"};
  x.peer().channel.listeners.message[0]({data:JSON.stringify(event)});
  assert.equal(x.get("liveVoiceCaption").textContent,"You: Բարև աշխարհ");
  x.get("endLiveVoice").click();
});

test("live voice UI changes to Armenian without translating the actual spoken transcript",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  const event={type:"conversation.item.input_audio_transcription.completed",transcript:"Բարև աշխարհ"};
  x.peer().channel.listeners.message[0]({data:JSON.stringify(event)});
  x.setLanguage("hy");
  assert.equal(x.get("liveVoiceCaption").textContent,"Դու: Բարև աշխարհ");
  assert.equal(x.get("liveVoiceState").textContent,"Կապը հաստատված է։ Խոսիր քո լեզվով։");
  assert.equal(x.get("muteLiveVoice").textContent,"Անջատել խոսափողը");
  x.get("muteLiveVoice").click();
  assert.equal(x.get("muteLiveVoice").textContent,"Միացնել խոսափողը");
  x.get("endLiveVoice").click();
});

test("iPhone audio interruption offers a manual speaker recovery control",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  const track={addEventListener(){}};
  x.peer().ontrack({streams:[{id:"remote-stream"}],track});
  x.get("liveVoiceAudio").onwaiting();
  assert.equal(x.get("enableLiveAudio").classList.contains("hidden"),false);
  x.get("enableLiveAudio").click();
  await tick();
  assert.equal(x.get("enableLiveAudio").classList.contains("hidden"),true);
  x.get("endLiveVoice").click();
});

test("token-truncated speech automatically continues once and never loops endlessly",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  const message=event=>x.peer().channel.listeners.message[0]({data:JSON.stringify(event)});
  const incomplete={type:"response.done",response:{
    status:"incomplete",status_details:{reason:"max_output_tokens"}
  }};
  message(incomplete);
  assert.equal(x.peer().channel.sent.length,1);
  assert.equal(x.peer().channel.sent[0].type,"response.create");
  assert.deepEqual(x.peer().channel.sent[0].response.output_modalities,["audio"]);
  assert.match(x.peer().channel.sent[0].response.instructions,/Continue.*unfinished answer/);
  message(incomplete);
  assert.equal(x.peer().channel.sent.length,1);
  message({type:"response.done",response:{status:"completed"}});
  assert.notEqual(x.get("liveVoiceState").textContent,"liveContinuing");
  x.get("endLiveVoice").click();
});
test("a new question resets the one-time auto-continuation counter",async()=>{
  const x=setup();
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  const message=event=>x.peer().channel.listeners.message[0]({data:JSON.stringify(event)});
  const incomplete={type:"response.done",response:{
    status:"incomplete",status_details:{reason:"max_output_tokens"}
  }};
  message(incomplete);
  message({type:"input_audio_buffer.speech_started"});
  message(incomplete);
  assert.equal(x.peer().channel.sent.length,2);
  x.get("endLiveVoice").click();
});

test("opt-in Smart voice selects the full-model route for the next call",async()=>{
  const x=setup();
  const select=x.get("liveVoiceQuality");
  select.value="smart";
  for(const handler of select.listeners.change||[])handler({});
  x.get("liveVoiceButton").click();
  await tick();await tick();await tick();
  assert.equal(x.requests.length,2);
  const body=JSON.parse(x.requests[0].options.body);
  assert.equal(body.quality,"smart");
  assert.equal(x.context.window.AlenazLiveVoice.quality(),"smart");
  x.get("endLiveVoice").click();
});
