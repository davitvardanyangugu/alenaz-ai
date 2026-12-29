# Alenaz AI

Alenaz is a ChatGPT-style AI assistant prototype built with Flask and the OpenAI API.

## Features

- Streaming AI chat with Stop generating (client-side cancellation)
- Web search with safe HTTP(S) source links
- Image generation
- Image understanding
- PDF and document attachments
- Voice input and browser text-to-speech
- Saved Chats workspace: pin, rename, move, delete and search across chat content
- Personal folders and organized conversation library
- Browser-local JSON export/import backups (chats and folders)
- Local profile name and account-status center (not an online login)
- Command center with keyboard shortcuts and a recent chats dashboard
- Searchable prompt library with 14 editable starting prompts, categories and browser-local favorites
- Per-conversation autosaved message drafts (browser-local only; never submitted automatically)
- Markdown (.md) download of the currently opened conversation, including safe source URLs
- Auto, Study, Creative, Code and opt-in Swearing modes (casual profanity allowed; no hateful or abusive content)
- Dark/light themes
- Languages dashboard control and settings picker with 184 ISO 639-1 choices and custom language names
- Equal priority display for 182 language options; Azerbaijani and Turkish remain available in a separate non-priority group
- Existing Armenian, Russian and English interface translations, plus on-demand translated dashboard labels for other prioritized languages
- Language preference sent to AI chat and web search and used where supported for voice
- Prototype chat/image limits
- Automatic routing of clear image-generation and web-search requests (no tool click required)
- Clickable safe public website links and verified web-search sources
- Official Alenaz branding, browser tab icon and a truthful beta-status note
- Free / Plus / Premium **local-only feature previews** (no real subscriptions, checkout or charges)
- Plus preview: handwritten Memory+ notes, response personas, guided image prompts, browser voice-speed settings and printable PDF chat reports
- Premium preview: up to five local assistant presets, guided source-based research prompts, structured coding starters and Plus features
- Video Studio, advanced image editing, full multi-step Deep Research, cloud agents and higher paid usage limits are **not** active
- Mobile-responsive UI

## AI voice beta

Alenaz has three distinct voice actions:

- **◉ Voice message**: record up to 20 seconds, then tap stop. Transcription automatically detects the spoken language; if the composer is empty and the text is clear, Alenaz immediately sends it, replies using the spoken language, and plays its spoken answer. If the composer already contains a draft, the transcript is appended and stays unsent so no draft is lost.
- **☎ Live talk**: real-time speech-to-speech with server-managed ephemeral WebRTC credentials, automatic voice turn detection, live captions, microphone mute and End Call. No repeated tap to send is needed. The browser no longer ends calls at ten minutes. The provider currently limits each Realtime session to **60 minutes**; use Retry call to start a new session if the provider ends it. To protect the public paid API from abuse, new connection attempts still have a guardrail of **12 per hour per IP** by default (configurable up to 30). This is an experimental beta. Provider account access to `gpt-realtime-2.1-mini` is required; if unavailable, voice messages remain usable.
- **▶ Listen**: individual AI replies can be spoken via the current Speech API with a voice selected in Preferences. Clips are cached in browser memory, not written to chat history. The auto-read setting still requires opt-in.

**iPhone reliability update:** The realtime quota tracker now initializes correctly (fixes the production `KeyError: 'realtime'` that caused HTTP 500 before connecting). Call startup and SDP negotiation have bounded timeouts, failure explanations and Retry call controls. The native iOS media scrubber is hidden; when Safari blocks autoplay there is an **Enable speaker** button. The interface shows an elapsed-time counter instead of a broken 00:00 audio bar. Both short voice-note and live-call transcription services are prompted to preserve the **original spoken language in its native alphabet**, with live captions marked `translate=no` to prevent browser translation. Speech recognition can still misidentify a language or spelling; no speech model guarantees every language/dialect.\n\n**Privacy and language:** Audio and transcribed text are sent to the configured external AI provider only when the user records or starts a live call. Live microphone capture stops when the call ends or the page is left. Live-call audio and transcripts are not stored in Alenaz's saved chat history. Neither speech recognition nor synthetic speech is guaranteed to work perfectly in every one of the 184 listed languages; support varies by dialect, model and browser. The main provider key stays server-only; browser WebRTC gets a 30-second scoped token, never the long-lived key.

Current safety limits: maximum 20 seconds of audio capture per recording (2 MB uploaded), up to 1,300 characters per audio playback, and by default six **new** text-to-speech generations and six transcriptions per hour per IP in each running server process. All subscription previews, including Free, have access to natural AI speech and transcription. Generated clips are kept temporarily in a small in-memory cache (maximum 16 clips or 10 MB), so replaying a **cached** clip does not call the API again. The cache is cleared when the page reloads or closes, and older clips may be evicted. This is unlimited replay of a cached clip, **not unlimited new AI generation**. **These per-process limits are not sufficient as global public-scale financial protection under serverless autoscaling.** Before a broad launch, add persistent per-account quotas, abuse defenses and spending limits.

**Important migration:** OpenAI's `gpt-4o-mini-tts` Speech API model sunsets **January 6, 2027**. Migrate to `gpt-realtime-2.1-mini` and the Realtime API before then. Voice playback quality depends on the input language and model, and Alenaz cannot guarantee perfect support for every language offered in its text selector. The voice is AI-generated, not a human recording. HTTPS and microphone permission are required.

Backend settings: `ALENAZ_TTS_MODEL`, `ALENAZ_STT_MODEL`, `ALENAZ_TTS_HOURLY_LIMIT`, `ALENAZ_STT_HOURLY_LIMIT`, `ALENAZ_REALTIME_MODEL`, `ALENAZ_REALTIME_HOURLY_LIMIT`, and optional `ALENAZ_SAFETY_SALT`. Keep `OPENAI_API_KEY` in server environment variables. `POST /api/voice/realtime_session` creates a short-lived client secret; the browser then connects directly to the provider using WebRTC. Live voice incurs separate API charges. **There is no browser-enforced call duration cutoff. Individual provider sessions have a 60-minute maximum, and the process-local per-IP token-issuance guard is not a hard spending cap.** Before scaling publicly, enforce session duration and account quotas server-side and configure provider-level spend limits.

## Public beta / advertising readiness

The pricing cards in **Plans & premium** are **illustrative demos**. Anyone can preview their behavior locally; they do not provide a paid entitlement, higher model quotas, or payment processing. Do **not** advertise Plus or Premium as purchasable or promise advanced features that do not actually work. The feature lab only prepares editable prompts. The user must press **Send** to make a real API request, which continues to use the server's existing quotas and model configuration.

**Currently testable:** chat, search with source links, image generation when configured, voice dictation/read-aloud (device dependent), folders, local memory notes, response personas, saved assistant presets, printable PDF chat reports, and guided image/research/code starters. These tools require a supported browser and a working configured AI provider for API-backed requests.

**Before public paid advertising:** establish eligible merchant account ownership, implement verified accounts and secure server-side plan entitlements, install robust abuse/billing controls, assess provider costs, publish clear privacy/terms/cancellation information, and test across devices. Do not collect payment-card details directly in the app or promise video generation until a reliable supported provider is integrated.

## Prompt library, drafts and Markdown export

Choose **Prompt library** in the sidebar to browse study, creative, code and everyday prompts. Search and favorite templates; selecting **Use prompt** adds editable text to the message composer without sending an API request.

Unsent message drafts are saved in this browser as you type and restored when you switch back to a conversation (or refresh the page while composing a new chat). Clicking **New conversation** starts a blank message. Sending a message clears the relevant draft; clearing all chats clears local drafts.

Choose **Chat .md** in the bottom-left sidebar while a conversation is open to download a readable Markdown transcript. It includes text, attachment filenames, and validated source URLs, but not image bytes. **Backup** still saves your full browser-local conversation library as JSON and supports restoring it through Saved Chats.

Drafts, prompt favorites and exported transcripts stay on your device unless you choose to share them. They are not online accounts or cloud sync, and browser storage is not encrypted. Protect exported chat files because they may contain personal information.

## Language preferences — Alenaz 06

Open **🌐 Languages** beside the light/dark theme control on the dashboard, or open **Preferences → Languages**. All supported language options except Azerbaijani (`az`) and Turkish (`tr`) appear under **Priority Languages** with identical labels and styling. Azerbaijani and Turkish remain selectable under **Other Languages**. These are display preferences only: no language is disabled, and all selections follow the same chat/search API path. Search among 184 ISO 639-1 language codes, or enter an additional language name under **Can't find it?**.

The chosen language is saved **in this browser** as a preference, and sent with chat and web-search requests so Alenaz is instructed to answer primarily in that language. The same choice controls browser speech language when the device supports it. Changing the preference does not automatically translate previously saved messages.

Built-in interface translations now cover **all 405 interface labels in Armenian and Russian**, alongside the English originals, including voice-call controls, voice message status, account dialog, Prompt Library and Saved Chats. These three languages do not require a network translation request for the interface. **Every language selection**, including Azerbaijani and Turkish in their separate menu section, can request on-demand interface translation; their menu grouping does not affect translation access. While the translation loads (or if it fails), untranslated copy may temporarily remain in English, and AI fluency is not guaranteed. AI fluency, dialect recognition, reading direction, speech input and text-to-speech are **not guaranteed** for every language; rare and custom language names are best-effort. This does not provide independently verified translations for every language worldwide.

User-selected language values are validated on the server before being included in model instructions. No third-party translation widget or new cloud account is required.

### Live-call language fallback

The live-call session receives the validated selected interface language as a **hint only when short or unclear speech is hard to identify**. When the user clearly speaks a different language, the voice model must follow what was actually spoken instead of automatically translating into the dashboard's language. Transcripts still aim to preserve the original writing system; recognition and regional pronunciation remain model-dependent.

## Swearing mode

Choose **⚡ Strong swearing mode** from the dashboard tool cards, sidebar, composer mode selector, or command center. It stays visibly enabled until you change mode or press the **×** on the mode banner. In informal chats it now asks the AI to use unmistakable profanity (including **fuck**, **fucking**, and **motherfucker** in consensual friendly banter), without euphemisms, masking, or automatic apologies just for language. This is an opt-in style, **not** permission for hate speech, threats, targeted harassment, or unsafe content; when Alenaz makes a genuine error, it should still acknowledge and correct it. Sensitive/professional answers may remain clean.

## Dashboard translations

Most languages previously changed only the AI reply preference while the dashboard stayed in English. The app now requests localized dashboard text when you select a language beyond the built-in UI translations. The dashboard labels are translated in small independently cached batches (up to 48 public labels per request). Prompt Library templates (up to 18 keys per batch) and Premium Lab copy load only when opened. Successful batches appear immediately and stay cached. A failed batch no longer causes the entire language to fail: the Retry action fetches only missing or incomplete batches, leaving completed translations intact. Only a fixed, public set of UI labels is sent to the AI translation service; private chats, drafts and profile details are never submitted for this purpose. Successful translations are cached in your current browser, and a visible Retry option appears if translation is unavailable. The app ships **instant core dashboard labels in 15 common languages** (Spanish, French, German, Italian, Portuguese, Dutch, Polish, Ukrainian, Georgian, Arabic, Chinese, Japanese, Korean, Hindi and Greek), with the remaining labels loading in the background. Translation requests now default to a smaller, faster model (`ALENAZ_TRANSLATION_MODEL=gpt-4.1-mini`); if that model is unavailable to the account, the configured chat model is a fallback. The translation model is configurable on the server, and no secret is sent to the browser.

Translations are best-effort. When the provider is unavailable, a batch is incomplete or the per-IP anti-abuse allowance is reached, only the unfinished labels fall back to English and the user can retry. The server permits 48 translation batches per IP per hour to accommodate multiple languages; these limits are not a guarantee of provider availability. Azerbaijani and Turkish remain selectable in the separate non-priority section and now use the same on-demand interface translation service as the other language options. Rare-language AI responses and device speech voices are best-effort rather than universally guaranteed.

## Alenaz original controls and comprehensive UI language support

The selected language now updates not only the original dashboard labels but also **live voice statuses, microphone/recording feedback, connection errors, call and speaker buttons, accessibility labels, account settings, and saved-library actions**. Active call text re-localizes on language changes while the user's actual spoken transcript stays in its original script. The translation catalog contains only fixed, public UI copy; no chat titles, user messages, audio, or saved profile content are uploaded for UI translation.

**Custom Alenaz GUI buttons** are drawn using inline SVG (not image files or external icon services) and a local stylesheet. Composer actions include attachment, recording, live call and send/stop. Voice-call controls use original mute/speaker/retry/hangup designs with mobile touch targets, visible keyboard focus, pressed state and reduced-motion support. Actual buttons remain semantic HTML controls rather than replacing functionality with decorative images. The new UI continues to be usable without translations loading, falling back to English where translations are unavailable.


### Smart Voice quality choice (December 2026)

In **Preferences → Live call intelligence**, choose **Balanced** (default, lower-cost `gpt-realtime-2.1-mini`) or **Smart** (opt-in `gpt-realtime-2.1`). The preference stays in this browser and takes effect at the start of the next live call. Model names can be overridden with `ALENAZ_REALTIME_MODEL` and `ALENAZ_REALTIME_SMART_MODEL`. Invalid options are rejected server-side; never accept arbitrary model IDs from the browser.

**Smart** uses considerably more paid API audio tokens than Balanced (around 3.2 times the per-token input/output audio rates at the time of implementation); availability depends on the account. Do not silently move all public callers to the more expensive model. The full model may improve complex voice conversations but cannot guarantee accuracy. Neither model in this application has a live web-search tool during Realtime calls; for current factual claims the assistant is instructed not to invent verification.

Both qualities now have improved live dialogue instructions: respond to the actual question, account for corrections and earlier context, distinguish knowledge from guesses, never invent facts or sources, and acknowledge errors rather than rambling or changing subjects. If Smart is unavailable, the user gets a clear instruction to switch back to Balanced. Browser language selection does not affect model cost or quality, and creator-credit behavior remains unchanged.

### Extended live conversation behavior (December 2026)

- Removed the old browser auto-hangup at 10 minutes: the call timer now displays elapsed time only.
- The voice model can generate **up to 4096 output tokens per response**, increased from the previous 300-token cap, and is explicitly asked to finish detailed questions and longer explanations rather than forcing a 1–3 sentence reply.
- Semantic VAD uses **low eagerness** so the caller can pause for longer while thinking. Automatic cancellation of a speaking answer due to newly detected background speech is disabled, so speaking over Alenaz no longer stops the answer mid-sentence. To stop the voice, use End call.
- When the provider reports a response incomplete due to its output-token maximum, the browser automatically requests **one** in-context continuation (not an unbounded loop). Other interruption or provider errors remain subject to provider limits.
- Calls are metered by the external API provider and may cost money even if the site does not charge users. Raise/monitor provider spend limits and add persistent per-account rate limits before broadly advertising public access. There is **no honest way to guarantee unlimited free calls** on this paid API.

## Chat-first home and expandable dashboard

The previous marketing-style home (large hero display, feature marketplace cards, activity panels and inspiration list) has been replaced with a **clean, chat-first landing screen**. A centered heading says **Happy Sunday / Happy Monday / ... / Happy Saturday**, and the secondary line asks **What's on your mind today?**. Both use the currently selected UI language; reviewed Armenian and Russian translations are available immediately, other languages use the existing on-demand UI translation system. The weekday comes from the device's local date and refreshes while the app is open, including when switching back to the tab after midnight.

The message composer remains the single primary action. Its **mode chip** opens the expandable dashboard, as does the top-left circular control. The dashboard contains real **Auto, Study, Creative, Code and opt-in Strong swearing** mode buttons; selecting a mode updates the existing composer mode state and clears any previously active Search/Image tool so the next message does not silently use the wrong tool. Web Search, Image generation, voice, saved chats, prompts, settings and the account panel are still available from the drawer instead of crowding the initial screen. The drawer works on both phones and desktop, supports Escape and outside-tap closing, and exposes pressed/expanded accessibility states.

**New browsers use the light theme by default** to match the simplified look; previously saved dark/light theme preferences remain respected. Chat conversations and features are not removed, and the server/provider APIs are unchanged by the redesign.

## Armenian voice variants and iPhone audio reliability

**Preferences → Armenian voice pronunciation** now offers **Automatic (follow speaker)**, **Eastern Armenian (Հայաստան)** and **Western Armenian (Արեւմտահայերէն)**. The setting is saved only in this browser and influences *Listen* speech generation, voice-note chat replies and live speech sessions. It does **not** rewrite source transcripts, auto-translate messages, or force Armenian when the speaker changes languages. Text-to-speech may not reproduce the selected regional accent accurately, depending on the underlying model and voice; this is a best-effort pronunciation instruction, not two independently recorded native voice packs.

**Voice glitch mitigation:** Speech playback now invalidates obsolete audio callbacks when stopped or retried, cleans up the previous audio element, differentiates cached replay from new API synthesis, and shows an interruption message if audio stalls. An iPhone that blocks new audio after an asynchronous generation can retry Listen with the already-cached clip from a new tap, without generating another clip. Live calls expose the manual **Enable speaker** control when output stalls, a remote track is muted or Safari returns with suspended playback; the disconnected-network recovery window is longer. This improves common browser interruptions but cannot guarantee glitch-free audio when the network or provider is unstable. No paid provider audio was generated during code-only tests.

## Saved Chats and local profiles

Choose **Saved chats** in the sidebar to open a separate library with folders, pinned conversations, full-text search, and actions to rename, move or delete chats. Deleted chats require confirmation.

Use **Export** to download a JSON backup and **Import** to restore it in this browser. Your backup may contain personal conversations, so store it somewhere private.

**Account & sync** currently provides a local display-name profile only. This is **not a real login or account**, and it does not sync conversations between devices. Chats, folders and profile settings are stored in the current browser.

For real sign-up/sign-in and cross-device sync, the deployed Flask app needs a trusted authentication provider (for example Clerk) plus a persistent database, with server-verified user sessions and per-user access controls. Those services have not yet been provisioned on Vercel. Do not expose cloud sync or password forms until this is implemented.

## Mac / VS Code setup

The easiest local setup is now:

```bash
git clone https://github.com/davitvardanyangugu/alenaz-ai.git ALENAZ
cd ALENAZ
bash setup_mac.sh
```

The setup script automatically creates a virtual environment, installs dependencies, and opens the secure API-key setup if needed.

Your API key is stored in **macOS Keychain**. It is not written into GitHub or the source code.

After the first setup, start Alenaz with:

```bash
bash start_mac.sh
```

Then open:

`http://localhost:5050`

To diagnose the local setup:

```bash
source venv/bin/activate
python doctor.py
```

To remove the saved API key:

```bash
source venv/bin/activate
python remove_key.py
```

## Models

Defaults:

- Chat: `gpt-6-luna`
- Images: `gpt-image-2.5-sunburst`

They can be overridden with `ALENAZ_MODEL` and `ALENAZ_IMAGE_MODEL`.

## Secret priority

Alenaz checks for an API key in this order:

1. `OPENAI_API_KEY` environment variable
2. macOS Keychain entry for Alenaz

A local `.env` file is also supported through `python-dotenv` and is ignored by Git.

## Security, privacy and current limitations

- Alenaz was created by David Vardanyan. The underlying AI models are supplied by an external provider, not trained by the application creator.
- **Chat history, folders, and settings are stored locally in the browser** using `localStorage`. These records are not encrypted or synchronized between devices. Someone with access to the same unlocked browser profile may be able to read them. Clearing browser data may erase them; export a backup if needed.
- When you send a message, search query, generated-image prompt or attachment, the browser sends its content to the Flask API, which passes it to the configured external AI provider for processing. No application database is currently storing these requests, but the provider handles data under its own terms and policies. Do not assume end-to-end encryption or zero retention.
- The interface loads web fonts from Google Fonts, which results in browser requests to Google. There is no separate analytics tracker added by this project.
- Uploaded attachments must use supported image, PDF, text or Office formats and are limited to approximately 8 MB. Unsupported formats are rejected with a clear error.
- Generated image bytes are intentionally excluded from persistent local history; reopening a previous chat may show an expired-image notice.
- Server-side API keys stay in environment variables or the local macOS Keychain. Never place a secret in browser code, GitHub source, or chat messages.
- The API validates request structure, file MIME/data URL consistency and citation URL schemes, blocks obvious cross-origin browser requests, and sets HTTP response security headers. These measures do **not** substitute for authenticated users or dedicated abuse protection.
- The browser's **Stop generating** control cancels its request and saves any received partial reply. The external provider may still incur work or charges after a disconnect.
- **Prototype usage quotas are held in per-process memory and keyed using request IP headers.** They are not a secure global limit across Vercel instances and can be unreliable behind proxies. Before a public release, use a shared rate limiter, abuse monitoring and per-user budgets.
- Web-search citations still require verification by the user for consequential decisions. Citation filtering protects links; it does not independently prove the cited claim.

## Testing

Install dependencies with `python -m pip install -r requirements.txt`, then run:

```bash
python -m unittest discover -s tests -v
python -m py_compile app.py
node --check static/app.js
node --check static/studio.js
node --check static/library.js
node --check static/features.js
node --test tests/test_frontend.cjs tests/test_features.cjs tests/test_language_priority.cjs
```

The Python tests use mocked AI provider responses; they do not spend API credits. They cover request validation, upload handling, origin checks, identity instructions, citation link safety, error sanitization, upload-size failures and security headers. Node tests simulate enough of the browser to verify client-side link safety, cancellation, and cross-chat response isolation. Full visual, accessibility, real-browser and provider-performance testing still require dedicated end-to-end checks.

## Next infrastructure improvements

1. Connect managed authentication and a private database before offering real online accounts or cross-device sync.
2. Replace per-process quota counters with a shared, abuse-resistant rate limiter.
3. Add browser end-to-end tests for chat, Stop generating, Saved Chats, mobile navigation, and keyboard accessibility.
4. Add operational monitoring with appropriate data minimization and clear consent where necessary.


## Public temporary website

If `cloudflared` is installed, you can launch Alenaz and a temporary public Cloudflare URL together with one command:

```bash
bash public_mac.sh
```

The script starts Alenaz on port 5050, checks that it is healthy, and then creates a temporary `trycloudflare.com` tunnel. Keep the terminal open while the public site is online. Press Control+C to stop both.

For a permanent custom domain, use a named Cloudflare Tunnel and connect a domain you control. Do not expose the OpenAI API key in browser-side code.

## Alenaz-owned model API (optional self-hosted inference)

Alenaz has an optional **Ollama / OpenAI-compatible text gateway**. The Flask app still exposes `/api/chat_stream`, but it can run against an open-weight model hosted on your own machine or a GPU server. **It does not create or train a new foundation model** and it does not make GPU compute free. Local inference avoids OpenAI per-message charges, but uses your own CPU/GPU, electricity, disk space and RAM.

### Local Mac development (no paid text inference API)

1. Install Ollama from https://ollama.com/download, and start the local service.
2. In Terminal, download a model: `ollama pull qwen3:8b`. For smaller machines, choose a smaller Ollama model and adjust the model variable.
3. In the Alenaz project environment, configure the following **server-only** variables:

```env
ALENAZ_CHAT_BACKEND=ollama
ALENAZ_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
ALENAZ_OLLAMA_MODEL=qwen3:8b
ALENAZ_PAID_FEATURES=disabled
```

4. Start the existing Flask app using `bash start_mac.sh`. Local chat now streams from Ollama via `/api/chat_stream`; the Alenaz identity, modes and validated conversation history are preserved.

To restore the existing hosted chat without touching the saved conversations, set `ALENAZ_CHAT_BACKEND=openai` and ensure `OPENAI_API_KEY` is configured.

**Important:** `localhost` on a Vercel Function is **not your Mac**. Public Vercel deployments need a reachable inference service with adequate GPU resources, HTTPS, and a separate authentication layer. Never publicly expose an unauthenticated Ollama port. A remote deployment requires:

```env
ALENAZ_CHAT_BACKEND=ollama
ALENAZ_OLLAMA_BASE_URL=https://your-authenticated-inference-host.example/v1
ALENAZ_OLLAMA_MODEL=qwen3:8b
ALENAZ_OLLAMA_API_KEY=<server-side token from your authenticated inference host>
ALENAZ_PAID_FEATURES=disabled
```

If `ALENAZ_PAID_FEATURES=disabled`, OpenAI-backed search, image generation, dynamic interface translation, text-to-speech and realtime voice will be unavailable. Those tools require dedicated replacements. Leaving the variable unset preserves them where a paid provider is configured. The application **never automatically falls back to OpenAI** after a local chat failure. Optional local vision requires an actually vision-capable Ollama model plus `ALENAZ_OLLAMA_VISION=enabled`; local PDF/Office understanding is not implemented.

### Optional private OpenAI-style Alenaz API

With self-hosted chat enabled, set a random secret of at least 32 characters as `ALENAZ_PRIVATE_API_TOKEN` in the server environment (never in browser JavaScript). Without that secret, the endpoint is disabled. Send a JSON request to **`POST /api/v1/chat/completions`**:

```bash
curl -X POST http://127.0.0.1:5050/api/v1/chat/completions \
  -H "Authorization: Bearer $ALENAZ_PRIVATE_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model":"alenaz","messages":[{"role":"user","content":"Hello, Alenaz"}]}'
```

The endpoint supports an optional `"stream":true` with SSE Chat Completion chunks. Its model is fixed by the server, not selectable by clients. It accepts bounded text-only roles, rejects user-supplied system instructions, and uses the existing prototype request limiter. **This is a private development API, not a secure multi-tenant or unlimited public API product.** A public launch needs accounts, key rotation, shared rate limiting, per-user metering, abuse controls, and operational monitoring.

### Test and production status

Run `python -m unittest discover -s tests -v` and the existing Node tests. Provider behavior is mocked in the test suite; actual answer quality, model availability and speed must be tested on your chosen hardware. Vercel can continue using the existing OpenAI provider until you deliberately configure an authenticated external inference server. No remote GPU server or paid resource is automatically provisioned.

## Free local images on 8 GB M3 Mac (Draw Things)

`ollama` and Qwen generate **text only**. To generate actual images with no per-image API charges, Alenaz can now call the **Draw Things** local image-generation app. This is separate from the chat model; it uses your Mac's shared 8 GB memory and will take time to run. An image-model app must be downloaded and configured; the integration alone does not install image models.

1. Install Draw Things from the official website: https://drawthings.ai/ or its Mac App Store listing.
2. In Draw Things, download a **Stable Diffusion 1.5**-family model (not SDXL or large FLUX models as a first test on an 8 GB Mac). Select 512×512 and make one image manually in an open Draw Things project. This confirms it can run on your hardware.
3. In Draw Things settings, find **Advanced → API Server**. Turn on the **HTTP** API on port **7860**, binding to **localhost/127.0.0.1 only**. Do **not** expose port 7860 to your LAN or the internet. Some versions require you to turn the API server back on after relaunch.
4. In your Mac Terminal, while both Ollama and Draw Things are open, set the following server-only environment variables **in the same Terminal session before starting Flask**:

```bash
export ALENAZ_CHAT_BACKEND=ollama
export ALENAZ_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
export ALENAZ_OLLAMA_MODEL=qwen3:4b-instruct
export ALENAZ_IMAGE_BACKEND=drawthings
export ALENAZ_DRAWTHINGS_URL=http://127.0.0.1:7860
export ALENAZ_PAID_FEATURES=disabled
python app.py
```

5. Open **http://127.0.0.1:5050** on the Mac and ask Alenaz to **generate an image of a small blue robot**. Alenaz calls `POST /sdapi/v1/txt2img` on Draw Things directly. The response displays the generated image in chat. Alternatively, test the local image server:

```bash
curl -s http://127.0.0.1:5050/api/health
```

When `"image_backend":"drawthings"` and `"image_configured":true` appear, the *configuration* is valid. Actual model availability is checked when an image is requested. If you want to try Draw Things alone: use `curl -s http://127.0.0.1:7860/sdapi/v1/options` to see whether the local API responds. An HTTP error or empty result may indicate the server is disabled or the model is not ready.

**8 GB Mac warning:** Ollama and image generation compete for unified memory. You may need to stop the loaded Qwen model before generating a picture: `ollama ps`, then `ollama stop qwen3:4b-instruct`. Ollama reloads its model on the next chat request. Alenaz sends only one local image job at a time, at 512×512 and 16 steps by default. Expect slower image generation than cloud providers and keep the Mac awake. The model and Draw Things versions affect image style and output quality.

**Safety and costs:** Only localhost Draw Things is permitted by this integration, and Vercel cannot reach this localhost API. Do not publicly tunnel or port-forward Draw Things itself; the local Flask site also lacks production-grade accounts and shared abuse protection. For a public Mac-backed Alenaz, a protected HTTPS tunnel and server-side identity/rate-limits are required, and image requests should have stricter controls because they can saturate an 8 GB machine. `ALENAZ_PAID_FEATURES=disabled` guarantees no paid OpenAI call from this image route. Cloud image generation can still be restored deliberately by setting `ALENAZ_IMAGE_BACKEND=openai` and enabling the paid features. **Web search, automatic localization, and cloud voice are separate integrations.**

For automated checks, run `python -m unittest discover -s tests -q`. Tests mock Draw Things and cannot prove that its actual image-generation model is installed or that your machine will generate an image successfully.

## Local website translation through Ollama (no per-label API charges)

Alenaz can now use its existing **Ollama text model** for website UI translations, including the 184-language selector. Chat's selected language already guides normal replies; this specifically fixes the separate translated **buttons, headings, prompts, and dashboards**.

With these settings, no extra download or paid translation service is necessary:

```bash
export ALENAZ_CHAT_BACKEND=ollama
export ALENAZ_OLLAMA_MODEL=qwen3:4b-instruct
export ALENAZ_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
export ALENAZ_UI_TRANSLATION_BACKEND=auto
export ALENAZ_PAID_FEATURES=disabled
python app.py
```

The `auto` selection follows the existing chat backend. You may use `ALENAZ_UI_TRANSLATION_BACKEND=ollama` to explicitly select local translation. `openai` remains the default when the chat provider is OpenAI; no paid provider is used automatically when Ollama translation fails.

**Memory and UX:** The local model translates **16 core labels, 10 prompt-library labels or 12 lab labels per request**, always one request at a time in the browser. Results appear progressively. Successfully translated chunks are saved in the browser and in a bounded server-side cache; partial translations remain visible and can be retried. Reviewed Armenian and Russian interface translations remain built-in and immediate, and English is the original source. A 4B model can make mistakes—especially in rarer languages—and translating all 315+ labels may take a while on an 8 GB fanless Mac. You may continue chatting during translation, but response speed can be slower.

**To test on your Mac**, after restarting Flask with the above variables:

```bash
curl -s http://127.0.0.1:5050/api/health
curl -s http://127.0.0.1:5050/api/ui_translations \
  -H 'Content-Type: application/json' \
  -d '{"language":"fr","section":"core","part":0}'
```

Check `"translation_backend":"ollama"` in the health result; a non-empty `translations` object in the second result confirms actual local inference. Invalid/malformed model output is rejected rather than represented as a correct translation. This sends **only fixed, public UI text and the chosen language** to the configured inference model, never conversation history. No public online translation service is created by this feature. The cloud-deployed Vercel site still requires its own configured provider because it cannot contact a Mac's localhost.

## Instant shared language packs + selected-language chat replies

The interface and the AI conversation are **two separate translation paths**:

- **Interface:** The initial English copy and the reviewed Armenian/Russian copy are built in. Fifteen additional common languages have instant core-label mini-packs. For any other language, Alenaz first checks a reusable pretranslated pack (no AI call), then translates only missing labels with the configured UI translation provider.
- **Messages:** Chat requests still send the user's current language selection to the live model. The user message remains untouched; the AI's newly generated response follows the selected language. Changing languages does not rewrite the chat history. Responses in rare languages depend on model capability and may need correction.
- **Shared caching:** When Ollama translates missing labels successfully on the Mac, Alenaz saves only fixed, public UI labels into `locale_cache/<language>.json`. No chat content is stored there. After a restart or for a different browser, `GET /api/ui_locale_pack?language=fr` returns the saved translations in one HTTP request. It also reports which sections are complete. A complete section switches instantly without hitting the model.
- **CPU impact:** Once each section is translated, switching that language no longer requires model inference. A language or section that has never been translated still needs Ollama, which consumes Mac resources **once for missing labels**. The 8 GB Mac continues to use its existing one-at-a-time local translation batches.
- **Costs and rollout:** Pretranslating all 184 choices (405 UI labels each) to high quality has **not** been completed or verified. The saved-pack system now supports every selectable standard language, but it cannot conjure missing translations. Fully prebuilding all languages in advance will require a one-time translation run and quality review, preferably away from the Mac if it must not use the Mac's resources. Don't represent a mostly-English fallback as a completed localized language pack.
- **Deployment:** Vercel's runtime filesystem is not persistent, so checked-in curated packs belong under `static/locale_packs/<code>.json`, with the JSON format below. The Mac's `locale_cache/` directory is ignored by Git. If you want to publish a completed and reviewed pack, copy its JSON file into `static/locale_packs/` and commit it. The server verifies the content version and source hash to prevent stale packs when labels change.

Example (a generated pack contains a longer source hash and more keys):
```json
{"version":1,"source_hash":"<hash from locally generated pack>","translations":{"home":"Accueil"}}
```

To verify performance without affecting any cloud keys:

```bash
curl -s 'http://127.0.0.1:5050/api/ui_locale_pack?language=fr'
```

When `"complete_sections":{"core":true,...}` appears, the French core interface will load from the saved pack without additional Ollama generation. If it says `false`, some labels still require a first translation. Completed packs use negligible CPU beyond reading a small JSON file. In case of an incorrect AI translation, manually correct the reviewed pack rather than permanently caching misinformation.
