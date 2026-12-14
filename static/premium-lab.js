/* Alenaz Premium Lab: practical, local preview tools. No billing or paid entitlement. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const AGENTS_KEY = "alenaz_agent_presets_demo_v1";
  const RATE_KEY = "alenaz_voice_rate_demo_v1";
  const plan = () => window.AlenazSubscriptions?.plan?.() || "free";
  const plus = () => plan() !== "free";
  const pro = () => plan() === "pro";
  let agents = [];
  try {
    const saved = JSON.parse(localStorage.getItem(AGENTS_KEY) || "[]");
    if (Array.isArray(saved)) agents = saved.filter(a => a && typeof a.id === "string" && typeof a.name === "string" && typeof a.instructions === "string")
      .slice(0, 5).map(a=>({id:a.id.slice(0,90),name:a.name.slice(0,60),instructions:a.instructions.slice(0,700)}));
  } catch (_) {}
  let selectedId = "";
  let rate = 1;
  try {
    const savedRate = Number(localStorage.getItem(RATE_KEY));
    if (savedRate >= .75 && savedRate <= 1.35) rate = savedRate;
  } catch (_) {}
  const lab = document.createElement("section");
  lab.className = "sub-workspace premium-lab";
  lab.setAttribute("aria-labelledby", "premiumLabTitle");
  // This HTML is entirely static. Never interpolate user-supplied values.
  lab.innerHTML = `
  <div class="sub-workspace-head"><div><h3 id="premiumLabTitle" data-alenaz-i18n="labTitle">✦ Premium feature lab</h3><p data-alenaz-i18n="labIntro">Useful tools you can try now. Starter prompts are never sent automatically.</p></div><span class="sub-status" data-alenaz-i18n="labEarly">EARLY ACCESS</span></div>
  <div class="premium-lab-grid">
    <div class="premium-lab-tile" data-min-tier="plus">
      <h4><span data-alenaz-i18n="labImageTitle">✦ Image Prompt Studio</span> <small data-alenaz-i18n="labPlusPreview">Plus &amp; Premium preview</small></h4>
      <p data-alenaz-i18n="labImageDesc">Build a polished image prompt from a simple idea.</p>
      <label for="premiumImageIdea" data-alenaz-i18n="labImageIdea">Your image idea</label><input id="premiumImageIdea" type="text" maxlength="220" placeholder="e.g. a snowy castle" autocomplete="off">
      <label for="premiumImageStyle" data-alenaz-i18n="labStyle">Style</label>
      <select id="premiumImageStyle"><option value="cinematic" data-alenaz-i18n="labCinematic">Cinematic</option><option value="illustration" data-alenaz-i18n="labIllustration">Illustration</option><option value="minimal" data-alenaz-i18n="labMinimal">Minimal graphic</option><option value="photographic" data-alenaz-i18n="labPhotographic">Photographic</option></select>
      <button id="premiumImageBuild" type="button" data-alenaz-i18n="labImagePrepare">Prepare image prompt</button>
    </div>
    <div class="premium-lab-tile" data-min-tier="plus">
      <h4><span data-alenaz-i18n="labVoiceTitle">◉ Voice Experience</span> <small data-alenaz-i18n="labPlusPreview">Plus &amp; Premium preview</small></h4>
      <p data-alenaz-i18n="labVoiceDesc">Adjust built-in browser read-aloud speed. Available voices vary by device.</p>
      <label for="premiumVoiceRate"><span data-alenaz-i18n="labPlaybackSpeed">Playback speed</span> <output id="premiumVoiceRateLabel" for="premiumVoiceRate">1.00×</output></label>
      <input id="premiumVoiceRate" type="range" min="0.75" max="1.35" step="0.05" value="1">
      <button id="premiumVoiceSettings" type="button" data-alenaz-i18n="labVoiceSettings">Open voice settings</button>
    </div>
    <div class="premium-lab-tile" data-min-tier="pro">
      <h4><span data-alenaz-i18n="labResearchTitle">⌕ Research Brief</span> <small data-alenaz-i18n="labPremiumPreview">Premium preview</small></h4>
      <p data-alenaz-i18n="labResearchDesc">Prepare a sourced web-search question; full Deep Research is planned.</p>
      <label for="premiumResearchTopic" data-alenaz-i18n="labTopic">Topic</label><input id="premiumResearchTopic" type="text" maxlength="220" placeholder="e.g. renewable energy in Armenia" autocomplete="off">
      <button id="premiumResearchBuild" type="button" data-alenaz-i18n="labResearchPrepare">Prepare research prompt</button>
    </div>
    <div class="premium-lab-tile" data-min-tier="pro">
      <h4><span data-alenaz-i18n="labCodeTitle">⌘ Coding Starter</span> <small data-alenaz-i18n="labPremiumPreview">Premium preview</small></h4>
      <p data-alenaz-i18n="labCodeDesc">Get a structured coding conversation; repository editing is not enabled.</p>
      <label for="premiumCodeGoal" data-alenaz-i18n="labCodingGoal">Coding goal</label><input id="premiumCodeGoal" type="text" maxlength="220" placeholder="e.g. debug a Python function" autocomplete="off">
      <button id="premiumCodeBuild" type="button" data-alenaz-i18n="labCodePrepare">Prepare coding prompt</button>
    </div>
    <div class="premium-lab-tile premium-lab-agents" data-min-tier="pro">
      <h4><span data-alenaz-i18n="labPresetTitle">✳ Assistant Preset Library</span> <small data-alenaz-i18n="labPremiumPreview">Premium preview</small></h4>
      <p data-alenaz-i18n="labPresetDesc">Save up to five assistant profiles locally. Use the Name and Instructions fields above, then save a preset.</p>
      <label for="premiumAgentSelect" data-alenaz-i18n="labSavedProfiles">Saved profiles</label><select id="premiumAgentSelect"><option value="" data-alenaz-i18n="labChoosePreset">Choose a preset</option></select>
      <div class="premium-lab-actions">
        <button id="premiumAgentSave" type="button" data-alenaz-i18n="labSavePreset">Save preset</button>
        <button id="premiumAgentLoad" type="button" data-alenaz-i18n="labUseSelected">Use selected</button>
        <button id="premiumAgentDelete" type="button" data-alenaz-i18n="labDeletePreset">Delete</button>
      </div>
    </div>
    <div class="premium-lab-tile premium-lab-soon">
      <h4><span data-alenaz-i18n="labVideoTitle">▣ Video Studio</span> <small data-alenaz-i18n="labPlanned">Premium · Planned</small></h4>
      <p data-alenaz-i18n="labVideoDesc">Real AI video generation is not yet connected. We won't pretend a video has been created.</p>
      <span class="premium-lab-coming" data-alenaz-i18n="labComingLater">COMING LATER</span>
    </div>
  </div>
  <p class="premium-lab-message" id="premiumLabStatus" role="status" aria-live="polite"></p>
  <p class="premium-lab-disclosure" data-alenaz-i18n="labDisclosure">This is a demo, not a paid subscription. Chat, search and images retain their existing server limits. No checkout, cloud sync or premium AI capacity is enabled.</p>
  `;
  const roadmap = document.querySelector(".sub-roadmap");
  if (!roadmap) return;
  roadmap.parentNode.insertBefore(lab, roadmap);
  // The feature tiles are created after the main language module runs.
  // Apply translations now and again when the selected language changes or finishes loading.
  function translateLab(){
    const tr=key=>window.AlenazLanguages?.translate?.(key)||key;
    lab.querySelectorAll?.("[data-alenaz-i18n]").forEach(node=>{
      const key=node.getAttribute("data-alenaz-i18n");
      if(key)node.textContent=tr(key);
    });
  }
  window.addEventListener("alenaz:language-changed",translateLab);
  window.addEventListener("alenaz:ui-translated",translateLab);
  translateLab();
  const inform = msg => { if ($("premiumLabStatus")) $("premiumLabStatus").textContent = msg; };
  const field = id => ($(id)?.value || "").trim();
  function renderAgents() {
    const select = $("premiumAgentSelect");
    select.replaceChildren(new Option("Choose a preset", ""));
    agents.forEach(a => select.add(new Option(a.name, a.id)));
    if (agents.some(a=>a.id===selectedId)) select.value = selectedId;
    else selectedId = "";
  }
  function sync() {
    document.querySelectorAll(".premium-lab-tile[data-min-tier]").forEach(tile => {
      const allowed = tile.dataset.minTier === "plus" ? plus() : pro();
      tile.classList.toggle("premium-lab-locked", !allowed);
      tile.querySelectorAll("button,input,select").forEach(c => c.disabled = !allowed);
    });
    $("premiumVoiceRate").value = String(rate);
    $("premiumVoiceRateLabel").textContent = rate.toFixed(2) + "×";
  }
  function prepare(message, tool, mode) {
    const input = $("promptInput");
    if (!input) return;
    if (input.value.trim() && !window.confirm("Replace your current message draft with this starter?")) return;
    $("subscriptionClose")?.click();
    if (tool === "image") $("sidebarImage")?.click();
    if (tool === "search") $("sidebarSearch")?.click();
    if (mode && $("modeSelect")) {
      $("modeSelect").value = mode;
      $("modeSelect").dispatchEvent(new Event("change", {bubbles: true}));
    }
    input.value = message;
    input.dispatchEvent(new Event("input", {bubbles: true}));
    input.focus();
    // The user must press Send before any API usage occurs.
  }
  $("premiumImageBuild").addEventListener("click", () => {
    if (!plus()) return;
    const idea = field("premiumImageIdea");
    if (!idea) { inform("Please enter an image idea."); $("premiumImageIdea").focus(); return; }
    const styles = {
      cinematic: "cinematic framing, atmospheric lighting, dramatic depth and refined composition",
      illustration: "polished illustrative details, cohesive colors and clear outlines",
      minimal: "minimal graphic shapes, negative space and sharp visual hierarchy",
      photographic: "realistic textures, natural lighting and believable photographic detail"
    };
    prepare("Generate an image of " + idea + ". Use " + (styles[$("premiumImageStyle").value] || styles.cinematic) + ". Avoid unintended text and watermarks.", "image");
  });
  $("premiumVoiceRate").addEventListener("input", e => {
    if (!plus()) return;
    const num = Number(e.target.value);
    if (!(num >= .75 && num <= 1.35)) return;
    rate = Math.round(num * 100) / 100;
    $("premiumVoiceRateLabel").textContent = rate.toFixed(2) + "×";
    try { localStorage.setItem(RATE_KEY, String(rate)); inform("Voice speed saved for this browser."); }
    catch (_) { inform("Could not save voice speed in this browser."); }
  });
  $("premiumVoiceSettings").addEventListener("click", () => {
    if (!plus()) return;
    $("subscriptionClose")?.click();
    $("settingsButton")?.click();
    $("speakToggle")?.focus();
  });
  $("premiumResearchBuild").addEventListener("click", () => {
    if (!pro()) return;
    const topic = field("premiumResearchTopic");
    if (!topic) { inform("Please enter a research topic."); $("premiumResearchTopic").focus(); return; }
    prepare("Search the web for current, reliable sources about " + topic + ". Present a clearly structured overview with real source links, compare major perspectives when relevant, and explain uncertainty. Do not invent citations.", "search");
  });
  $("premiumCodeBuild").addEventListener("click", () => {
    if (!pro()) return;
    const goal = field("premiumCodeGoal");
    if (!goal) { inform("Please enter your coding goal."); $("premiumCodeGoal").focus(); return; }
    prepare("Help with this software project: " + goal + ". Provide a practical plan, ask for missing code if needed, recommend maintainable changes and tests. Do not claim to have executed unrun code.", null, "code");
  });
  $("premiumAgentSave").addEventListener("click", () => {
    if (!pro()) return;
    const name = field("subAgentName").slice(0,60);
    const instructions = field("subAgentInstructions").slice(0,700);
    if (!name || !instructions) { inform("Enter a preset name and instructions above first."); $("subAgentName")?.focus(); return; }
    if (agents.length >= 5) { inform("Five presets are already saved. Delete one to add another."); return; }
    const agent = {id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,instructions};
    agents.push(agent);
    try { localStorage.setItem(AGENTS_KEY, JSON.stringify(agents)); }
    catch (_) { agents.pop(); inform("Storage unavailable: preset not saved."); return; }
    selectedId = agent.id;
    renderAgents();
    inform("Saved " + name + ". Select Use selected to activate it.");
  });
  $("premiumAgentSelect").addEventListener("change", e => { selectedId = e.target.value; });
  $("premiumAgentLoad").addEventListener("click", () => {
    if (!pro()) return;
    const agent = agents.find(a => a.id === selectedId);
    if (!agent) { inform("Select a saved preset first."); return; }
    $("subAgentName").value = agent.name;
    $("subAgentInstructions").value = agent.instructions;
    $("subAgentEnabled").checked = true;
    $("subSave")?.click();
    inform(agent.name + " is now the active assistant preset for future chat requests.");
  });
  $("premiumAgentDelete").addEventListener("click", () => {
    if (!pro()) return;
    const agent = agents.find(a => a.id === selectedId);
    if (!agent) { inform("Select a saved preset first."); return; }
    if (!window.confirm("Delete saved preset " + agent.name + "?")) return;
    agents = agents.filter(a => a.id !== agent.id);
    selectedId = "";
    try { localStorage.setItem(AGENTS_KEY, JSON.stringify(agents)); }
    catch (_) { inform("Could not save the deletion."); }
    renderAgents();
    inform("Saved preset removed. Previously loaded instructions remain until disabled above.");
  });
  document.querySelectorAll("[data-preview-plan]").forEach(button => button.addEventListener("click", () => { sync(); inform(""); }));
  $("subscriptionNav")?.addEventListener("click", () => { sync(); renderAgents(); window.AlenazLanguages?.ensureSection?.("lab"); });
  $("heroPremium")?.addEventListener("click", () => $("subscriptionNav")?.click());
  renderAgents(); sync();
  window.AlenazPremiumLab = { voiceRate: () => plus() ? rate : 1, refresh: sync };
})();
