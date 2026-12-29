/** Regression checks for equal language priority. Run: node --test tests/test_language_priority.cjs */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const code = fs.readFileSync(path.join(__dirname,"../static/languages.js"),"utf8");

class FakeElement {
  constructor(id) {
    this.id = id; this.value = ""; this.children = []; this.listeners = {};
    this.attributes = {}; this.textContent = ""; this.isConnected = true;
    this.classList = {
      items: new Set(["hidden"]),
      add(key) {this.items.add(key);},
      remove(key) {this.items.delete(key);},
      contains(key) {return this.items.has(key);},
      toggle(key,enabled) {enabled ? this.items.add(key) : this.items.delete(key);}
    };
  }
  append(...items) {this.children.push(...items);}
  appendChild(item) {this.children.push(item);}
  replaceChildren(...items) {this.children = items;}
  addEventListener(type, callback) {(this.listeners[type] ||= []).push(callback);}
  setAttribute(name,value) {this.attributes[name] = value;}
  focus() {}
  getClientRects() {return [{}];}
  querySelectorAll() {return [];}
  click() {(this.listeners.click || []).forEach(fn=>fn({}));}
}

function setup({fetcher}={}) {
  const elements = new Map(), listeners = {}, store = {}, cache = new Map();
  const ids = [
    "languageVipList","languageAllList","languageVipSection","languageOtherSection",
    "languageEmpty","languageFoundCount","languageSearch","languageCurrent",
    "languageCurrentChoice","languageButton","languageButtonLabel","languageModal",
    "languageSettingButton","languageModalClose","languageTranslationStatus","languageTranslationMessage","retryLanguageTranslation"
  ];
  ids.forEach(id=>elements.set(id,new FakeElement(id)));
  const document = {
    getElementById:id=>elements.get(id)||null,
    createElement:tag=>new FakeElement(tag),
    querySelector:()=>null,
    documentElement:{lang:""},
    body:{classList:{add(){},remove(){}}},
    activeElement:null,
  };
  const window = {
    addEventListener(type,fn) {(listeners[type] ||= []).push(fn);},
    dispatchEvent(event) {(listeners[event.type] || []).forEach(fn=>fn(event));},
  };
  const settings = {language:"en"};
  class CustomEvent {constructor(type,opts){this.type=type;this.detail=opts?.detail;}}
  vm.runInNewContext(code, {
    document, window, settings, CustomEvent,
    saveJSON:(key,value)=>{store[key]=JSON.stringify(value);},
    SETTINGS_KEY:"alenaz_settings_v1",
    navigator:{language:"en-US"},
    localStorage:{getItem:key=>cache.get(key)||null,setItem:(key,value)=>cache.set(key,String(value))},
    AbortController,
    fetch:fetcher || (async ()=>({ok:false})),
    Intl
  }, {filename:"languages.js"});
  return {elements, window, settings, document, store, cache};
}

test("182 equally styled priority languages, Azerbaijani and Turkish separately",()=>{
  const {elements,window} = setup();
  const priority = elements.get("languageVipList").children;
  const other = elements.get("languageAllList").children;
  assert.equal(window.AlenazLanguages.catalogSize,184);
  assert.equal(priority.length,182);
  assert.equal(other.length,2);
  assert.ok(priority.every(item=>item.className.includes("priority-language")));
  const codes = items=>items.map(item=>item.children[1].textContent.split(" · ").at(-1));
  assert.deepEqual(codes(other),["AZ","TR"]);
  for (const code of ["HY","RU","EN"]) assert.ok(codes(priority).includes(code));
  assert.ok(!codes(priority).includes("AZ") && !codes(priority).includes("TR"));
});

test("languages from either section remain selectable with the same settings API",()=>{
  const {window,settings,store,document} = setup();
  for (const code of ["hy","ru","en","fr","az","tr"]) {
    window.AlenazLanguages.choose(code);
    assert.equal(settings.language,code);
    assert.equal(JSON.parse(store.alenaz_settings_v1).language,code);
    assert.equal(document.documentElement.lang,code);
  }
});

test("15 common languages have instant core dashboard labels without waiting for AI",()=>{
  const {window} = setup();
  const expected={
    fr:"Accueil",es:"Inicio",de:"Startseite",it:"Home",pt:"Início",
    nl:"Start",pl:"Strona główna",uk:"Головна",ka:"მთავარი",
    ar:"الرئيسية",zh:"主页",ja:"ホーム",ko:"홈",hi:"होम",el:"Αρχική",
  };
  for (const [code,label] of Object.entries(expected)) {
    window.AlenazLanguages.choose(code);
    assert.equal(window.AlenazLanguages.translate("home"),label,code);
  }
  window.AlenazLanguages.choose("az");
  assert.equal(window.AlenazLanguages.translate("home"),"Home");
  window.AlenazLanguages.choose("tr");
  assert.equal(window.AlenazLanguages.translate("home"),"Home");
});

test("newer voice and library UI uses Armenian and Russian immediately",()=>{
  const {window}=setup();
  window.AlenazLanguages.choose("hy");
  assert.equal(window.AlenazLanguages.translate("voiceTitle"),"Խոսիր Alenaz-ի հետ ուղիղ");
  assert.equal(window.AlenazLanguages.translate("guiEndCall"),"Ավարտել զանգը");
  assert.equal(window.AlenazLanguages.translate("noteTranscribing"),"Խոսքը վերածվում է տեքստի…");
  assert.equal(window.AlenazLanguages.translate("libPinned"),"Ամրացված");
  window.AlenazLanguages.choose("ru");
  assert.equal(window.AlenazLanguages.translate("guiMute"),"Выключить микрофон");
  assert.equal(window.AlenazLanguages.translate("libMoveConfirm"),"Переместить чат");
});

test("Armenian dialect controls are available without remote translation",()=>{
  const {window}=setup();
  window.AlenazLanguages.choose("hy");
  assert.equal(window.AlenazLanguages.translate("armVariantEastern"),"Արևելահայերեն (Հայաստան)");
  assert.equal(window.AlenazLanguages.translate("armVariantWestern"),"Արևմտահայերեն (Արեւմտահայերէն)");
  window.AlenazLanguages.choose("ru");
  assert.match(window.AlenazLanguages.translate("armVariantWestern"),/Западноармянский/);
});

test("chunked translation shows results progressively and caches successful batches",async()=>{
  const calls=[];
  const batches=[
    {home:"Accueil personnalisé"},
    {voiceTitle:"Parler en direct"},
    {guiEndCall:"Terminer l'appel"}
  ];
  const {window,cache}=setup({fetcher:async(_url,opts)=>{
    const input=JSON.parse(opts.body);
    calls.push(input);
    return {ok:true,json:async()=>({
      language:input.language,section:input.section,part:input.part,
      part_count:batches.length,complete:true,translations:batches[input.part]
    })};
  }});
  window.AlenazLanguages.choose("fr");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(window.AlenazLanguages.translate("home"),"Accueil personnalisé");
  assert.equal(window.AlenazLanguages.translate("voiceTitle"),"Parler en direct");
  assert.equal(window.AlenazLanguages.translate("guiEndCall"),"Terminer l'appel");
  assert.deepEqual(calls.map(c=>c.part),[0,1,2]);
  assert.ok([...cache.keys()].filter(k=>k.startsWith("alenaz_dashboard_locale_v12_")).length===3);
  window.AlenazLanguages.choose("en");
  window.AlenazLanguages.choose("fr");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,3,"completed parts should not be requested again");
});

test("local Ollama language batches run one at a time to protect 8 GB Macs",async()=>{
  const calls=[];
  let active=0, maxActive=0;
  const texts=[
    {home:"Գլխավոր"},
    {voiceTitle:"Խոսիր"},
    {guiEndCall:"Ավարտել"},
    {recentChats:"Վերջին զրույցները"}
  ];
  const {window}=setup({fetcher:async(_url,opts)=>{
    const input=JSON.parse(opts.body);
    calls.push(input.part);
    active++;
    maxActive=Math.max(active,maxActive);
    await new Promise(resolve=>setTimeout(resolve,2));
    active--;
    return {ok:true,json:async()=>({
      language:input.language,section:input.section,part:input.part,
      part_count:4,complete:true,translation_backend:"ollama",
      translations:texts[input.part]
    })};
  }});
  window.AlenazLanguages.choose("az");
  await new Promise(resolve=>setTimeout(resolve,35));
  assert.deepEqual(calls,[0,1,2,3]);
  assert.equal(maxActive,1,"local model should receive at most one UI batch at once");
});

test("pretranslated language packs load full dashboard with no Ollama requests",async()=>{
  const calls=[];
  const {window,elements}=setup({fetcher:async(url,opts)=>{
    calls.push({url,method:opts?.method});
    assert.equal(opts?.method,"GET","a complete shared pack needs no POST translation");
    return {ok:true,json:async()=>({
      language:"fr",
      translations:{home:"Accueil sans attente",voiceTitle:"Appel vocal"},
      complete_sections:{core:true,prompts:true,lab:true}
    })};
  }});
  window.AlenazLanguages.choose("fr");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(window.AlenazLanguages.translate("home"),"Accueil sans attente");
  assert.equal(window.AlenazLanguages.translate("voiceTitle"),"Appel vocal");
  assert.equal(calls.length,1);
  assert.ok(calls[0].url.startsWith("/api/ui_locale_pack?language=fr"));
  assert.equal(elements.get("languageTranslationStatus").classList.contains("hidden"),true);
});

test("partial language failures keep successful text and Retry fetches only the missing part",async()=>{
  const calls=[];
  let failedOnce=false;
  const {window,elements}=setup({fetcher:async(_url,opts)=>{
    const input=JSON.parse(opts.body);
    calls.push(input);
    if(input.part===1 && !failedOnce){failedOnce=true;throw Error("temporary failure");}
    return {ok:true,json:async()=>({
      language:input.language,section:input.section,part:input.part,
      part_count:3,complete:true,
      translations:[{home:"Inicio distinto"},{voiceTitle:"Voz en vivo"},{guiEndCall:"Finalizar llamada"}][input.part]
    })};
  }});
  window.AlenazLanguages.choose("es");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(window.AlenazLanguages.translate("home"),"Inicio distinto");
  assert.equal(window.AlenazLanguages.translate("guiEndCall"),"Finalizar llamada");
  assert.equal(elements.get("languageTranslationStatus").classList.contains("hidden"),false);
  elements.get("retryLanguageTranslation").click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(window.AlenazLanguages.translate("voiceTitle"),"Voz en vivo");
  assert.deepEqual(calls.map(c=>c.part),[0,1,2,1]);
  assert.equal(elements.get("languageTranslationStatus").classList.contains("hidden"),true);
});

test("Armenian and Russian UI is complete without live translation calls",()=>{
  let calls=0;
  const {window}=setup({fetcher:async()=>{calls++;return {ok:false};}});
  for(const code of ["hy","ru"]){
    window.AlenazLanguages.choose(code);
    for(const key of ["languagesLoading","languagesError","recentHeading","template_debug_prompt","voiceQualityLabel"]){
      assert.notEqual(window.AlenazLanguages.translate(key),key);
      assert.notEqual(window.AlenazLanguages.translate(key),"");
    }
  }
  assert.equal(calls,0);
});
