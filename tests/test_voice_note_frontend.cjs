/** Voice-note behavior without recording sound or calling AI. */
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../static/voice-ai.js"),"utf8");

function setup(initial=""){
 const nodes=new Map(),events={};let sends=0,stops=0;
 function get(id){
   if(!nodes.has(id))nodes.set(id,{
     id,value:id==="promptInput"?initial:"",textContent:"",disabled:false,title:"",
     classList:{contains:()=>false},
     setAttribute(){},addEventListener(){},dispatchEvent(){},focus(){},
     click(){if(id==="sendButton")sends++;}
   });
   return nodes.get(id);
 }
 class Recorder{
   constructor(){this.state="inactive";this.mimeType="audio/mp4";}
   static isTypeSupported(){return true;}
   start(){this.state="recording";}
   stop(){
     this.state="inactive";
     this.ondataavailable?.({data:new Blob(["audio"],{type:"audio/mp4"})});
     this.onstop?.();
   }
 }
 const context=vm.createContext({
   window:{MediaRecorder:Recorder,addEventListener:(name,fn)=>{events[name]=fn}},
   MediaRecorder:Recorder,
   document:{getElementById:get},
   navigator:{mediaDevices:{getUserMedia:async()=>({
     getTracks:()=>[{stop(){stops++}}]
   })}},
   localStorage:{getItem:()=>null,setItem(){}},
   setTimeout,clearTimeout,AbortController,Blob,FormData,Event,
   fetch:async(url)=>({
     ok:true,json:async()=>({text:"Բարև, ինչպե՞ս ես"})
   })
 });
 vm.runInContext(source,context);
 return {get,context,events,sends:()=>sends,stops:()=>stops};
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));

test("voice note auto-sends transcribed text and marks it as a spoken-language turn",async()=>{
 const x=setup();
 await x.context.window.AlenazVoice.toggleRecording();
 await x.context.window.AlenazVoice.toggleRecording();
 await tick();
 assert.equal(x.get("promptInput").value,"Բարև, ինչպե՞ս ես");
 assert.equal(x.sends(),1);
 assert.equal(x.context.window.AlenazVoice.consumePendingVoiceTurn(),true);
 assert.equal(x.context.window.AlenazVoice.consumePendingVoiceTurn(),false);
 assert.ok(x.stops()>0);
});
test("voice note keeps an existing typed draft instead of sending without permission",async()=>{
 const x=setup("My unfinished draft");
 await x.context.window.AlenazVoice.toggleRecording();
 await x.context.window.AlenazVoice.toggleRecording();
 await tick();
 assert.equal(x.sends(),0);
 assert.ok(x.get("promptInput").value.includes("My unfinished draft"));
 assert.ok(x.get("promptInput").value.includes("Բարև"));
});
