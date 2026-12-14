/* Alenaz Chat First: daily greeting, one composer and an expandable mode dashboard. */
(() => {
  "use strict";
  const el=id=>document.getElementById(id);
  const t=(key,english)=>window.AlenazLanguages?.translate?.(key)||english;
  const dayKeys=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const modeIcons={auto:"✳",study:"◎",creative:"✿",code:"⌘",swear:"⚡"};
  const modeKeys={auto:"chatModeAuto",study:"chatModeStudy",creative:"chatModeCreative",code:"chatModeCode",swear:"chatModeSwear"};
  const modeFallback={auto:"Auto",study:"Study",creative:"Creative",code:"Code",swear:"Strong swearing"};
  const sidebar=el("sidebar"),trigger=el("openSidebar"),chip=el("homeModeChip"),modeSelect=el("modeSelect");
  if(!sidebar||!trigger||!modeSelect)return;

  function refreshGreeting(date=new Date()){
    const key="chatDay"+dayKeys[date.getDay()];
    const heading=el("dailyGreeting"),question=el("dailyQuestion");
    if(heading)heading.textContent=t(key,"Happy "+dayKeys[date.getDay()]);
    if(question)question.textContent=t("chatHomeQuestion","What's on your mind today?");
  }
  function refreshModes(){
    const current=Object.prototype.hasOwnProperty.call(modeKeys,modeSelect.value)?modeSelect.value:"auto";
    if(el("homeModeChipIcon"))el("homeModeChipIcon").textContent=modeIcons[current];
    if(el("homeModeChipText"))el("homeModeChipText").textContent=t(modeKeys[current],modeFallback[current]);
    document.querySelectorAll("[data-dashboard-mode]").forEach(button=>{
      const isCurrent=button.getAttribute("data-dashboard-mode")===current;
      button.classList.toggle("active",isCurrent);
      button.setAttribute("aria-pressed",String(isCurrent));
    });
  }
  function setDashboard(open,{focusMode=false,restoreFocus=false}={}){
    sidebar.classList.toggle("open",open);
    trigger.setAttribute("aria-expanded",String(open));
    const label=t(open?"chatDashboardClose":"chatDashboardOpen",open?"Close dashboard":"Open dashboard");
    trigger.setAttribute("aria-label",label);trigger.title=label;
    if(chip)chip.setAttribute("aria-expanded",String(open));
    if(open&&focusMode){
      const current=modeSelect.value;
      const selector='[data-dashboard-mode="'+(modeKeys[current]?current:"auto")+'"]';
      sidebar.querySelector(selector)?.focus?.();
    }
    if(!open&&restoreFocus)trigger.focus?.();
  }
  function chooseMode(mode){
    if(!Object.prototype.hasOwnProperty.call(modeKeys,mode))return;
    // Previous web-search/image tool must not silently override the new chat mode.
    if(el("modeBanner")&&!el("modeBanner").classList.contains("hidden")){
      el("clearMode")?.click();
    }
    modeSelect.value=mode;
    modeSelect.dispatchEvent(new Event("change",{bubbles:true}));
    refreshModes();
    setDashboard(false);
    el("promptInput")?.focus?.();
  }

  el("homeModeChip")?.addEventListener("click",()=>setDashboard(true,{focusMode:true}));
  // Existing app.js owns the open/close action. We synchronize its accessible state.
  trigger.addEventListener("click",()=>setDashboard(true));
  el("closeSidebar")?.addEventListener("click",()=>setDashboard(false,{restoreFocus:true}));
  el("sidebarBackdrop")?.addEventListener("click",()=>setDashboard(false));
  sidebar.querySelectorAll("[data-dashboard-mode]").forEach(button=>{
    button.addEventListener("click",()=>chooseMode(button.getAttribute("data-dashboard-mode")));
  });
  ["newChatButton","homeNav","sidebarSearch","sidebarImage","sidebarSwear",
   "promptLibraryNav","savedChatsNav","subscriptionNav","accountCenterNav",
   "settingsButton","openCommandFromSidebar"].forEach(id=>{
    el(id)?.addEventListener("click",()=>setDashboard(false));
  });
  modeSelect.addEventListener("change",refreshModes);
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&sidebar.classList.contains("open")){
      event.preventDefault();setDashboard(false,{restoreFocus:true});
    }
  });
  function refreshLanguage(){
    refreshGreeting();refreshModes();
    setDashboard(sidebar.classList.contains("open"));
  }
  window.addEventListener("alenaz:language-changed",refreshLanguage);
  window.addEventListener("alenaz:ui-translated",refreshLanguage);
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible")refreshGreeting();
  });
  // Local device day, not the server time. Updates automatically after midnight.
  setInterval(()=>{if(document.visibilityState!=="hidden")refreshGreeting();},60000);
  refreshGreeting();refreshModes();setDashboard(false);
  window.AlenazChatHome={refreshGreeting,refreshModes,chooseMode};
})();