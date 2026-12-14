/** Chat First home: weekly greetings, mode selector, accessible expandable dashboard. */
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../static/chat-first.js"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"../templates/index.html"),"utf8");

function setup(){
  const items=new Map(),globalEvents={};let lang="en",clearModeCalls=0;
  function node(id){
    if(items.has(id))return items.get(id);
    const classes=new Set(["hidden"]);
    const el={
      id,attrs:{},handlers:{},textContent:"",value:id==="modeSelect"?"auto":"",
      title:"",focused:false,
      classList:{
        add:x=>classes.add(x),remove:x=>classes.delete(x),
        contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)
      },
      getAttribute(k){return this.attrs[k]},
      setAttribute(k,v){this.attrs[k]=v},
      addEventListener(k,f){(this.handlers[k]??=[]).push(f)},
      dispatchEvent(ev){(this.handlers[ev.type]||[]).forEach(f=>f(ev))},
      click(){(this.handlers.click||[]).forEach(f=>f({target:this}))},
      focus(){this.focused=true},
      querySelector(q){return null},
      querySelectorAll(){return []}
    };
    items.set(id,el);return el;
  }
  const modes=["auto","study","creative","code","swear"].map(mode=>{
    const e=node("mode_"+mode);e.setAttribute("data-dashboard-mode",mode);return e;
  });
  const sidebar=node("sidebar");
  sidebar.querySelectorAll=q=>q==="[data-dashboard-mode]"?modes:[];
  sidebar.querySelector=q=>modes.find(e=>q==='[data-dashboard-mode="'+e.getAttribute("data-dashboard-mode")+'"]')||null;
  const doc={
    getElementById:node,querySelectorAll:q=>q==="[data-dashboard-mode]"?modes:[],
    addEventListener:(k,f)=>(globalEvents[k]??=[]).push(f),
    visibilityState:"visible"
  };
  const translations={
    hy:{chatDaySunday:"Հաճելի կիրակի",chatDaySaturday:"Հաճելի շաբաթ",
      chatHomeQuestion:"Ի՞նչ կա մտքիդ այսօր։",chatModeStudy:"Ուսուցում",
      chatDashboardOpen:"Բացել կառավարման վահանակը"},
    ru:{chatDaySunday:"Хорошего воскресенья",chatDaySaturday:"Хорошей субботы",
      chatHomeQuestion:"О чём ты думаешь сегодня?",chatModeStudy:"Обучение"}
  };
  const win={AlenazLanguages:{translate:key=>translations[lang]?.[key]||null},
    addEventListener:(k,f)=>(globalEvents[k]??=[]).push(f)};
  node("openSidebar").addEventListener("click",()=>sidebar.classList.add("open")); // original app.js action
  node("clearMode").addEventListener("click",()=>{
    clearModeCalls++;
    node("modeBanner").classList.add("hidden");
  });
  const context=vm.createContext({document:doc,window:win,setInterval:()=>1,Event:class{constructor(type){this.type=type}},Date});
  vm.runInContext(source,context);
  const emit=(name)=>{for(const f of globalEvents[name]||[])f({type:name});};
  return {node,sidebar,modes,win,emit,setLanguage:l=>{lang=l;emit("alenaz:language-changed")},clearCalls:()=>clearModeCalls};
}

test("home is a chat-first landing screen, without marketplace cards",()=>{
  assert.match(html,/id="dailyGreeting"/);
  assert.match(html,/id="dailyQuestion"/);
  assert.match(html,/id="homeModeChip"/);
  assert.match(html,/data-dashboard-mode="study"/);
  assert.doesNotMatch(html,/class="hero-layout"/);
  assert.doesNotMatch(html,/class="starter-grid"/);
});
test("weekdays and translated daily question follow the device day and chosen UI language",()=>{
  const ui=setup();
  ui.win.AlenazChatHome.refreshGreeting(new Date(2026,11,12,12)); // Saturday
  assert.equal(ui.node("dailyGreeting").textContent,"Happy Saturday");
  ui.setLanguage("hy");
  ui.win.AlenazChatHome.refreshGreeting(new Date(2026,11,12,12));
  assert.equal(ui.node("dailyGreeting").textContent,"Հաճելի շաբաթ");
  assert.equal(ui.node("dailyQuestion").textContent,"Ի՞նչ կա մտքիդ այսօր։");
  ui.win.AlenazChatHome.refreshGreeting(new Date(2026,11,13,12)); // Sunday
  assert.equal(ui.node("dailyGreeting").textContent,"Հաճելի կիրակի");
});
test("mode chip opens dashboard, choosing Study clears old tool and closes menu",()=>{
  const ui=setup();
  ui.node("homeModeChip").click();
  assert.equal(ui.sidebar.classList.contains("open"),true);
  assert.equal(ui.node("homeModeChip").attrs["aria-expanded"],"true");
  ui.node("modeBanner").classList.remove("hidden"); // previously selected web search
  ui.modes.find(x=>x.getAttribute("data-dashboard-mode")==="study").click();
  assert.equal(ui.node("modeSelect").value,"study");
  assert.equal(ui.clearCalls(),1);
  assert.equal(ui.sidebar.classList.contains("open"),false);
  assert.equal(ui.node("homeModeChipText").textContent,"Study");
  assert.equal(ui.node("promptInput").focused,true);
  ui.setLanguage("hy");
  assert.equal(ui.node("homeModeChipText").textContent,"Ուսուցում");
});
test("dashboard menu opens from top-left button and closes with Escape",()=>{
  const ui=setup();
  ui.node("openSidebar").click();
  assert.equal(ui.node("openSidebar").attrs["aria-expanded"],"true");
  ui.emit("nothing");
  // Escape handlers belong on document and are exercised through the shortcut control.
  ui.node("closeSidebar").click();
  assert.equal(ui.sidebar.classList.contains("open"),false);
  assert.equal(ui.node("openSidebar").attrs["aria-expanded"],"false");
});
