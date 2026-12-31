/* Half-duplex local calls. End each turn on silence and pause capture during playback. */
(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const dialog = el("liveVoiceDialog"), player = el("liveVoiceAudio");
  let lastState = "";
  const state = key => {
    lastState = key;
    el("liveVoiceState").textContent = window.AlenazLanguages?.translate?.(key) || key;
  };
  window.addEventListener("alenaz:language-changed", () => { if (lastState) state(lastState); });
  const visible = (node, show) => node.classList.toggle("hidden", !show);
  let current = null;

  function end() {
    const call = current;
    current = null;
    if (call) {
      call.controller.abort();
      call.turnController?.abort();
      clearInterval(call.timer);
      clearInterval(call.monitor);
      if (call.recorder?.state === "recording") call.recorder.stop();
      call.stream?.getTracks().forEach(track => track.stop());
      call.context?.close().catch(() => {});
      player.onended = player.onerror = null;
      player.pause();
      player.removeAttribute("src");
      player.load();
      if (call.url) URL.revokeObjectURL(call.url);
    }
    el("liveVoiceButton").setAttribute("aria-pressed", "false");
    visible(dialog, false);
  }

  function fail(call, error) {
    if (current !== call) return;
    end();
    visible(dialog, true);
    visible(el("retryLiveVoice"), true);
    state(error.message || "Local call failed. Try again.");
  }

  async function post(call, path, body) {
    const json = !(body instanceof FormData);
    const response = await (window.alenazFetch || fetch)(path, {
      method: "POST", signal: (call.turnController || call.controller).signal,
      headers: json ? {"Content-Type": "application/json"} : {},
      body: json ? JSON.stringify(body) : body,
    });
    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      const error = new Error(details.error || "Local voice service is unavailable.");
      error.status = response.status;
      throw error;
    }
    return response;
  }

  // Each turn can be interrupted without ending the microphone session.
  const activeTurn = (call, turn) => current === call && call.turn === turn;

  function takeSpeechSegment(value, alreadySpeaking = false, flush = false) {
    const sentence = /[.!?։。！？][”"'’]?(?=\s|$)/g;
    let cut = 0, match;
    while ((match = sentence.exec(value))) cut = match.index + match[0].length;
    if (cut >= (alreadySpeaking ? 48 : 4)) return [value.slice(0, cut), value.slice(cut)];
    if (value.length >= 100) {
      let split = Math.max(value.lastIndexOf(",", 95), value.lastIndexOf(" ", 95));
      if (split < 48) split = 100;
      return [value.slice(0, split), value.slice(split)];
    }
    return flush ? [value, ""] : ["", value];
  }

  async function speakPiece(call, turn, text, measured) {
    if (!activeTurn(call, turn)) return;
    state("noteGenerating");
    const response = await post(call, "/api/voice/speak", {
      text, speed: window.AlenazPremiumLab?.voiceRate?.() || 1,
    });
    const clip = await response.blob();
    if (!activeTurn(call, turn)) return;
    const url = URL.createObjectURL(clip);
    call.url = url;
    player.src = url;
    const ended = new Promise((resolve, reject) => {
      const cancel = () => resolve();
      call.turnController.signal.addEventListener("abort", cancel, {once: true});
      const release = () => call.turnController.signal.removeEventListener("abort", cancel);
      player.onended = () => { release(); resolve(); };
      player.onerror = () => { release(); reject(new Error("Unable to play the local voice.")); };
    });
    state("liveAnswering");
    try {
      await player.play();
      if (!activeTurn(call, turn)) return;
      if (!measured.started) {
        measured.started = true;
        const details = {
          speechEndToPlaybackMs: Math.round(performance.now() - measured.speechEnd),
          transcriptionMs: Math.round(measured.transcriptionEnd - measured.transcriptionStart),
          firstModelTextMs: Math.round(measured.firstModelText - measured.modelStart),
          firstTtsToPlaybackMs: Math.round(performance.now() - measured.firstTtsStart),
        };
        // Timing data only: never log recorded audio, message text or transcripts.
        window.dispatchEvent(new CustomEvent("alenaz:call-performance", {detail: details}));
      }
    } catch (error) {
      if (!activeTurn(call, turn)) return;
      if (error.name !== "NotAllowedError") throw error;
      state("liveSpeakerNeeded");
      visible(el("enableLiveAudio"), true);
    }
    await ended;
    if (call.url === url) {
      URL.revokeObjectURL(url);
      call.url = null;
    }
  }

  async function reply(call, blob) {
    const turn = ++call.turn;
    call.turnController = new AbortController();
    call.processing = true;
    const measured = {speechEnd: call.lastSpeechEnd || performance.now(), started: false};
    const data = new FormData();
    data.append("audio", blob, "turn");
    state("noteTranscribing");
    let transcript;
    measured.transcriptionStart = performance.now();
    try {
      transcript = (await (await post(call, "/api/voice/transcribe", data)).json()).text;
    } catch (error) {
      if (error.status === 422 && activeTurn(call, turn)) {
        call.processing = false;
        listen(call);
        return;
      }
      throw error;
    }
    measured.transcriptionEnd = performance.now();
    if (!activeTurn(call, turn)) return;
    if (!transcript?.trim()) { call.processing = false; listen(call); return; }
    el("liveVoiceCaption").textContent = transcript;
    state("liveThinking");
    measured.modelStart = performance.now();
    measured.firstModelText = measured.modelStart;
    const response = await post(call, "/api/chat_stream", {
      message: transcript, history: call.history, voice_auto_language: false,
      mode: el("modeSelect").value, language: window.AlenazLanguages?.get?.() || "en",
      armenian_variant: window.AlenazVoice?.armenianVariant?.() || "auto",
    });
    if (!activeTurn(call, turn)) return;

    let answer = "", buffer = "", firstText = true;
    let voiceError = null;
    let speechTail = Promise.resolve();
    let spoke = false;
    function queue(part) {
      const spoken = window.AlenazVoice.readable(part);
      if (!spoken?.trim()) return;
      if (!spoke) measured.firstTtsStart = performance.now();
      spoke = true;
      speechTail = speechTail.then(async () => {
        if (!activeTurn(call, turn) || voiceError) return;
        try { await speakPiece(call, turn, spoken, measured); }
        catch (error) { voiceError = error; }
      });
    }
    function ingest(delta) {
      if (!delta || !activeTurn(call, turn)) return;
      if (firstText) { firstText = false; measured.firstModelText = performance.now(); }
      answer += delta;
      buffer += delta;
      el("liveVoiceCaption").textContent = answer;
      if (answer.includes("[Alenaz error:")) return;
      while (true) {
        const [part, rest] = takeSpeechSegment(buffer, spoke);
        if (!part) break;
        buffer = rest;
        queue(part);
      }
    }
    if (response.body?.getReader) {
      const reader = response.body.getReader(), decoder = new TextDecoder();
      while (activeTurn(call, turn)) {
        const {done, value} = await reader.read();
        if (done) break;
        ingest(decoder.decode(value, {stream: true}));
      }
      ingest(decoder.decode());
    } else {
      ingest(await response.text());
    }
    if (!activeTurn(call, turn)) return;
    if (!answer.trim() || answer.includes("[Alenaz error:"))
      throw new Error("Ollama could not finish the reply.");
    if (buffer.trim()) queue(buffer);
    call.history.push({role: "user", text: transcript}, {role: "assistant", text: answer});
    call.history = call.history.slice(-12);
    await speechTail;
    if (!activeTurn(call, turn)) return;
    if (voiceError) throw voiceError;
    call.processing = false;
    listen(call);
  }

  function interrupt() {
    const call = current;
    if (!call?.processing) return;
    ++call.turn;
    call.turnController?.abort();
    call.turnController = null;
    call.processing = false;
    player.pause();
    player.onended = player.onerror = null;
    player.removeAttribute("src");
    player.load();
    if (call.url) URL.revokeObjectURL(call.url);
    call.url = null;
    visible(el("enableLiveAudio"), false);
    listen(call);
  }

  // Half-duplex prevents loudspeaker feedback. Tapping the answer caption
  // interrupts speech and lets the user speak without ending the call.
  const caption = el("liveVoiceCaption");
  caption.setAttribute("role", "button");
  caption.setAttribute("tabindex", "0");
  caption.setAttribute("title", "Tap to interrupt and speak");
  caption.addEventListener("click", interrupt);
  caption.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      interrupt();
    }
  });

  function listen(call) {
    if (current !== call || call.processing) return;
    state(call.muted ? "liveMicMuted" : "liveListening");
    const recorder = new MediaRecorder(call.stream);
    call.recorder = recorder;
    const chunks = [], samples = new Uint8Array(call.analyser.fftSize);
    const start = performance.now();
    let lastSpeech = 0;
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => fail(call, new Error("Microphone recording failed."));
    recorder.onstop = () => {
      clearInterval(call.monitor);
      if (current !== call) return;
      if (!lastSpeech || call.muted) { listen(call); return; }
      call.lastSpeechEnd = lastSpeech;
      reply(call, new Blob(chunks, {type: recorder.mimeType})).catch(error => {
        if (error.name === "AbortError" || current !== call) return;
        fail(call, error);
      });
    };
    recorder.start();
    call.monitor = setInterval(() => {
      call.analyser.getByteTimeDomainData(samples);
      const power = samples.reduce((sum, n) => sum + ((n - 128) / 128) ** 2, 0) / samples.length;
      const now = performance.now();
      if (!call.muted && power > 0.0004) lastSpeech = now;
      if (now - start >= 19500 || (lastSpeech && now - lastSpeech >= 650)) recorder.stop();
    }, 75);
  }

  function muteLabel(muted) {
    const button = el("muteLiveVoice");
    const key = muted ? "guiUnmute" : "guiMute";
    button.setAttribute("aria-pressed", String(muted));
    const label = button.querySelector(".gui-button-label");
    label.dataset.alenazI18n = key;
    label.textContent = window.AlenazLanguages?.translate?.(key) || (muted ? "Unmute mic" : "Mute mic");
  }

  async function start() {
    if (current) return;
    if (window.AlenazVoice?.isRecording?.()) {
      el("voiceStatus").textContent = window.AlenazLanguages?.translate?.("liveRecordingFirst") || "Finish the voice message first.";
      return;
    }
    const call = {controller: new AbortController(), history: [], muted: false, turn: 0, processing: false};
    current = call;
    visible(dialog, true);
    visible(el("retryLiveVoice"), false);
    visible(el("enableLiveAudio"), false);
    el("liveVoiceButton").setAttribute("aria-pressed", "true");
    muteLabel(false);
    el("liveVoiceCaption").textContent = "";
    el("liveVoiceTimer").textContent = "00:00";
    state("liveRequestingMic");
    try {
      window.AlenazVoice?.stopSpeech?.();
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia)
        throw new Error("Open Alenaz on localhost in a browser with microphone support.");
      call.context = new (window.AudioContext || window.webkitAudioContext)();
      await call.context.resume();
      if (current !== call) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}});
      if (current !== call) { stream.getTracks().forEach(track => track.stop()); return; }
      call.stream = stream;
      call.analyser = call.context.createAnalyser();
      call.context.createMediaStreamSource(stream).connect(call.analyser);
      const started = Date.now();
      call.timer = setInterval(() => {
        const seconds = Math.floor((Date.now() - started) / 1000);
        el("liveVoiceTimer").textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
      }, 1000);
      listen(call);
    } catch (error) { fail(call, error); }
  }

  el("liveVoiceButton").addEventListener("click", () => current ? end() : start());
  el("endLiveVoice").addEventListener("click", end);
  el("retryLiveVoice").addEventListener("click", start);
  el("enableLiveAudio").addEventListener("click", () => {
    const call = current;
    if (call) player.play().then(() => visible(el("enableLiveAudio"), false)).catch(error => fail(call, error));
  });
  el("muteLiveVoice").addEventListener("click", () => {
    if (!current?.stream) return;
    current.muted = !current.muted;
    current.stream.getAudioTracks().forEach(track => { track.enabled = !current.muted; });
    muteLabel(current.muted);
    state(current.muted ? "liveMicMuted" : "liveMicOn");
  });
  dialog.addEventListener("keydown", event => { if (event.key === "Escape") end(); });
  window.addEventListener("pagehide", end);
  window.addEventListener("alenaz:before-chat-switch", end);
  window.AlenazLiveVoice = {isActive: () => !!current, end};
})();

