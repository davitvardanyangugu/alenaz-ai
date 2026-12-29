const $ = (id) => document.getElementById(id);
const appText = (key,fallback) => window.AlenazLanguages?.translate?.(key) || fallback;

const STORAGE_KEY = "alenaz_conversations_v1";
const SETTINGS_KEY = "alenaz_settings_v1";

let conversations = loadJSON(STORAGE_KEY, []);
let currentId = null;
let currentAttachment = null;
let activeTool = null;
let sending = false;
let currentController = null;
let health = null;

let settings = Object.assign({
  displayName: "Guest",
  speak: false,
  compact: false,
  theme: "light",
  language: "en"
}, loadJSON(SETTINGS_KEY, {}));

function loadJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    // Do not log user content or browser storage details.
    console.warn("Could not save local Alenaz data.");
    return false;
  }
}

function safeConversationsForStorage() {
  return conversations.map(function (conversation) {
    return Object.assign({}, conversation, {
      messages: conversation.messages.map(function (message) {
        const copy = Object.assign({}, message);
        if (copy.image && copy.image.indexOf("data:") === 0) {
          delete copy.image;
          copy.imageExpired = true;
        }
        return copy;
      })
    });
  });
}

function saveConversations() {
  const saved = saveJSON(STORAGE_KEY, safeConversationsForStorage());
  if (!saved) {
    showNotice("Browser storage is full or unavailable. Your latest chat changes may not be saved. Export a backup from Saved Chats before closing this tab.");
  }
  window.dispatchEvent(new CustomEvent("alenaz:chats-updated"));
  return saved;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function currentConversation() {
  return conversations.find(function (item) {
    return item.id === currentId;
  }) || null;
}

function ensureConversation() {
  let conversation = currentConversation();
  if (conversation) return conversation;

  conversation = {
    id: uid(),
    title: "New chat",
    created: Date.now(),
    updated: Date.now(),
    messages: []
  };

  conversations.unshift(conversation);
  currentId = conversation.id;
  saveConversations();
  renderHistory();
  return conversation;
}

function newChat() {
  window.dispatchEvent(new CustomEvent("alenaz:before-chat-switch", {detail:{reason:"new"}}));
  window.AlenazLibrary?.close();
  currentId = null;
  currentAttachment = null;
  setTool(null);
  updateAttachmentUI();
  $("promptInput").value = "";
  resizeTextarea();
  renderConversation();
  window.dispatchEvent(new CustomEvent("alenaz:after-chat-switch", {detail:{reason:"new"}}));
  closeSidebarOnMobile();
}

function loadConversation(id) {
  window.dispatchEvent(new CustomEvent("alenaz:before-chat-switch", {detail:{reason:"load"}}));
  window.AlenazLibrary?.close();
  currentId = id;
  currentAttachment = null;
  setTool(null);
  updateAttachmentUI();
  renderHistory();
  renderConversation();
  window.dispatchEvent(new CustomEvent("alenaz:after-chat-switch", {detail:{reason:"load"}}));
  closeSidebarOnMobile();
}

function deleteConversation(id) {
  const conversation = conversations.find(function (item) { return item.id === id; });
  if (!conversation) return;
  if (!window.confirm('Permanently delete "' + (conversation.title || "New chat") + '" from this browser? This cannot be undone.')) return;
  if (currentId === id && currentController) currentController.abort();
  conversations = conversations.filter(function (item) { return item.id !== id; });
  if (currentId === id) {
    currentId = null;
    currentAttachment = null;
    updateAttachmentUI();
    $("promptInput").value = "";
    resizeTextarea();
    renderConversation();
  }
  saveConversations();
  renderHistory();
  window.dispatchEvent(new CustomEvent("alenaz:chat-deleted", { detail: { conversationId: id } }));
}

function updateTitle(conversation) {
  if (!conversation || conversation.title !== "New chat") return;
  const firstUser = conversation.messages.find(function (message) {
    return message.role === "user" && message.text;
  });
  if (!firstUser) return;

  let title = firstUser.text.replace(/\s+/g, " ").trim();
  if (title.length > 34) title = title.slice(0, 34) + "…";
  conversation.title = title || "New chat";
}

function renderHistory() {
  const list = $("historyList");
  list.innerHTML = "";

  const ordered = conversations.slice().sort(function (a, b) {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return (b.updated || 0) - (a.updated || 0);
  });

  if (!ordered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-history";
    empty.textContent = "Your conversations will appear here.";
    list.appendChild(empty);
    return;
  }

  ordered.forEach(function (conversation) {
    const wrapper = document.createElement("div");
    wrapper.className = "history-entry";
    wrapper.style.display = "flex";
    wrapper.style.alignItems = "center";
    wrapper.style.gap = "4px";
    const button = document.createElement("button");
    button.className = "history-item" + (conversation.id === currentId ? " active" : "");
    button.style.flex = "1";
    button.style.minWidth = "0";
    button.textContent = (conversation.pinned ? "★ " : "") + (conversation.title || "New chat");
    button.title = conversation.title || "New chat";
    if (conversation.pinned) button.classList.add("pinned");
    button.addEventListener("click", function () {
      loadConversation(conversation.id);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "mini-action";
    remove.textContent = "×";
    remove.title = "Delete conversation";
    remove.setAttribute("aria-label", "Delete " + (conversation.title || "New chat"));
    remove.style.flex = "0 0 30px";
    remove.addEventListener("click", function (event) {
      event.stopPropagation();
      deleteConversation(conversation.id);
    });
    wrapper.appendChild(button);
    wrapper.appendChild(remove);
    list.appendChild(wrapper);
  });
}

function renderConversation() {
  const messages = $("messages");
  const welcome = $("welcome");
  messages.innerHTML = "";

  const conversation = currentConversation();
  if (!conversation || !conversation.messages.length) {
    welcome.classList.remove("hidden");
    return;
  }

  welcome.classList.add("hidden");
  conversation.messages.forEach(function (message) {
    messages.appendChild(createMessageElement(message));
  });

  scrollConversation();
}

function safeExternalUrl(raw) {
  if (typeof raw !== "string" || raw.length > 2048 || [...raw].some(c => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 92)) return null;
  try {
    const parsed = new URL(raw);
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch (error) {
    return null;
  }
}

// Render only safe HTTP(S) anchors, never raw model HTML.
function appendLinkedText(container, value) {
  const pattern = /\[([^\]\n]{1,160})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
  let position = 0;
  let match;
  while ((match = pattern.exec(value)) !== null) {
    if (match.index > position) container.appendChild(document.createTextNode(value.slice(position, match.index)));
    const markdown = !!match[1];
    let rawUrl = markdown ? match[2] : match[3];
    let suffix = "";
    if (!markdown) {
      const trimmed = rawUrl.replace(/[.,;:!?]+$/g, "");
      suffix = rawUrl.slice(trimmed.length);
      rawUrl = trimmed;
    }
    const href = safeExternalUrl(rawUrl.startsWith("www.") ? "https://" + rawUrl : rawUrl);
    if (href) {
      const a = document.createElement("a");
      a.className = "answer-link";
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = markdown ? match[1] : rawUrl;
      a.title = "Open link";
      container.appendChild(a);
    } else {
      container.appendChild(document.createTextNode(match[0].slice(0, match[0].length - suffix.length)));
    }
    if (suffix) container.appendChild(document.createTextNode(suffix));
    position = pattern.lastIndex;
  }
  if (position < value.length) container.appendChild(document.createTextNode(value.slice(position)));
}
function renderAssistantText(container, message) {
  if (Array.isArray(message.sources) && message.sources.length) renderCitedText(container, message.text || "", message.sources);
  else appendLinkedText(container, message.text || "");
}


function addListenControl(body, message) {
  if (message.role !== "assistant" || !message.text || message.image) return;
  const toolbar = document.createElement("div");
  toolbar.className = "message-toolbar alenaz-listen-toolbar";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ai-listen-button";
  button.textContent = "▶ " + appText("guiListen","Listen");
  button.title = appText("guiListen","Listen");
  button.dataset.voiceListen = "1";
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", function () {
    if (!window.AlenazVoice?.play) {
      showNotice("AI voice is not available in this browser. Please refresh Alenaz.");
      return;
    }
    window.AlenazVoice.play(message.text, button);
  });
  toolbar.appendChild(button);
  body.appendChild(toolbar);
}

function createMessageElement(message) {
  const row = document.createElement("div");
  row.className = "message " + message.role;

  if (message.role === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "A";
    row.appendChild(avatar);
  }

  const body = document.createElement("div");
  body.className = "message-body";

  if (message.text) {
    const text = document.createElement("div");
    text.className = "message-text";
    if (message.voiceTranscript) {
      text.setAttribute("translate", "no");
      text.classList.add("notranslate");
    }

    if (message.role === "assistant") renderAssistantText(text, message);
    else text.textContent = message.text;

    body.appendChild(text);
  }

  if (message.attachmentName) {
    const file = document.createElement("div");
    file.className = "message-file";
    file.textContent = "Attachment · " + message.attachmentName;
    body.appendChild(file);
  }

  if (message.image) {
    const image = document.createElement("img");
    image.className = "message-image";
    image.src = message.image;
    image.alt = message.imageAlt || "Image generated by Alenaz";
    body.appendChild(image);
  } else if (message.imageExpired) {
    const expired = document.createElement("div");
    expired.className = "message-file";
    expired.textContent = "Generated image was not saved in browser history.";
    body.appendChild(expired);
  }

  if (message.role === "assistant" && Array.isArray(message.sources) && message.sources.length) {
    const sourceRow = document.createElement("div");
    sourceRow.className = "source-row";

    message.sources.slice(0, 8).forEach(function (source, index) {
      const url = source && safeExternalUrl(source.url);
      if (!url) return;
      const link = document.createElement("a");
      link.className = "source-chip";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = (index + 1) + " · " + (source.title || source.url);
      sourceRow.appendChild(link);
    });

    body.appendChild(sourceRow);
  }

  addListenControl(body, message);
  row.appendChild(body);
  return row;
}

function renderCitedText(container, text, sources) {
  const usable = sources
    .filter(function (source) {
      return source && safeExternalUrl(source.url) && Number.isInteger(source.end_index) && source.end_index >= 0;
    })
    .slice()
    .sort(function (a, b) {
      return a.end_index - b.end_index;
    });

  if (!usable.length) {
    appendLinkedText(container, text);
    return;
  }

  let cursor = 0;
  usable.forEach(function (source, index) {
    const end = Math.max(cursor, Math.min(text.length, source.end_index));
    if (end > cursor) {
      appendLinkedText(container, text.slice(cursor, end));
    }

    const citation = document.createElement("a");
    citation.className = "citation-link";
    citation.href = safeExternalUrl(source.url);
    citation.target = "_blank";
    citation.rel = "noopener noreferrer";
    citation.title = source.title || source.url;
    citation.textContent = String(index + 1);
    container.appendChild(citation);

    cursor = end;
  });

  if (cursor < text.length) {
    appendLinkedText(container, text.slice(cursor));
  }
}

function addLiveAssistant() {
  $("welcome").classList.add("hidden");

  const row = document.createElement("div");
  row.className = "message assistant";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "A";

  const body = document.createElement("div");
  body.className = "message-body";

  const text = document.createElement("div");
  text.className = "message-text";

  const thinking = document.createElement("div");
  thinking.className = "thinking";
  thinking.innerHTML = "<span></span><span></span><span></span>";
  text.appendChild(thinking);

  body.appendChild(text);
  row.appendChild(avatar);
  row.appendChild(body);
  $("messages").appendChild(row);
  scrollConversation();

  return { row: row, body: body, text: text, thinking: thinking };
}

function scrollConversation() {
  const conversation = document.querySelector(".conversation");
  requestAnimationFrame(function () {
    conversation.scrollTop = conversation.scrollHeight;
  });
}

// Avoid placing replies from a previous conversation in the currently open chat.
function showReplyIfActive(conversation, message, live) {
  if (currentId !== conversation.id) return;
  if (live && live.row.isConnected) {
    live.text.replaceChildren();
    renderAssistantText(live.text, message);
    addListenControl(live.body, message);
  } else {
    $("messages").appendChild(createMessageElement(message));
  }
  scrollConversation();
}

function setTool(tool) {
  // Swearing is a persistent chat mode, not a one-message tool. When a search
  // or image request finishes, return to its visible enabled state.
  if (!tool && $("modeSelect").value === "swear") tool = "swear";
  activeTool = tool;
  const banner = $("modeBanner");
  const searchToggle = $("searchToggle");

  searchToggle.classList.toggle("active", tool === "search");
  searchToggle.setAttribute("aria-pressed", tool === "search" ? "true" : "false");

  if (!tool) {
    banner.classList.add("hidden");
    $("promptInput").placeholder = window.AlenazLanguages?.translate?.("promptPlaceholder") || "Message Alenaz";
    return;
  }

  banner.classList.remove("hidden");

  if (tool === "search") {
    $("modeBannerIcon").textContent = "⌕";
    $("modeBannerText").textContent = "Web search enabled for your next message";
    $("promptInput").placeholder = window.AlenazLanguages?.translate?.("searchPlaceholder") || "Search with Alenaz";
  } else if (tool === "image") {
    $("modeBannerIcon").textContent = "✦";
    $("modeBannerText").textContent = "Image creation enabled for your next message";
    $("promptInput").placeholder = window.AlenazLanguages?.translate?.("imagePlaceholder") || "Describe the image you want";
  } else if (tool === "swear") {
    $("modeBannerIcon").textContent = "⚡";
    $("modeBannerText").textContent = window.AlenazLanguages?.translate?.("swearBanner") ||
      "Strong swearing is ON — no censored curses or pointless apologies.";
    $("promptInput").placeholder = window.AlenazLanguages?.translate?.("swearPlaceholder") ||
      "Say whatever the fuck you want…";
  }

  $("promptInput").focus();
}

// Automatically run clear image and web-search requests; explicit tool buttons override this.
function detectRequestedTool(raw) {
  if (typeof raw !== "string") return null;
  const t = raw.trim().normalize("NFKC").toLowerCase();
  if (!t || t.length > 2500) return null;
  if (/\b(search(?:\s+(?:the\s+)?(?:web|internet))?(?:\s+for)?|browse(?:\s+(?:the\s+)?(?:web|internet))?|google|look\s+up|find\s+(?:me\s+)?(?:a\s+)?(?:website|article|link|source))\b/.test(t) &&
      !/\b(how\s+to|how\s+do\s+i|teach\s+me\s+to)\s+(search|browse|google)\b/.test(t)) return "search";
  if (/\b(latest|breaking)\s+(news|updates|headlines|reports)\b|\b(what's happening|what is happening|news about)\b|\b(current|live)\s+(weather|score|price|news)\b|\b(official website|source links|sources for)\b/.test(t)) return "search";
  if (/\b(show|find|get)\s+(me\s+)?(pictures|photos|images)\s+(of|from|online)\b/.test(t)) return "search";
  if (/(поиск в интернете|найди сайт|найди в интернете|որոնիր ինտերնետում|փնտրիր համացանցում|buscar en internet|recherche sur internet|suche im internet)/.test(t)) return "search";
  if (/\b(how to|how do i|how can i|teach me to|tutorial for|tutorial on|why does|what is)\b.{0,75}\b(create|generate|draw|make|paint|design|render)\b/.test(t)) return null;
  if (/\b(don't|do not|without)\s+(create|generate|draw|make|paint|render)\b/.test(t)) return null;
  if (/\b(generate|create|draw|paint|render|illustrate|sketch|design|make)\b.{0,90}\b(image|picture|photo|illustration|portrait|logo|artwork|wallpaper|poster|icon|banner|drawing)\b/.test(t)) return "image";
  if (/^(draw|paint|sketch|illustrate)\s+(me\s+)?(a\s+|an\s+)?\w/.test(t)) return "image";
  if (/(нарисуй|сгенерируй картинк|создай изображен|նկարիր|ստեղծիր նկար|ստեղծիր պատկեր|genera una imagen|crea una imagen|dessine une image|erstelle ein bild)/.test(t)) return "image";
  return null;
}

function getHistoryForRequest(conversation) {
  return conversation.messages
    .filter(function (message) {
      return (message.role === "user" || message.role === "assistant") && message.text;
    })
    .slice(-12)
    .map(function (message) {
      return { role: message.role, text: message.text };
    });
}

async function sendMessage() {
  if (sending) {
    if (currentController) currentController.abort();
    return;
  }

  const input = $("promptInput");
  const text = input.value.trim();

  if (!text && !currentAttachment) return;

  if (activeTool === "image" && !text) {
    showNotice("Describe the image you want Alenaz to create.");
    return;
  }

  const voiceTurn = !!window.AlenazVoice?.consumePendingVoiceTurn?.();
  const conversation = ensureConversation();
  const requestHistory = getHistoryForRequest(conversation);
  const attachmentForRequest = currentAttachment;
  const toolForRequest = (activeTool === "search" || activeTool === "image") ? activeTool : detectRequestedTool(text);

  const userText = text || "Please analyze this attachment.";
  const userMessage = {
    role: "user",
    text: userText,
    voiceTranscript: voiceTurn,
    attachmentName: attachmentForRequest ? attachmentForRequest.name : null
  };

  conversation.messages.push(userMessage);
  conversation.updated = Date.now();
  updateTitle(conversation);
  saveConversations();
  renderHistory();

  $("welcome").classList.add("hidden");
  $("messages").appendChild(createMessageElement(userMessage));
  scrollConversation();

  input.value = "";
  window.dispatchEvent(new CustomEvent("alenaz:message-sent", {detail:{conversationId:conversation.id}}));
  currentAttachment = null;
  updateAttachmentUI();
  resizeTextarea();
  setTool(null);
  currentController = new AbortController();
  setSending(true);

  const payload = {
    message: userText,
    history: requestHistory,
    mode: $("modeSelect").value,
    language: settings.language || "en",
    voice_auto_language: voiceTurn,
    ...(voiceTurn ? {armenian_variant:window.AlenazVoice?.armenianVariant?.() || "auto"} : {}),
    attachment: attachmentForRequest
  };
  // Optional browser-local demo preferences. No plan or payment claims are sent.
  const previewContext = window.AlenazSubscriptions?.context?.();
  if (previewContext) payload.personalization = previewContext;

  try {
    if (toolForRequest === "search") {
      await sendSearch(conversation, payload);
    } else if (toolForRequest === "image") {
      await sendImage(conversation, userText);
    } else {
      await sendStream(conversation, payload);
    }
  } catch (error) {
    const wasStopped = error && error.name === "AbortError";
    const errorMessage = {
      role: "assistant",
      text: wasStopped ? "Request stopped." : "I hit an error: " + (error.message || "Please retry.")
    };
    if (!conversations.some(function (item) { return item.id === conversation.id; })) return;
    conversation.messages.push(errorMessage);
    conversation.updated = Date.now();
    saveConversations();
    showReplyIfActive(conversation, errorMessage);
  } finally {
    currentController = null;
    setSending(false);
  }
}

async function sendStream(conversation, payload) {
  const live = addLiveAssistant();
  const response = await fetch("/api/chat_stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: currentController.signal
  }).catch(error => {
    live.row.remove();
    throw error;
  });

  if (!response.ok) {
    live.row.remove();
    throw new Error(await responseError(response));
  }
  if (!response.body) {
    live.row.remove();
    throw new Error("Streaming is not available in this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let answer = "";
  let started = false;

  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (!started) {
        live.text.replaceChildren();
        started = true;
      }
      answer += decoder.decode(chunk.value, { stream: true });
      live.text.textContent = answer;
      if (currentId === conversation.id) scrollConversation();
    }
    answer += decoder.decode();
  } catch (error) {
    if (error && error.name === "AbortError") {
      const partial = answer.trim();
      const stopped = {
        role: "assistant",
        text: partial ? partial + "\n\n[Generation stopped]" : "Request stopped."
      };
      conversation.messages.push(stopped);
      conversation.updated = Date.now();
      saveConversations();
      showReplyIfActive(conversation, stopped, live);
      return;
    }
    live.row.remove();
    throw error;
  }

  const assistantMessage = {
    role: "assistant",
    text: answer || "No response received."
  };
  conversation.messages.push(assistantMessage);
  conversation.updated = Date.now();
  saveConversations();
  showReplyIfActive(conversation, assistantMessage, live);
  if (currentId === conversation.id) {
    if (payload.voice_auto_language && !assistantMessage.text.startsWith("[Alenaz error")) {
      window.dispatchEvent(new CustomEvent("alenaz:voice-reply", {detail:{text:assistantMessage.text}}));
    } else if (!payload.voice_auto_language) speakIfEnabled(assistantMessage.text);
  }
}

async function sendSearch(conversation, payload) {
  const live = addLiveAssistant();

  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: currentController.signal
  }).catch(error => {
    live.row.remove();
    throw error;
  });

  if (!response.ok) {
    live.row.remove();
    throw new Error(await responseError(response));
  }

  const data = await response.json().catch(error => {
    live.row.remove();
    throw error;
  });
  live.row.remove();

  const assistantMessage = {
    role: "assistant",
    text: data.answer || "No search answer received.",
    sources: Array.isArray(data.sources) ? data.sources : []
  };

  conversation.messages.push(assistantMessage);
  conversation.updated = Date.now();
  saveConversations();

  showReplyIfActive(conversation, assistantMessage);
  if (currentId === conversation.id) {
    if (payload.voice_auto_language && !assistantMessage.text.startsWith("[Alenaz error")) {
      window.dispatchEvent(new CustomEvent("alenaz:voice-reply", {detail:{text:assistantMessage.text}}));
    } else if (!payload.voice_auto_language) speakIfEnabled(assistantMessage.text);
  }
}

async function sendImage(conversation, prompt) {
  const live = addLiveAssistant();

  const response = await fetch("/api/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: prompt }),
    signal: currentController.signal
  }).catch(error => {
    live.row.remove();
    throw error;
  });

  if (!response.ok) {
    live.row.remove();
    throw new Error(await responseError(response));
  }

  const data = await response.json().catch(error => {
    live.row.remove();
    throw error;
  });
  live.row.remove();

  const assistantMessage = {
    role: "assistant",
    text: settings.language === "hy" ? "Ահա քո նկարագրությամբ ստեղծված նկարը։" : settings.language === "ru" ? "Вот изображение, которое я создал по твоему запросу." : "Here is the image I created from your prompt.",
    image: data.image,
    imageAlt: prompt
  };

  conversation.messages.push(assistantMessage);
  conversation.updated = Date.now();
  saveConversations();

  showReplyIfActive(conversation, assistantMessage);
}

async function responseError(response) {
  try {
    const data = await response.json();
    if (data && data.error) {
      if (data.retry_after) {
        return data.error + " Try again in about " + formatDuration(data.retry_after) + ".";
      }
      return data.error;
    }
  } catch (error) {
    // Fall through to status text.
  }
  return response.statusText || "Request failed.";
}

function formatDuration(seconds) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes < 60) return minutes + " minute" + (minutes === 1 ? "" : "s");
  const hours = Math.ceil(minutes / 60);
  return hours + " hour" + (hours === 1 ? "" : "s");
}

function setSending(value) {
  sending = value;
  const button = $("sendButton");
  button.disabled = false;
  button.classList.toggle("stop-button", value);
  // Keep the original SVG icon intact: the custom UI renders stop state in CSS.
  const label=appText(value?"guiStopGenerating":"guiSend",value?"Stop generating":"Send message");
  button.title=label;
  button.setAttribute("aria-label",label);
  $("voiceButton").disabled = value;
  $("promptInput").setAttribute("aria-busy", value ? "true" : "false");
}

function resizeTextarea() {
  const input = $("promptInput");
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 180) + "px";
}

function showNotice(message) {
  const notice = $("apiNotice");
  notice.textContent = message;
  notice.classList.remove("hidden");
}

function hideNotice() {
  $("apiNotice").classList.add("hidden");
}

async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    health = await response.json();
    window.AlenazTranslationBackend = health.translation_backend || "openai";

    if (health.chat_backend === "ollama") {
      $("modelName").textContent = "Self-hosted · " + (health.chat_model || "AI");
      $("usagePill").textContent =
        (health.hourly_limit || 30) + " local chats/hour · " +
        (health.paid_features_configured ? "Paid tools available" : "Paid tools disabled");
      if (!health.configured) {
        showNotice("Alenaz self-hosted mode needs a reachable, configured model server. Vercel cannot use your laptop's localhost.");
      } else if (!health.paid_features_configured) {
        if (health.image_backend === "drawthings" && health.image_configured) {
          showNotice("Local text and interface translation are configured through Ollama. Draw Things can create images when its HTTP API is enabled. Web search and cloud voice still need separate services.");
        } else if (health.image_backend === "drawthings") {
          showNotice("Local text and interface translation use Ollama. Local images need Draw Things with its HTTP API enabled. Web search and cloud voice still need separate services.");
        } else {
          showNotice("Self-hosted text and interface translation use Ollama. For local image generation, enable Draw Things. Web search and cloud voice need separate services.");
        }
      } else {
        hideNotice();
      }
    } else {
      $("modelName").textContent = health.chat_model || "AI";
      $("usagePill").textContent =
        (health.hourly_limit || 30) + " msgs/hour · " +
        (health.image_daily_limit || 3) + " images/day";
      if (!health.configured) {
        showNotice("Alenaz is ready, but the server needs an OPENAI_API_KEY environment variable before AI features can answer.");
      } else {
        hideNotice();
      }
    }
  } catch (error) {
    $("modelName").textContent = "offline";
    showNotice("Alenaz could not reach its backend.");
  }
}

function updateAttachmentUI() {
  const preview = $("attachmentPreview");

  if (!currentAttachment) {
    preview.classList.add("hidden");
    $("attachmentThumb").style.backgroundImage = "";
    $("attachmentThumb").textContent = "FILE";
    return;
  }

  preview.classList.remove("hidden");
  $("attachmentName").textContent = currentAttachment.name;
  $("attachmentType").textContent = currentAttachment.type || "file";

  const thumb = $("attachmentThumb");
  if ((currentAttachment.type || "").indexOf("image/") === 0) {
    thumb.textContent = "";
    thumb.style.backgroundImage = "url(" + JSON.stringify(currentAttachment.data).slice(1, -1) + ")";
  } else {
    thumb.style.backgroundImage = "";
    thumb.textContent = "FILE";
  }
}

function fileToDataURL(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () {
      resolve(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleFile(file) {
  if (!file) return;

  if (file.size > 8 * 1024 * 1024) {
    showNotice("For this prototype, attachments must be 8 MB or smaller.");
    return;
  }

  const supportedImageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (file.type.startsWith("image/") && !supportedImageTypes.includes(file.type)) {
    showNotice("This image format isn't supported yet. Convert it to JPEG, PNG, GIF, or WebP.");
    return;
  }

  try {
    const data = await fileToDataURL(file);
    currentAttachment = {
      name: file.name,
      type: file.type || "application/octet-stream",
      data: data
    };
    updateAttachmentUI();
    $("promptInput").focus();
  } catch (error) {
    showNotice("I could not read that file.");
  }
}

function startVoice() {
  if (window.AlenazVoice?.toggleRecording) {
    window.AlenazVoice.toggleRecording();
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    showNotice("Voice input is not supported by this browser. Chrome or Safari usually works.");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = window.AlenazLanguages?.speechLocale() || navigator.language || "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  $("voiceButton").classList?.toggle?.("is-recording",true);
  recognition.start();

  recognition.onresult = function (event) {
    const transcript = event.results[0][0].transcript;
    $("promptInput").value = transcript;
    resizeTextarea();
    $("promptInput").focus();
  };

  recognition.onerror = function () {
    showNotice("Voice input could not start. Check microphone permission.");
  };

  recognition.onend = function () {
    $("voiceButton").classList?.toggle?.("is-recording",false);
  };
}

function speakIfEnabled(text) {
  // Previously enabled browser speech must not silently incur paid AI voice usage.
  if (!settings.speak || !text || localStorage.getItem("alenaz_ai_voice_auto_optin_v1") !== "1") return;
  if (window.AlenazVoice?.play) {
    void window.AlenazVoice.play(text);
    return;
  }
  // Never silently substitute a robotic system voice for the selected AI voice.
  showNotice("Natural AI voice is still loading. Tap Listen to play this answer.");
}

function applySettings() {
  $("profileName").textContent = settings.displayName || "Guest";
  $("avatarLetter").textContent = (settings.displayName || "Guest").trim().charAt(0).toUpperCase() || "G";
  document.body.classList.toggle("compact", !!settings.compact);
  document.body.classList.toggle("light", settings.theme === "light");
  $("themeButton").textContent = settings.theme === "light" ? "☾" : "☼";
}

function openSettings() {
  $("displayNameInput").value = settings.displayName || "Guest";
  $("speakToggle").checked = !!settings.speak && localStorage.getItem("alenaz_ai_voice_auto_optin_v1") === "1";
  $("compactToggle").checked = !!settings.compact;
  $("settingsModal").classList.remove("hidden");
}

function closeSettings() {
  $("settingsModal").classList.add("hidden");
}

function saveSettings() {
  settings.displayName = $("displayNameInput").value.trim() || "Guest";
  settings.speak = $("speakToggle").checked;
  try {
    if (settings.speak) localStorage.setItem("alenaz_ai_voice_auto_optin_v1", "1");
    else localStorage.removeItem("alenaz_ai_voice_auto_optin_v1");
  } catch (_) { settings.speak = false; }
  settings.compact = $("compactToggle").checked;
  saveJSON(SETTINGS_KEY, settings);
  applySettings();
  closeSettings();
}

function clearHistory() {
  if (!window.confirm("Permanently delete all conversations saved in this browser? Export a backup first if you want to keep them.")) return;
  conversations = [];
  currentId = null;
  $("promptInput").value = "";
  resizeTextarea();
  window.dispatchEvent(new CustomEvent("alenaz:chats-cleared"));
  saveConversations();
  renderHistory();
  renderConversation();
  closeSettings();
}

function toggleTheme() {
  settings.theme = settings.theme === "light" ? "dark" : "light";
  saveJSON(SETTINGS_KEY, settings);
  applySettings();
}

function closeSidebarOnMobile() {
  if (window.innerWidth <= 820) {
    $("sidebar").classList.remove("open");
  }
}

$("newChatButton").addEventListener("click", newChat);
$("brandButton").addEventListener("click", newChat);
$("sidebarSearch").addEventListener("click", function () {
  window.AlenazLibrary?.close();
  setTool("search");
  closeSidebarOnMobile();
});
$("sidebarImage").addEventListener("click", function () {
  window.AlenazLibrary?.close();
  setTool("image");
  closeSidebarOnMobile();
});
function syncSwearingMode() {
  const enabled = $("modeSelect").value === "swear";
  $("sidebarSwear").setAttribute("aria-pressed",String(enabled));
  $("sidebarSwear").classList.toggle("swear-on",enabled);
}
function selectSwearingMode(enabled) {
  $("modeSelect").value = enabled ? "swear" : "auto";
  setTool(enabled ? "swear" : null);
  syncSwearingMode();
}
$("sidebarSwear").addEventListener("click", function () {
  window.AlenazLibrary?.close();
  selectSwearingMode($("modeSelect").value !== "swear");
  closeSidebarOnMobile();
});
$("modeSelect").addEventListener("change",function () {
  if ($("modeSelect").value === "swear") setTool("swear");
  else if (activeTool === "swear") setTool(null);
  syncSwearingMode();
});
$("searchToggle").addEventListener("click", function () {
  window.AlenazLibrary?.close();
  setTool(activeTool === "search" ? null : "search");
});
$("clearMode").addEventListener("click", function () {
  if (activeTool === "swear") selectSwearingMode(false);
  else setTool(null);
});
$("sendButton").addEventListener("click", sendMessage);
$("voiceButton").addEventListener("click", startVoice);
$("attachButton").addEventListener("click", function () {
  $("fileInput").click();
});
$("fileInput").addEventListener("change", function (event) {
  handleFile(event.target.files[0]);
  event.target.value = "";
});
$("removeAttachment").addEventListener("click", function () {
  currentAttachment = null;
  updateAttachmentUI();
});
$("promptInput").addEventListener("input", resizeTextarea);
$("promptInput").addEventListener("keydown", function (event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    if (!sending) sendMessage();
  }
});

// Dynamic chat buttons update without re-rendering messages or translating user content.
function refreshChatControlLabels(){
  const busy=$("sendButton")?.classList.contains("stop-button");
  const label=appText(busy?"guiStopGenerating":"guiSend",busy?"Stop generating":"Send message");
  if($("sendButton")){$("sendButton").title=label;$("sendButton").setAttribute("aria-label",label);}
  document.querySelectorAll?.("[data-voice-listen='1']").forEach(button=>{
    if(button.getAttribute("aria-pressed")!=="true"){
      button.textContent="▶ "+appText("guiListen","Listen");
      button.title=appText("guiListen","Listen");
    }
  });
}
window.addEventListener("alenaz:language-changed",refreshChatControlLabels);
window.addEventListener("alenaz:ui-translated",refreshChatControlLabels);

document.querySelectorAll(".starter-card").forEach(function (card) {
  card.addEventListener("click", function () {
    const tool = card.getAttribute("data-tool");
    const prompt = card.getAttribute("data-prompt");
    const selectedMode = card.getAttribute("data-set-mode");

    if (selectedMode === "swear") selectSwearingMode(true);
    if (tool) setTool(tool);
    if (prompt) {
      $("promptInput").value = prompt;
      resizeTextarea();
      $("promptInput").dispatchEvent(new Event("input", {bubbles:true}));
      $("promptInput").focus();
    }
  });
});

$("settingsButton").addEventListener("click", openSettings);
$("closeSettings").addEventListener("click", closeSettings);
$("saveSettings").addEventListener("click", saveSettings);
$("clearHistoryButton").addEventListener("click", clearHistory);
$("settingsModal").addEventListener("click", function (event) {
  if (event.target === $("settingsModal")) closeSettings();
});
$("themeButton").addEventListener("click", toggleTheme);
$("openSidebar").addEventListener("click", function () {
  $("sidebar").classList.add("open");
});
$("closeSidebar").addEventListener("click", function () {
  $("sidebar").classList.remove("open");
});

syncSwearingMode();
applySettings();
renderHistory();
renderConversation();
resizeTextarea();
loadHealth();
