/* Regression tests for local voice-call streaming. No microphone or Mac required.
 * Run: node --test tests/test_local_voice_stream.cjs
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname,"../static/local-call.js"),"utf8");
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

class FakeElement {
  constructor(id){
    this.id=id;this.listeners={};this.dataset={};this.attributes={};
    this.textContent="";this.value="auto";this.src="";
    this.classList={
      members:new Set(),toggle(key,show){show?this.members.add(key):this.members.delete(key)},
      add(key){this.members.add(key)},remove(key){this.members.delete(key)},
      contains(key){return this.members.has(key)}
    };
  }
  addEventListener(type,listener){(this.listeners[type]??=[]).push(listener)}
  setAttribute(name,value){this.attributes[name]=value}
  removeAttribute(name){delete this.attributes[name]}
  querySelector(){return new FakeElement("label")}
  click(){for(const listener of(this.listeners.click||[]))listener({})}
  pause(){}
  load(){}
  play(){return Promise.resolve()}
}

async function simulate({language="en",interrupt=false,complete=true,firstMs=55,lastMs=275,
                         firstText="Hello! ",restText="Here is another answer."}={}){
  const nodes=new Map();
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,new FakeElement(id));
    return nodes.get(id);
  };
  const result={speechRequests:[],apiRequests:[],language:null,autoLanguage:null,
                voiceStartedAt:0,modelFinishedAt:0,events:[],recorders:0};
  const speaker=el("liveVoiceAudio");
  speaker.play=()=>{
    if(!result.voiceStartedAt)result.voiceStartedAt=Date.now();
    setTimeout(()=>speaker.onended?.(),interrupt?650:24);
    return Promise.resolve();
  };
  const stream={getTracks(){return [{stop(){}}]},getAudioTracks(){return [{enabled:true}]}};
  let samples=0,clock=0;
  class AudioContext {
    async resume(){}
    async close(){}
    createMediaStreamSource(){return {connect(){}}}
    createAnalyser(){return {fftSize:64,getByteTimeDomainData(data){
      clock+=100;samples++;data.fill(samples<=3?146:128);
    }}}
  }
  class MediaRecorder {
    constructor(){this.state="inactive";this.mimeType="audio/webm";result.recorders++}
    start(){this.state="recording"}
    stop(){
      if(this.state!=="recording")return;
      this.state="inactive";
      this.ondataavailable?.({data:new Blob(["recorded"]),size:8});
      this.onstop?.();
    }
  }
  const fakeFetch=async(url,options)=>{
    result.apiRequests.push(url);
    if(url==="/api/voice/transcribe"){
      await delay(7);
      return {ok:true,status:200,json:async()=>({text:"Please answer in my selected language"})};
    }
    if(url==="/api/chat_stream"){
      const payload=JSON.parse(options.body);
      result.language=payload.language;
      result.autoLanguage=payload.voice_auto_language;
      const encoder=new TextEncoder();
      const body=new ReadableStream({start(controller){
        setTimeout(()=>controller.enqueue(encoder.encode(firstText)),firstMs);
        setTimeout(()=>controller.enqueue(encoder.encode(restText)),lastMs);
        setTimeout(()=>{result.modelFinishedAt=Date.now();controller.close()},lastMs+8);
      }});
      return new Response(body,{status:200});
    }
    if(url==="/api/voice/speak"){
      result.speechRequests.push(JSON.parse(options.body).text);
      await delay(15);
      return new Response(new Blob(["voice"]),{status:200});
    }
    throw Error("Unexpected API "+url);
  };
  const win={
    AudioContext,MediaRecorder,
    AlenazLanguages:{translate:x=>x,get:()=>language},
    AlenazVoice:{
      readable:x=>String(x).replace(/[\u{1F300}-\u{1FAFF}]/gu,"").trim(),
      stopSpeech(){},isRecording(){return false},armenianVariant(){return "auto"}
    },
    AlenazPremiumLab:{voiceRate:()=>1},
    addEventListener(){},dispatchEvent:event=>result.events.push(event),
  };
  const url={createObjectURL:()=> "blob:voice",revokeObjectURL(){}};
  class CustomEvent{constructor(type,options){this.type=type;this.detail=options.detail}}
  const scope={
    window:win,document:{getElementById:el},
    navigator:{mediaDevices:{getUserMedia:async()=>stream}},
    MediaRecorder,URL:url,Blob,FormData,AbortController,
    TextDecoder,TextEncoder,ReadableStream,Response,CustomEvent,
    fetch:fakeFetch,performance:{now:()=>clock},
    setInterval:(fn,ms)=>setInterval(fn,ms===1000?1000:2),
    clearInterval,setTimeout,clearTimeout,console
  };
  vm.runInNewContext(script,scope,{filename:"local-call.js"});
  el("liveVoiceButton").click();
  const until=Date.now()+1800;
  while(!result.voiceStartedAt && Date.now()<until)await delay(5);
  assert.ok(result.voiceStartedAt>0,"speech must begin");
  if(interrupt)el("liveVoiceCaption").click();
  if(complete)await delay(lastMs+120);
  el("endLiveVoice").click();
  await delay(10);
  return result;
}

test("first spoken phrase starts before Ollama finishes generating",async()=>{
  const result=await simulate();
  assert.ok(result.voiceStartedAt < result.modelFinishedAt,
    "streaming must begin playback before the complete model answer");
  assert.deepEqual(result.speechRequests,["Hello!","Here is another answer."]);
  assert.ok(result.events.some(e=>e.type==="alenaz:call-performance"));
  assert.ok(result.apiRequests.every(path=>path.startsWith("/api/")),
            "no unexpected external or paid API");
});

test("interrupting playback aborts the unfinished turn",async()=>{
  const result=await simulate({interrupt:true});
  assert.deepEqual(result.speechRequests,["Hello!"]);
  assert.ok(result.recorders>=2,"microphone recording resumes after interruption");
});

test("selected language is preserved for Armenian, English, Russian and German",async()=>{
  for(const code of ["hy","en","ru","de"]){
    const result=await simulate({language:code,firstMs:20,lastMs:85,complete:false});
    assert.equal(result.language,code);
    assert.equal(result.autoLanguage,false,
                 "voice call should not override the selected language");
  }
});

test("speech requests do not include spoken emoji text",async()=>{
  const result=await simulate({firstText:"Hello! 🎉 ",restText:"Welcome back.",lastMs:140});
  assert.ok(result.speechRequests.length>=1);
  assert.ok(result.speechRequests.every(text=>!text.includes("🎉")));
});
