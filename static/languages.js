/* Alenaz languages — local preferences, VIP languages and broad ISO 639-1 catalog.
   Other language names can be entered directly. Assistant support depends on the model. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const CODES = "aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg sh si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu".split(" ");
  const VALID = new Set(CODES);
  // Display ranking only. Both non-priority languages remain selectable.
  const NON_PRIORITY = new Set(["az","tr"]);
  const NATIVE_LABELS = [
    {code:"hy",name:"Armenian",native:"Հայերեն",flag:"🇦🇲"},
    {code:"ru",name:"Russian",native:"Русский",flag:"🇷🇺"},
    {code:"en",name:"English",native:"English",flag:"🇬🇧"}
  ];
  const FALLBACK_NAMES = {
    af:"Afrikaans",am:"Amharic",ar:"Arabic",az:"Azerbaijani",be:"Belarusian",bg:"Bulgarian",bn:"Bengali",
    bs:"Bosnian",ca:"Catalan",cs:"Czech",cy:"Welsh",da:"Danish",de:"German",el:"Greek",es:"Spanish",
    et:"Estonian",eu:"Basque",fa:"Persian",fi:"Finnish",fr:"French",ga:"Irish",gd:"Scottish Gaelic",
    he:"Hebrew",hi:"Hindi",hr:"Croatian",hu:"Hungarian",id:"Indonesian",is:"Icelandic",it:"Italian",
    ja:"Japanese",ka:"Georgian",kk:"Kazakh",km:"Khmer",ko:"Korean",ku:"Kurdish",ky:"Kyrgyz",
    la:"Latin",lt:"Lithuanian",lv:"Latvian",mk:"Macedonian",ml:"Malayalam",mn:"Mongolian",mr:"Marathi",
    ms:"Malay",my:"Burmese",ne:"Nepali",nl:"Dutch",no:"Norwegian",pa:"Punjabi",pl:"Polish",
    ps:"Pashto",pt:"Portuguese",ro:"Romanian",sk:"Slovak",sl:"Slovenian",so:"Somali",sq:"Albanian",
    sr:"Serbian",sv:"Swedish",sw:"Swahili",ta:"Tamil",te:"Telugu",th:"Thai",tr:"Turkish",
    uk:"Ukrainian",ur:"Urdu",uz:"Uzbek",vi:"Vietnamese",yi:"Yiddish",zh:"Chinese",zu:"Zulu"
  };
  const COMPLETE_LANGUAGE_NAMES = {
  "aa": "Afar",
  "ab": "Abkhazian",
  "ae": "Avestan",
  "af": "Afrikaans",
  "ak": "Akan",
  "am": "Amharic",
  "an": "Aragonese",
  "ar": "Arabic",
  "as": "Assamese",
  "av": "Avaric",
  "ay": "Aymara",
  "az": "Azerbaijani",
  "ba": "Bashkir",
  "be": "Belarusian",
  "bg": "Bulgarian",
  "bi": "Bislama",
  "bm": "Bambara",
  "bn": "Bangla",
  "bo": "Tibetan",
  "br": "Breton",
  "bs": "Bosnian",
  "ca": "Catalan",
  "ce": "Chechen",
  "ch": "Chamorro",
  "co": "Corsican",
  "cr": "Cree",
  "cs": "Czech",
  "cu": "Church Slavic",
  "cv": "Chuvash",
  "cy": "Welsh",
  "da": "Danish",
  "de": "German",
  "dv": "Divehi",
  "dz": "Dzongkha",
  "ee": "Ewe",
  "el": "Greek",
  "en": "English",
  "eo": "Esperanto",
  "es": "Spanish",
  "et": "Estonian",
  "eu": "Basque",
  "fa": "Persian",
  "ff": "Fulah",
  "fi": "Finnish",
  "fj": "Fijian",
  "fo": "Faroese",
  "fr": "French",
  "fy": "Western Frisian",
  "ga": "Irish",
  "gd": "Scottish Gaelic",
  "gl": "Galician",
  "gn": "Guarani",
  "gu": "Gujarati",
  "gv": "Manx",
  "ha": "Hausa",
  "he": "Hebrew",
  "hi": "Hindi",
  "ho": "Hiri Motu",
  "hr": "Croatian",
  "ht": "Haitian Creole",
  "hu": "Hungarian",
  "hy": "Armenian",
  "hz": "Herero",
  "ia": "Interlingua",
  "id": "Indonesian",
  "ie": "Interlingue",
  "ig": "Igbo",
  "ii": "Sichuan Yi",
  "ik": "Inupiaq",
  "io": "Ido",
  "is": "Icelandic",
  "it": "Italian",
  "iu": "Inuktitut",
  "ja": "Japanese",
  "jv": "Javanese",
  "ka": "Georgian",
  "kg": "Kongo",
  "ki": "Kikuyu",
  "kj": "Kuanyama",
  "kk": "Kazakh",
  "kl": "Kalaallisut (Greenlandic)",
  "km": "Khmer",
  "kn": "Kannada",
  "ko": "Korean",
  "kr": "Kanuri",
  "ks": "Kashmiri",
  "ku": "Kurdish",
  "kv": "Komi",
  "kw": "Cornish",
  "ky": "Kyrgyz",
  "la": "Latin",
  "lb": "Luxembourgish",
  "lg": "Ganda",
  "li": "Limburgish",
  "ln": "Lingala",
  "lo": "Lao",
  "lt": "Lithuanian",
  "lu": "Luba-Katanga",
  "lv": "Latvian",
  "mg": "Malagasy",
  "mh": "Marshallese",
  "mi": "Māori",
  "mk": "Macedonian",
  "ml": "Malayalam",
  "mn": "Mongolian",
  "mr": "Marathi",
  "ms": "Malay",
  "mt": "Maltese",
  "my": "Burmese",
  "na": "Nauru",
  "nb": "Norwegian Bokmål",
  "nd": "North Ndebele",
  "ne": "Nepali",
  "ng": "Ndonga",
  "nl": "Dutch",
  "nn": "Norwegian Nynorsk",
  "no": "Norwegian",
  "nr": "South Ndebele",
  "nv": "Navajo",
  "ny": "Nyanja",
  "oc": "Occitan",
  "oj": "Ojibwa",
  "om": "Oromo",
  "or": "Odia",
  "os": "Ossetian",
  "pa": "Punjabi",
  "pi": "Pali",
  "pl": "Polish",
  "ps": "Pashto",
  "pt": "Portuguese",
  "qu": "Quechua",
  "rm": "Romansh",
  "rn": "Rundi",
  "ro": "Romanian",
  "ru": "Russian",
  "rw": "Kinyarwanda",
  "sa": "Sanskrit",
  "sc": "Sardinian",
  "sd": "Sindhi",
  "se": "Northern Sami",
  "sg": "Sango",
  "sh": "Serbo-Croatian",
  "si": "Sinhala",
  "sk": "Slovak",
  "sl": "Slovenian",
  "sm": "Samoan",
  "sn": "Shona",
  "so": "Somali",
  "sq": "Albanian",
  "sr": "Serbian",
  "ss": "Swati",
  "st": "Southern Sotho",
  "su": "Sundanese",
  "sv": "Swedish",
  "sw": "Swahili",
  "ta": "Tamil",
  "te": "Telugu",
  "tg": "Tajik",
  "th": "Thai",
  "ti": "Tigrinya",
  "tk": "Turkmen",
  "tl": "Filipino",
  "tn": "Tswana",
  "to": "Tongan",
  "tr": "Turkish",
  "ts": "Tsonga",
  "tt": "Tatar",
  "tw": "Akan",
  "ty": "Tahitian",
  "ug": "Uyghur",
  "uk": "Ukrainian",
  "ur": "Urdu",
  "uz": "Uzbek",
  "ve": "Venda",
  "vi": "Vietnamese",
  "vo": "Volapük",
  "wa": "Walloon",
  "wo": "Wolof",
  "xh": "Xhosa",
  "yi": "Yiddish",
  "yo": "Yoruba",
  "za": "Zhuang",
  "zh": "Chinese",
  "zu": "Zulu"
};
  const STRINGS = {
    en: {
      languages:"Languages", languageSub:"Choose the language Alenaz speaks with you.", vip:"PRIORITY LANGUAGES", allLanguages:"OTHER LANGUAGES",
      search:"Search languages by name or code…", custom:"Can't find it? Enter another language", customPlaceholder:"e.g. Western Armenian, Hmong, K'iche'",
      useCustom:"Choose language", close:"Close", selected:"Selected", count:"standard language options",
      languageNote:"All languages remain selectable and can translate the interface. Armenian and Russian labels load instantly; other languages load in small batches and may show English only for unfinished translations. AI and voice quality vary.",
      current:"Current language", newChat:"New conversation", home:"Home", webSearch:"Web search", images:"Image generation",
      command:"Command center", promptLibrary:"Prompt library", savedChats:"Saved chats", account:"Account & sync",
      overview:"Overview", quickActions:"Quick actions", searchButton:"Search", recentChats:"RECENT CHATS",
      findChat:"Find a conversation…", export:"Backup", exportChat:"Chat .md", shortcuts:"Keys",
      greeting:"YOUR SPACE TO THINK BIG", headline1:"Where good ideas", headline2:"become ", headline3:"great things",
      intro:"Meet your new creative sidekick. For the questions, the big plans, and everything you haven't imagined yet.",
      start:"Start creating", explore:"Explore ideas", toolkit:"What do you feel like doing?",
      ask:"Ask anything", research:"Go explore", art:"Make some art", build:"Build something",
      askDesc:"Turn a question into your next breakthrough.",researchDesc:"Search the web and get to the interesting stuff.",
      artDesc:"Dream it up. Watch it come to life.",buildDesc:"From the first line to a finished project.",
      inspiration:"Try one of these.", disclaimer:"Alenaz can make mistakes. Verify information that matters.",
      promptPlaceholder:"Ask anything", preferences:"Preferences", profileQuestion:"What should Alenaz call you?",
      aloud:"Read answers aloud", aloudDesc:"Use your device's built-in text-to-speech voice.",
      compact:"Compact conversations", compactDesc:"Display messages closer together.",
      privacy:"About Alenaz & privacy", privacyDesc:"Alenaz is an AI assistant application created by David Vardanyan and powered by an external AI provider. Your chat history and preferences are saved in this browser, not in a cloud account. When you send messages, use web search, or upload files, that content is processed by the configured AI service. You can export your chats from Saved Chats or clear locally saved conversations here.",
      clear:"Clear all local conversations", save:"Save preferences", modeAuto:"✳ Auto mode",modeStudy:"◎ Study mode",
      modeCreative:"✿ Creative mode",modeCode:"⌘ Code mode",chooseLanguage:"Choose language", languageRow:"Interface & AI response language",
      invalidCustom:"Enter a language name using letters, spaces, hyphens or apostrophes (2–60 characters).",
      allCount:"184 standard choices, plus other languages by name"
    },
    hy: {
      languages:"Լեզուներ", languageSub:"Ընտրիր, թե ինչ լեզվով խոսի քեզ հետ Alenaz-ը։",vip:"ԱՌԱՋՆԱՀԵՐԹ ԼԵԶՈՒՆԵՐ",allLanguages:"ԱՅԼ ԼԵԶՈՒՆԵՐ",
      search:"Որոնել լեզու՝ անունով կամ կոդով…",custom:"Չկա՞ ցանկում։ Մուտքագրիր այլ լեզու",customPlaceholder:"օրինակ՝ Արևմտահայերեն, Hmong",
      useCustom:"Ընտրել լեզուն",close:"Փակել",selected:"Ընտրված է",count:"ստանդարտ լեզու",
      languageNote:"Բոլոր լեզուները հասանելի են և կարող են թարգմանել վահանակը։ Հայերենն ու ռուսերենը բեռնվում են ակնթարթորեն, մյուս լեզուներն աստիճանաբար՝ փոքր բաժիններով։ Սխալի դեպքում միայն չթարգմանված հատվածները կմնան անգլերեն։ AI-ի պատասխանների ու ձայնի որակը կարող է տարբեր լինել։",
      current:"Ընտրված լեզու",newChat:"Նոր զրույց",home:"Գլխավոր",webSearch:"Որոնում համացանցում",images:"Նկարների ստեղծում",
      command:"Հրամանների կենտրոն",promptLibrary:"Հուշումների գրադարան",savedChats:"Պահված զրույցներ",account:"Հաշիվ և համաժամեցում",
      overview:"Գլխավոր",quickActions:"Արագ գործողություններ",searchButton:"Որոնել",recentChats:"ՎԵՐՋԻՆ ԶՐՈՒՅՑՆԵՐ",
      findChat:"Գտնել զրույց…",export:"Պահուստ",exportChat:"Զրույց .md",shortcuts:"Դյուրանցումներ",
      greeting:"ՔՈ ՏԱՐԱԾՔԸ՝ ՄԵԾ ԳԱՂԱՓԱՐՆԵՐԻ ՀԱՄԱՐ",headline1:"Լավ գաղափարները",headline2:"դառնում են ",headline3:"մեծ գործեր",
      intro:"Քո ստեղծագործ օգնականը՝ հարցերի, մեծ ծրագրերի և նոր գաղափարների համար։",
      start:"Սկսել",explore:"Բացահայտել գաղափարներ",toolkit:"Ի՞նչ կցանկանաս անել։",
      ask:"Հարց տուր",research:"Ուսումնասիրել",art:"Ստեղծել նկար",build:"Ստեղծել ծրագիր",
      askDesc:"Հարցդ դարձրու նոր բացահայտում։",researchDesc:"Որոնիր համացանցում ու գտիր օգտակար նյութեր։",
      artDesc:"Նկարագրիր գաղափարդ և ստեղծիր պատկեր։",buildDesc:"Գաղափարից մինչև պատրաստի նախագիծ։",
      inspiration:"Փորձիր սրանք։",disclaimer:"Alenaz-ը կարող է սխալվել։ Կարևոր տեղեկությունը ստուգիր։",
      promptPlaceholder:"Հարցրու ինչ ցանկանաս",preferences:"Կարգավորումներ",profileQuestion:"Ինչպե՞ս դիմի քեզ Alenaz-ը։",
      aloud:"Բարձրաձայն կարդալ պատասխանները",aloudDesc:"Օգտագործել սարքի ձայնային հնարավորությունները։",
      compact:"Կոմպակտ զրույցներ",compactDesc:"Հաղորդագրությունները ավելի մոտ դասավորել։",
      privacy:"Alenaz-ի և գաղտնիության մասին",privacyDesc:"Alenaz-ը Դավիթ Վարդանյանի ստեղծած AI հավելվածն է, որն աշխատում է արտաքին AI մատակարարի միջոցով։ Զրույցներն ու կարգավորումները պահվում են այս դիտարկիչում, ոչ թե ամպային հաշվում։ Ուղարկված հաղորդագրություններն ու ֆայլերը մշակվում են ընտրված AI ծառայության կողմից։ Զրույցները կարող ես արտահանել կամ ջնջել։",
      clear:"Ջնջել տեղային բոլոր զրույցները",save:"Պահպանել կարգավորումները",modeAuto:"✳ Ավտոմատ",modeStudy:"◎ Ուսուցում",
      modeCreative:"✿ Ստեղծագործական",modeCode:"⌘ Ծրագրավորում",chooseLanguage:"Ընտրել լեզուն",languageRow:"Միջերեսի և AI-ի պատասխանների լեզու",
      invalidCustom:"Գրիր լեզվի անունը՝ տառերով, բացատներով կամ գծիկներով (2–60 նիշ)։",
      allCount:"184 ստանդարտ տարբերակ և լրացուցիչ լեզուներ՝ ըստ անվան"
    },
    ru: {
      languages:"Языки",languageSub:"Выбери язык, на котором Alenaz будет общаться с тобой.",vip:"ПРИОРИТЕТНЫЕ ЯЗЫКИ",allLanguages:"ДРУГИЕ ЯЗЫКИ",
      search:"Поиск языка по названию или коду…",custom:"Не нашёл язык? Введи его название",customPlaceholder:"Например: западноармянский, Hmong",
      useCustom:"Выбрать язык",close:"Закрыть",selected:"Выбрано",count:"стандартных языков",
      languageNote:"Все языки доступны и могут переводить интерфейс. Армянский и русский загружаются мгновенно, другие языки — небольшими частями. При сбое английским остаётся лишь непереведённый фрагмент. Качество ИИ и голоса зависит от языка.",
      current:"Текущий язык",newChat:"Новый чат",home:"Главная",webSearch:"Поиск в интернете",images:"Генерация изображений",
      command:"Командный центр",promptLibrary:"Библиотека запросов",savedChats:"Сохранённые чаты",account:"Аккаунт и синхронизация",
      overview:"Обзор",quickActions:"Быстрые действия",searchButton:"Поиск",recentChats:"НЕДАВНИЕ ЧАТЫ",
      findChat:"Найти чат…",export:"Резервная копия",exportChat:"Чат .md",shortcuts:"Клавиши",
      greeting:"ПРОСТРАНСТВО ДЛЯ БОЛЬШИХ ИДЕЙ",headline1:"Хорошие идеи",headline2:"становятся ",headline3:"великими делами",
      intro:"Твой творческий помощник — для вопросов, больших планов и новых идей.",
      start:"Начать",explore:"Исследовать идеи",toolkit:"Что хочешь сделать?",
      ask:"Задать вопрос",research:"Исследовать",art:"Создать изображение",build:"Создать проект",
      askDesc:"Преврати вопрос в открытие.",researchDesc:"Ищи в интернете и находи самое интересное.",
      artDesc:"Придумай и воплоти.",buildDesc:"От первой строки до готового проекта.",
      inspiration:"Попробуй это.",disclaimer:"Alenaz может ошибаться. Проверяй важную информацию.",
      promptPlaceholder:"Спроси что угодно",preferences:"Настройки",profileQuestion:"Как Alenaz должен к тебе обращаться?",
      aloud:"Озвучивать ответы",aloudDesc:"Использовать голосовые возможности устройства.",
      compact:"Компактные сообщения",compactDesc:"Расположить сообщения ближе друг к другу.",
      privacy:"О приложении и конфиденциальности",privacyDesc:"Alenaz — приложение с ИИ, созданное Давидом Варданяном и работающее через внешнего поставщика ИИ. Чаты и настройки хранятся в этом браузере, а не в облачном аккаунте. Отправленные сообщения и файлы обрабатываются ИИ-сервисом. Вы можете экспортировать или удалить локальные чаты.",
      clear:"Удалить все локальные чаты",save:"Сохранить настройки",modeAuto:"✳ Авто",modeStudy:"◎ Обучение",
      modeCreative:"✿ Творчество",modeCode:"⌘ Программирование",chooseLanguage:"Выбрать язык",languageRow:"Язык интерфейса и ответов ИИ",
      invalidCustom:"Введите название языка из букв, пробелов, дефисов или апострофов (2–60 символов).",
      allCount:"184 стандартных языка и дополнительные по названию"
    }
  };
  // Additional dashboard strings share the same fixed source as the server.
  Object.assign(STRINGS.en, {
  "workspace": "Workspace",
  "quickActionsLabel": "Quick actions",
  "dashboardKicker": "THE PERSONAL AI WORKSPACE",
  "heroMeta": "YOUR IDEAS, WITHOUT LIMITS",
  "displayTop": "YOUR CREATIVE SPACE",
  "chatsCount": "CHATS IN THIS BROWSER",
  "messagesCount": "MESSAGES SENT",
  "toolkitLabel": "THE TOOLKIT",
  "toolkitHint": "FOUR WAYS TO GET STARTED",
  "recentLabel": "PICK UP WHERE YOU LEFT OFF",
  "recentHeading": "Recent work",
  "recentAll": "All chats",
  "inspirationLabel": "NEED A SPARK?",
  "inspirationStudyTitle": "Learn anything, faster",
  "inspirationStudyDesc": "Study mode · Guided learning",
  "inspirationCreativeTitle": "Find your next big idea",
  "inspirationCreativeDesc": "Creative mode · Brainstorming",
  "inspirationCodeTitle": "Make a new project",
  "inspirationCodeDesc": "Code mode · Start building",
  "footerLeft": "MADE FOR CURIOUS MINDS",
  "footerRight": "CREATE MORE. IMAGINE BIGGER.",
  "recentEmptyTitle": "Your next great idea starts here.",
  "recentEmptyDesc": "Conversations you create will appear in this space.",
  "greetingMorning": "GOOD MORNING · LET'S MAKE SOMETHING",
  "greetingAfternoon": "GOOD AFTERNOON · MAKE TODAY COUNT",
  "greetingEvening": "GOOD EVENING · IDEAS DON'T SLEEP",
  "conversationTitle": "Conversation",
  "languagesLoading": "Translating your dashboard…",
  "languagesError": "Dashboard translation is unavailable. Alenaz can still reply in your chosen language.",
  "languagesReady": "Dashboard translated",
  "languagesRetry": "Retry",
  "personalSpace": "My workspace",
  "personalSpaceDesc": "Personal space",
  "recentChatsCount": "chats",
  "searchLabel": "Search",
  "modeSwear": "⚡ Strong swearing mode",
  "swearMode": "Strong swearing mode",
  "swearCardTitle": "Strong swearing mode",
  "swearCardDesc": "Bold, uncensored profanity and playful banter. No hate or threats.",
  "swearBanner": "Strong swearing is ON — no censored curses or pointless apologies.",
  "swearPlaceholder": "Say whatever the fuck you want…",
  "imageCreated": "Here is the image I created from your prompt.",
  "searchPlaceholder": "Search with Alenaz",
  "imagePlaceholder": "Describe the image you want"
});
  Object.assign(STRINGS.hy,{
    modeSwear:"⚡ Ուժեղ հայհոյանքներ",swearMode:"Ուժեղ հայհոյանքներ",
    swearCardTitle:"Ուժեղ հայհոյանքներ",swearCardDesc:"Ազատ ու համարձակ խոսք, առանց ատելության կամ սպառնալիքների։",
    swearBanner:"Ուժեղ հայհոյանքներն ակտիվ են՝ առանց անհարկի ներողությունների։",
    swearPlaceholder:"Հարցրու ինչ ուզում ես՝ ազատ ոճով",
    imageCreated:"Ահա քո նկարագրությամբ ստեղծված նկարը։",
    searchPlaceholder:"Որոնել Alenaz-ի օգնությամբ",imagePlaceholder:"Նկարագրիր ցանկալի նկարը"
  });
  Object.assign(STRINGS.ru,{
    modeSwear:"⚡ Жёсткий мат",swearMode:"Жёсткий мат",
    swearCardTitle:"Жёсткий мат",swearCardDesc:"Свободная матерная речь без ненависти и угроз.",
    swearBanner:"Жёсткий мат включён — без цензуры и лишних извинений.",
    swearPlaceholder:"Спроси что угодно — ругательства допустимы",
    imageCreated:"Вот изображение, которое я создал по твоему запросу.",
    searchPlaceholder:"Поиск с Alenaz",imagePlaceholder:"Опиши изображение, которое хочешь создать"
  });
  // New public UI copy uses the same translation catalog as the backend.
  Object.assign(STRINGS.en,{"guiAttach":"Attach a file","guiRecord":"Record a voice message","guiStopRecording":"Stop recording","guiStartCall":"Start a live voice conversation","guiCallOpen":"Live call open","guiSend":"Send message","guiStopGenerating":"Stop generating","guiMute":"Mute mic","guiUnmute":"Unmute mic","guiEndCall":"End call","guiRetryCall":"Retry call","guiSpeaker":"Enable speaker","guiListen":"Listen","guiStopListen":"Stop","guiYou":"You","guiCallTimer":"Call elapsed and maximum time","voiceKicker":"ALENAZ VOICE","voiceTitle":"Talk live with Alenaz","voiceIntro":"Talk naturally in your language. Alenaz will answer aloud.","voicePrivacy":"AI-generated voice. Your microphone audio is processed by the AI provider during the call; it is not saved as a chat recording. Calls have a ten-minute browser limit and hourly limits. Language and accent recognition vary.","voiceAiLabel":"AI voice","voiceAiHelp":"AI voice works in supported languages. New audio has hourly limits; recently cached clips replay without new generation. Recordings and messages are processed by the AI provider.","voiceMarin":"Marin — warm and natural","voiceCedar":"Cedar — calm and steady","voiceCoral":"Coral — bright and friendly","voiceAlloy":"Alloy — balanced","voiceSage":"Sage — composed","voiceNova":"Nova — lively","liveConnecting":"Connecting…","liveEnded":"Call ended.","liveConnected":"Connected. Speak naturally in your language.","liveListening":"Listening…","liveThinking":"Thinking…","liveAnswering":"Alenaz is answering…","liveYourTurn":"Your turn. Keep talking.","liveAudioError":"Audio error. End the call and reconnect if it continues.","liveCheckPermission":"Check microphone permission and your connection, or send a voice message.","liveRecordingFirst":"Stop recording your voice message before starting a call.","liveUnsupported":"Live calls require HTTPS, microphone permission and a supported browser.","liveRequestingMic":"Requesting microphone access…","liveStartingService":"Connecting to Alenaz's voice service…","liveStartingCall":"Starting the call…","liveRetryNetwork":"Voice connection failed. Check your connection and retry.","liveReconnecting":"Reconnecting audio…","liveConnectionLost":"Audio connection lost. Tap Retry call.","liveSpeakerNeeded":"Tap Enable speaker to hear Alenaz.","liveChannelClosed":"The voice channel closed. Tap Retry call.","liveVoiceStartFailed":"Could not start the voice service.","liveInvalidToken":"The voice provider returned no valid connection token.","liveProviderFailed":"The voice provider could not connect the call.","liveTimeout":"Voice connection timed out. Check your connection and retry.","liveMicDenied":"Microphone access denied. Enable it in browser settings and retry.","liveUnavailable":"Live voice is temporarily unavailable.","liveIceTimeout":"The microphone connection timed out.","liveAudioWait":"Waiting for Alenaz's audio stream…","liveSpeakerEnabled":"Speaker enabled. You can talk now.","liveTapSpeaker":"Tap Enable speaker again or allow audio playback.","liveMicMuted":"Microphone muted.","liveMicOn":"Microphone on. Keep talking.","liveIntroCaption":"Listening automatically. Captions appear in the original writing system when supported.","liveTimeLimit":"Ten-minute call limit reached. Start another call if available.","liveServerUnavailable":"Live voice service unavailable. Try again later.","liveRateLimited":"Live call limit reached. Try again later.","noteVoiceSelected":"Next playback uses the selected AI voice.","notePlaybackStopped":"Playback stopped.","noteNoText":"This message has no text to read.","noteReplaying":"Replaying cached AI voice…","noteGenerating":"Generating AI voice…","noteVoiceUnavailable":"AI voice is unavailable.","noteAudioError":"Could not play AI audio.","notePlayingCache":"Playing cached AI voice.","notePlayingNew":"Playing AI voice.","notePlaybackBlocked":"Browser blocked playback. Tap Listen again.","noteTranscribing":"Transcribing speech…","noteEmpty":"No voice was recorded.","noteTooLarge":"Recording is too large. Keep it under 20 seconds.","noteTranscriptionUnavailable":"Could not transcribe the audio.","noteNoClearSpeech":"No clear speech detected.","noteSent":"Voice sent. Alenaz is replying in the language you spoke…","noteDraft":"Transcript added to your draft. Review it and press Send.","noteProcessing":"Processing your voice…","noteEndLiveFirst":"End your live call before recording a voice message.","noteMicUnsupported":"Microphone recording is unavailable in this browser.","noteMicFailed":"Microphone recording failed.","noteRecording":"Recording… Tap again to stop. Maximum 20 seconds.","noteMicDenied":"Microphone permission unavailable. Check browser settings.","noteVoiceError":"Voice transcription failed.","accountKicker":"ALENAZ · YOUR SPACE","accountTitle":"Make it yours.","accountIntro":"Create a personal profile for this browser. Online accounts and sync need secure sign-in.","accountLocal":"Local mode","accountLocalNote":"Not signed in · Chats stay on this device","accountName":"Your display name","accountNamePlaceholder":"What should we call you?","accountSave":"Save local profile","accountFoot":"We don't ask for passwords here. Export a backup to keep your local conversations.","libraryCreate":"Create a folder","libraryKeep":"Keep your ideas together.","libraryName":"Name","libraryChoose":"Choose a folder","libraryCancel":"Cancel","librarySave":"Save changes","libraryTypeName":"Type a name…","promptKicker":"ALENAZ · YOUR TOOLKIT","promptSubtitle":"Find a starting point, favorite it, and customize before sending.","promptFoot":"Prompts go into your message box, never sent automatically. Favorites and drafts stay here.","promptSearch":"Search prompts…","planKicker":"ALENAZ · SUBSCRIPTION STUDIO","planTitle":"Find your superpower.","planSubtitle":"Explore Free, Plus and Premium. Payments are not enabled.","planWarning":"Payments aren't live. Plans are previews and nobody will be charged.","planPreviewFree":"Preview Free","planPlusCheckout":"View Plus checkout","planPremiumCheckout":"View Premium checkout","planDisclaimer":"*Illustrative prices; no payment method is connected and no subscription is activated.","uiSearchConversations":"Search conversations","uiOpenSidebar":"Open sidebar","uiCloseSidebar":"Close sidebar","uiTheme":"Toggle light and dark theme","uiClearTool":"Clear active tool","uiCloseDialog":"Close dialog","uiDownloadBackup":"Download a JSON backup"});
  Object.assign(STRINGS.hy,{"guiAttach":"Կցել ֆայլ","guiRecord":"Ձայնային հաղորդագրություն ձայնագրել","guiStopRecording":"Դադարեցնել ձայնագրումը","guiStartCall":"Սկսել կենդանի ձայնային զրույց","guiCallOpen":"Ձայնային զանգը բաց է","guiSend":"Ուղարկել հաղորդագրությունը","guiStopGenerating":"Դադարեցնել պատասխանը","guiMute":"Անջատել խոսափողը","guiUnmute":"Միացնել խոսափողը","guiEndCall":"Ավարտել զանգը","guiRetryCall":"Կրկին զանգել","guiSpeaker":"Միացնել բարձրախոսը","guiListen":"Լսել","guiStopListen":"Դադարեցնել","guiYou":"Դու","guiCallTimer":"Զանգի անցած և առավելագույն ժամանակը","voiceKicker":"ALENAZ ՁԱՅՆ","voiceTitle":"Խոսիր Alenaz-ի հետ ուղիղ","voiceIntro":"Խոսիր քո լեզվով։ Alenaz-ը կպատասխանի բարձրաձայն։","voicePrivacy":"Ձայնը ստեղծվում է արհեստական բանականությամբ։ Զանգի ընթացքում խոսափողի ձայնը մշակվում է AI ծառայության կողմից և չի պահպանվում որպես զրույցի ձայնագրություն։ Զանգի սահմանաչափը 10 րոպե է, գործում են նաև ժամային սահմանափակումներ։ Լեզվի ճանաչման որակը կարող է տարբեր լինել։","voiceAiLabel":"AI ձայն","voiceAiHelp":"AI ձայնը հասանելի է աջակցվող լեզուներով։ Նոր ձայնի ստեղծումն ունի ժամային սահմանաչափ։ Պահված կարճ ձայնագրությունները հնարավոր է նորից լսել։ Ձայնը մշակում է AI ծառայությունը։","voiceMarin":"Marin — ջերմ և բնական","voiceCedar":"Cedar — հանգիստ և հավասարակշռված","voiceCoral":"Coral — պայծառ և ընկերական","voiceAlloy":"Alloy — հավասարակշռված","voiceSage":"Sage — զուսպ","voiceNova":"Nova — աշխույժ","liveConnecting":"Միանում է…","liveEnded":"Զանգն ավարտվեց։","liveConnected":"Կապը հաստատված է։ Խոսիր քո լեզվով։","liveListening":"Լսում եմ…","liveThinking":"Մտածում եմ…","liveAnswering":"Alenaz-ը պատասխանում է…","liveYourTurn":"Քո հերթն է։ Շարունակիր խոսել։","liveAudioError":"Ձայնային սխալ։ Եթե կրկնվի, ավարտիր զանգը և նորից միացիր։","liveCheckPermission":"Ստուգիր խոսափողի թույլտվությունն ու կապը կամ ուղարկիր ձայնային հաղորդագրություն։","liveRecordingFirst":"Նախ ավարտիր ձայնային հաղորդագրության ձայնագրումը։","liveUnsupported":"Ձայնային զանգերի համար անհրաժեշտ է HTTPS, խոսափողի թույլտվություն և աջակցվող դիտարկիչ։","liveRequestingMic":"Խոսափողի թույլտվություն է պահանջվում…","liveStartingService":"Միանում ենք Alenaz-ի ձայնային ծառայությանը…","liveStartingCall":"Սկսում ենք զանգը…","liveRetryNetwork":"Կապի սխալ։ Ստուգիր ինտերնետը և փորձիր նորից։","liveReconnecting":"Վերամիացնում ենք ձայնը…","liveConnectionLost":"Ձայնային կապն ընդհատվեց։ Սեղմիր «Կրկին զանգել»։","liveSpeakerNeeded":"Alenaz-ին լսելու համար միացրու բարձրախոսը։","liveChannelClosed":"Ձայնային կապն ավարտվեց։ Փորձիր նորից։","liveVoiceStartFailed":"Չհաջողվեց գործարկել ձայնային ծառայությունը։","liveInvalidToken":"Ձայնային ծառայությունը վավեր կապի տվյալներ չտրամադրեց։","liveProviderFailed":"Ձայնային ծառայությունը չկարողացավ կապ հաստատել։","liveTimeout":"Կապի ժամանակը սպառվեց։ Ստուգիր կապը և փորձիր նորից։","liveMicDenied":"Խոսափողի մուտքը մերժված է։ Թույլատրի՛ր այն դիտարկիչի կարգավորումներում։","liveUnavailable":"Ձայնային զանգը ժամանակավորապես անհասանելի է։","liveIceTimeout":"Խոսափողի կապի սպասման ժամանակը սպառվեց։","liveAudioWait":"Սպասում ենք Alenaz-ի ձայնին…","liveSpeakerEnabled":"Բարձրախոսը միացված է։ Կարող ես խոսել։","liveTapSpeaker":"Կրկին սեղմիր բարձրախոսի կոճակը կամ թույլատրի՛ր ձայնի նվագարկումը։","liveMicMuted":"Խոսափողն անջատված է։","liveMicOn":"Խոսափողը միացված է։ Շարունակիր խոսել։","liveIntroCaption":"Լսումն ավտոմատ է։ Աջակցվող լեզուներում ենթագրերը կլինեն բնօրինակ գրով։","liveTimeLimit":"10 րոպեն լրացավ։ Հնարավորության դեպքում կարող ես նոր զանգ սկսել։","liveServerUnavailable":"Ձայնային ծառայությունն անհասանելի է։ Փորձիր ավելի ուշ։","liveRateLimited":"Զանգերի սահմանաչափը լրացել է։ Փորձիր ավելի ուշ։","noteVoiceSelected":"Հաջորդ անգամ կհնչի ընտրված AI ձայնը։","notePlaybackStopped":"Նվագարկումը դադարեցվեց։","noteNoText":"Այս հաղորդագրության մեջ ընթերցվող տեքստ չկա։","noteReplaying":"Նորից նվագարկում ենք պահպանված ձայնը…","noteGenerating":"Ստեղծում ենք AI ձայնը…","noteVoiceUnavailable":"AI ձայնն անհասանելի է։","noteAudioError":"Չհաջողվեց նվագարկել AI ձայնը։","notePlayingCache":"Նվագարկվում է պահպանված ձայնը։","notePlayingNew":"Նվագարկվում է AI ձայնը։","notePlaybackBlocked":"Դիտարկիչը արգելափակել է ձայնը։ Կրկին սեղմիր «Լսել»։","noteTranscribing":"Խոսքը վերածվում է տեքստի…","noteEmpty":"Ձայն չի ձայնագրվել։","noteTooLarge":"Ձայնագրությունը մեծ է։ Սահմանաչափը 20 վայրկյան է։","noteTranscriptionUnavailable":"Չհաջողվեց ճանաչել խոսքը։","noteNoClearSpeech":"Հստակ խոսք չի ճանաչվել։","noteSent":"Ձայնային հաղորդագրությունն ուղարկվել է։ Alenaz-ը պատասխանում է քո լեզվով…","noteDraft":"Տեքստը ավելացվեց սևագրին։ Ստուգիր և ուղարկիր։","noteProcessing":"Մշակվում է ձայնագրությունը…","noteEndLiveFirst":"Ձայնագրելուց առաջ ավարտիր կենդանի զանգը։","noteMicUnsupported":"Այս դիտարկիչում խոսափողով ձայնագրումը հասանելի չէ։","noteMicFailed":"Խոսափողի ձայնագրումը ձախողվեց։","noteRecording":"Ձայնագրում… Կրկին սեղմիր՝ դադարեցնելու համար։ Առավելագույնը 20 վայրկյան։","noteMicDenied":"Խոսափողի թույլտվությունը հասանելի չէ։ Ստուգիր կարգավորումները։","noteVoiceError":"Ձայնի ճանաչման սխալ։","accountKicker":"ALENAZ · ՔՈ ՏԱՐԱԾՔԸ","accountTitle":"Դարձրու քոնը։","accountIntro":"Ստեղծիր անձնական պրոֆիլ այս դիտարկիչի համար։ Առցանց հաշվի համար անհրաժեշտ է անվտանգ մուտք։","accountLocal":"Տեղային ռեժիմ","accountLocalNote":"Մուտք չես գործել · Զրույցները մնում են այս սարքում","accountName":"Ցուցադրվող անունը","accountNamePlaceholder":"Ինչպե՞ս դիմենք քեզ։","accountSave":"Պահպանել տեղային պրոֆիլը","accountFoot":"Այստեղ գաղտնաբառ չենք հարցնում։ Զրույցները պահպանելու համար արտահանիր պահուստային պատճենը։","libraryCreate":"Ստեղծել թղթապանակ","libraryKeep":"Պահիր գաղափարներդ միասին։","libraryName":"Անուն","libraryChoose":"Ընտրիր թղթապանակ","libraryCancel":"Չեղարկել","librarySave":"Պահպանել փոփոխությունները","libraryTypeName":"Գրիր անուն…","promptKicker":"ALENAZ · ՔՈ ԳՈՐԾԻՔՆԵՐԸ","promptSubtitle":"Ընտրիր հուշում, պահիր այն և փոփոխիր ուղարկելուց առաջ։","promptFoot":"Հուշումները ավելացվում են հաղորդագրության դաշտին և ինքնաբերաբար չեն ուղարկվում։","promptSearch":"Որոնել հուշումներ…","planKicker":"ALENAZ · ԲԱԺԱՆՈՐԴԱԳՐՈՒԹՅՈՒՆՆԵՐ","planTitle":"Բացահայտիր հնարավորություններդ։","planSubtitle":"Ծանոթացիր Free, Plus և Premium տարբերակներին։ Վճարումները դեռ ակտիվ չեն։","planWarning":"Վճարումները դեռ ակտիվ չեն։ Տարբերակները ցուցադրական են, գումար չի գանձվում։","planPreviewFree":"Դիտել Free-ը","planPlusCheckout":"Դիտել Plus-ի վճարման էջը","planPremiumCheckout":"Դիտել Premium-ի վճարման էջը","planDisclaimer":"*Գները ցուցադրական են․ վճարման եղանակ միացված չէ, և ոչ մի բաժանորդագրություն չի ակտիվացվում։","uiSearchConversations":"Որոնել զրույցներ","uiOpenSidebar":"Բացել կողային ընտրացանկը","uiCloseSidebar":"Փակել կողային ընտրացանկը","uiTheme":"Փոխել բաց և մուգ թեման","uiClearTool":"Անջատել ակտիվ գործիքը","uiCloseDialog":"Փակել պատուհանը","uiDownloadBackup":"Ներբեռնել պահուստային պատճենը"});
  Object.assign(STRINGS.ru,{"guiAttach":"Прикрепить файл","guiRecord":"Записать голосовое сообщение","guiStopRecording":"Остановить запись","guiStartCall":"Начать голосовой разговор","guiCallOpen":"Голосовой звонок открыт","guiSend":"Отправить сообщение","guiStopGenerating":"Остановить ответ","guiMute":"Выключить микрофон","guiUnmute":"Включить микрофон","guiEndCall":"Завершить звонок","guiRetryCall":"Повторить звонок","guiSpeaker":"Включить динамик","guiListen":"Слушать","guiStopListen":"Остановить","guiYou":"Вы","guiCallTimer":"Время звонка и максимальная длительность","voiceKicker":"ГОЛОС ALENAZ","voiceTitle":"Говорите с Alenaz вживую","voiceIntro":"Говорите на своём языке. Alenaz ответит голосом.","voicePrivacy":"Голос создан ИИ. Звук микрофона во время звонка обрабатывается поставщиком ИИ и не сохраняется как запись чата. В браузере лимит звонка — 10 минут, действуют и почасовые лимиты. Точность распознавания зависит от языка и акцента.","voiceAiLabel":"Голос ИИ","voiceAiHelp":"Голос ИИ доступен на поддерживаемых языках. Создание нового аудио имеет часовые лимиты. Сохранённые клипы можно переслушивать. Аудио обрабатывает ИИ-сервис.","voiceMarin":"Marin — тёплый и естественный","voiceCedar":"Cedar — спокойный и ровный","voiceCoral":"Coral — яркий и дружелюбный","voiceAlloy":"Alloy — нейтральный","voiceSage":"Sage — сдержанный","voiceNova":"Nova — живой","liveConnecting":"Подключение…","liveEnded":"Звонок завершён.","liveConnected":"Соединение установлено. Говорите на своём языке.","liveListening":"Слушаю…","liveThinking":"Думаю…","liveAnswering":"Alenaz отвечает…","liveYourTurn":"Ваша очередь. Продолжайте говорить.","liveAudioError":"Ошибка звука. Если повторится, завершите звонок и подключитесь снова.","liveCheckPermission":"Проверьте доступ к микрофону и интернет или отправьте голосовое сообщение.","liveRecordingFirst":"Сначала остановите запись голосового сообщения.","liveUnsupported":"Для звонков нужны HTTPS, доступ к микрофону и поддерживаемый браузер.","liveRequestingMic":"Запрашиваем доступ к микрофону…","liveStartingService":"Подключаем голосовую службу Alenaz…","liveStartingCall":"Начинаем звонок…","liveRetryNetwork":"Ошибка подключения. Проверьте интернет и повторите.","liveReconnecting":"Восстанавливаем звук…","liveConnectionLost":"Связь потеряна. Нажмите «Повторить звонок».","liveSpeakerNeeded":"Чтобы услышать Alenaz, включите динамик.","liveChannelClosed":"Голосовое соединение закрыто. Повторите звонок.","liveVoiceStartFailed":"Не удалось запустить голосовую службу.","liveInvalidToken":"Голосовая служба не предоставила действительный токен подключения.","liveProviderFailed":"Голосовая служба не смогла подключить звонок.","liveTimeout":"Время подключения истекло. Проверьте сеть и повторите.","liveMicDenied":"Доступ к микрофону запрещён. Разрешите его в настройках браузера.","liveUnavailable":"Голосовой звонок временно недоступен.","liveIceTimeout":"Превышено время ожидания соединения микрофона.","liveAudioWait":"Ожидаем аудио от Alenaz…","liveSpeakerEnabled":"Динамик включён. Можно говорить.","liveTapSpeaker":"Нажмите «Включить динамик» ещё раз или разрешите воспроизведение звука.","liveMicMuted":"Микрофон выключен.","liveMicOn":"Микрофон включён. Продолжайте говорить.","liveIntroCaption":"Прослушивание автоматическое. Субтитры будут на языке оригинала, если он поддерживается.","liveTimeLimit":"Достигнут лимит 10 минут. При возможности начните новый звонок.","liveServerUnavailable":"Голосовая служба недоступна. Попробуйте позже.","liveRateLimited":"Лимит звонков исчерпан. Попробуйте позже.","noteVoiceSelected":"При следующем воспроизведении будет выбранный голос ИИ.","notePlaybackStopped":"Воспроизведение остановлено.","noteNoText":"В сообщении нет текста для чтения.","noteReplaying":"Повторное воспроизведение сохранённого голоса…","noteGenerating":"Создаём голос ИИ…","noteVoiceUnavailable":"Голос ИИ недоступен.","noteAudioError":"Не удалось воспроизвести звук ИИ.","notePlayingCache":"Воспроизводится сохранённый голос.","notePlayingNew":"Воспроизводится голос ИИ.","notePlaybackBlocked":"Браузер заблокировал звук. Нажмите «Слушать» ещё раз.","noteTranscribing":"Распознаём речь…","noteEmpty":"Голос не записан.","noteTooLarge":"Запись слишком большая. Лимит 20 секунд.","noteTranscriptionUnavailable":"Не удалось распознать запись.","noteNoClearSpeech":"Чёткая речь не обнаружена.","noteSent":"Голосовое сообщение отправлено. Alenaz отвечает на вашем языке…","noteDraft":"Текст добавлен в черновик. Проверьте и отправьте.","noteProcessing":"Обработка записи…","noteEndLiveFirst":"Завершите звонок перед записью сообщения.","noteMicUnsupported":"Микрофонная запись недоступна в этом браузере.","noteMicFailed":"Ошибка записи микрофона.","noteRecording":"Запись… Нажмите ещё раз для остановки. Максимум 20 секунд.","noteMicDenied":"Нет доступа к микрофону. Проверьте настройки.","noteVoiceError":"Не удалось распознать речь.","accountKicker":"ALENAZ · ВАШЕ ПРОСТРАНСТВО","accountTitle":"Сделайте своим.","accountIntro":"Создайте профиль в этом браузере. Для онлайн-аккаунта нужен безопасный вход.","accountLocal":"Локальный режим","accountLocalNote":"Вы не вошли · Чаты остаются на устройстве","accountName":"Отображаемое имя","accountNamePlaceholder":"Как к вам обращаться?","accountSave":"Сохранить локальный профиль","accountFoot":"Мы не просим пароль здесь. Сохраните резервную копию, чтобы не потерять чаты.","libraryCreate":"Создать папку","libraryKeep":"Храните идеи вместе.","libraryName":"Имя","libraryChoose":"Выберите папку","libraryCancel":"Отмена","librarySave":"Сохранить изменения","libraryTypeName":"Введите имя…","promptKicker":"ALENAZ · ВАШИ ИНСТРУМЕНТЫ","promptSubtitle":"Выберите шаблон, добавьте в избранное и настройте перед отправкой.","promptFoot":"Шаблоны помещаются в поле сообщения, но не отправляются автоматически.","promptSearch":"Поиск шаблонов…","planKicker":"ALENAZ · ПЛАНЫ","planTitle":"Найдите свою суперсилу.","planSubtitle":"Ознакомьтесь с Free, Plus и Premium. Платежи пока отключены.","planWarning":"Платежи пока не работают. Это предварительный просмотр, списаний нет.","planPreviewFree":"Просмотр Free","planPlusCheckout":"Посмотреть оплату Plus","planPremiumCheckout":"Посмотреть оплату Premium","planDisclaimer":"*Цены примерные; способ оплаты не подключён, подписка не активируется.","uiSearchConversations":"Поиск бесед","uiOpenSidebar":"Открыть боковое меню","uiCloseSidebar":"Закрыть боковое меню","uiTheme":"Сменить светлую и тёмную тему","uiClearTool":"Сбросить выбранный инструмент","uiCloseDialog":"Закрыть окно","uiDownloadBackup":"Скачать резервную копию"});
  Object.assign(STRINGS.en,{"libChatOne":"chat","libChatMany":"chats","libMessageOne":"message","libMessageMany":"messages","libAll":"All conversations","libPinned":"Pinned","libUnfiled":"Unfiled","libPinnedChats":"Pinned conversations","libUnfiledChats":"Unfiled conversations","libUnknownDate":"Unknown date","libNoFolders":"Make a folder to group related chats.","libPinnedTag":"★ PINNED","libUntitled":"Untitled conversation","libStartChat":"Start a conversation with Alenaz.","libPin":"☆ Pin","libUnpin":"★ Unpin","libPinAction":"Pin conversation","libUnpinAction":"Unpin conversation","libMove":"↳ Move","libMoveAction":"Move conversation to folder","libRename":"✎ Rename","libRenameAction":"Rename conversation","libDelete":"× Delete","libDeleteAction":"Delete conversation","libNothingFound":"No matching conversations","libReady":"Your library is ready","libNothingYet":"Nothing here yet","libSearchAgain":"Try another search term or filter.","libStartOrMove":"Start a chat or move a conversation into this section.","libClearSearch":"Clear search","libNewChat":"＋ New conversation","libCreateFolder":"Create a new folder","libCreateDesc":"Group conversations by subject, project, or anything you like.","libCreateAction":"Create folder","libRenameFolder":"Rename folder","libRenameDesc":"Change the name of this collection. Chats stay inside.","libRenameChatDesc":"Give this conversation a memorable name.","libMoveTitle":"Move to a folder","libMoveDesc":"Organize this conversation into a collection.","libMoveConfirm":"Move conversation","libDeleteFolder":"Delete folder","libConvoTitle":"Conversation","libOverview":"Overview"});
  Object.assign(STRINGS.hy,{"libChatOne":"զրույց","libChatMany":"զրույց","libMessageOne":"հաղորդագրություն","libMessageMany":"հաղորդագրություն","libAll":"Բոլոր զրույցները","libPinned":"Ամրացված","libUnfiled":"Առանց թղթապանակի","libPinnedChats":"Ամրացված զրույցներ","libUnfiledChats":"Չդասավորված զրույցներ","libUnknownDate":"Անհայտ ամսաթիվ","libNoFolders":"Ստեղծիր թղթապանակ՝ զրույցները խմբավորելու համար։","libPinnedTag":"★ ԱՄՐԱՑՎԱԾ","libUntitled":"Անվերնագիր զրույց","libStartChat":"Սկսիր զրույց Alenaz-ի հետ։","libPin":"☆ Ամրացնել","libUnpin":"★ Ապամրացնել","libPinAction":"Ամրացնել զրույցը","libUnpinAction":"Ապամրացնել զրույցը","libMove":"↳ Տեղափոխել","libMoveAction":"Տեղափոխել զրույցը թղթապանակ","libRename":"✎ Վերանվանել","libRenameAction":"Վերանվանել զրույցը","libDelete":"× Ջնջել","libDeleteAction":"Ջնջել զրույցը","libNothingFound":"Համապատասխան զրույցներ չկան","libReady":"Քո գրադարանը պատրաստ է","libNothingYet":"Այստեղ դեռ ոչինչ չկա","libSearchAgain":"Փորձիր այլ բառ կամ զտիչ։","libStartOrMove":"Սկսիր զրույց կամ տեղափոխիր այն այս բաժին։","libClearSearch":"Մաքրել որոնումը","libNewChat":"＋ Նոր զրույց","libCreateFolder":"Ստեղծել նոր թղթապանակ","libCreateDesc":"Խմբավորիր զրույցները ըստ թեմայի կամ նախագծի։","libCreateAction":"Ստեղծել թղթապանակ","libRenameFolder":"Վերանվանել թղթապանակը","libRenameDesc":"Փոխիր թղթապանակի անունը։ Զրույցները կմնան ներսում։","libRenameChatDesc":"Տուր զրույցին հիշվող անուն։","libMoveTitle":"Տեղափոխել թղթապանակ","libMoveDesc":"Դասավորիր այս զրույցը հավաքածուում։","libMoveConfirm":"Տեղափոխել զրույցը","libDeleteFolder":"Ջնջել թղթապանակը","libConvoTitle":"Զրույց","libOverview":"Գլխավոր"});
  Object.assign(STRINGS.ru,{"libChatOne":"чат","libChatMany":"чатов","libMessageOne":"сообщение","libMessageMany":"сообщений","libAll":"Все разговоры","libPinned":"Закреплённые","libUnfiled":"Без папки","libPinnedChats":"Закреплённые чаты","libUnfiledChats":"Чаты без папки","libUnknownDate":"Дата неизвестна","libNoFolders":"Создайте папку, чтобы группировать чаты.","libPinnedTag":"★ ЗАКРЕПЛЕНО","libUntitled":"Чат без названия","libStartChat":"Начните разговор с Alenaz.","libPin":"☆ Закрепить","libUnpin":"★ Открепить","libPinAction":"Закрепить чат","libUnpinAction":"Открепить чат","libMove":"↳ Переместить","libMoveAction":"Переместить чат в папку","libRename":"✎ Переименовать","libRenameAction":"Переименовать чат","libDelete":"× Удалить","libDeleteAction":"Удалить чат","libNothingFound":"Чаты не найдены","libReady":"Ваша библиотека готова","libNothingYet":"Пока здесь пусто","libSearchAgain":"Попробуйте другой запрос или фильтр.","libStartOrMove":"Начните чат или переместите его в этот раздел.","libClearSearch":"Очистить поиск","libNewChat":"＋ Новый чат","libCreateFolder":"Создать новую папку","libCreateDesc":"Группируйте разговоры по темам и проектам.","libCreateAction":"Создать папку","libRenameFolder":"Переименовать папку","libRenameDesc":"Измените имя папки. Чаты останутся внутри.","libRenameChatDesc":"Дайте разговору запоминающееся имя.","libMoveTitle":"Переместить в папку","libMoveDesc":"Организуйте разговор в коллекции.","libMoveConfirm":"Переместить чат","libDeleteFolder":"Удалить папку","libConvoTitle":"Разговор","libOverview":"Обзор"});
  Object.assign(STRINGS.en,{"promptGroupAll":"All","promptGroupFavorites":"Favorites","promptGroupStudy":"Study","promptGroupCreative":"Creative","promptGroupCode":"Code","promptGroupEveryday":"Everyday","promptNoMatch":"No matching prompts. Try another category or search.","promptAddFavorite":"Add to favorites","promptRemoveFavorite":"Remove from favorites","promptUse":"Use prompt ↗","template_explain_title":"Explain it clearly","template_explain_desc":"Learn a hard topic step by step","template_explain_prompt":"Teach me [topic] in simple steps. Start with an easy example, ask me a check-your-understanding question, and explain any mistake kindly.","template_quiz_title":"Quiz me","template_quiz_desc":"Practice with instant feedback","template_quiz_prompt":"Quiz me on [topic] with 5 questions, one at a time. Wait for each answer, then explain why it is right or wrong before continuing.","template_homework_title":"Homework helper","template_homework_desc":"Understand the method, not just the answer","template_homework_prompt":"Help me solve this homework problem: [paste problem]. Give hints first, let me try, and explain the solution at my level.","template_language_title":"Language practice","template_language_desc":"Practice Armenian, English, or another language","template_language_prompt":"Help me practice [language] at [level]. Give a short lesson, a useful conversation, and gently correct my mistakes.","template_shorts_title":"Shorts script","template_shorts_desc":"Hook, storyline, and punchline","template_shorts_prompt":"Write a 30-second original YouTube Short about [topic]. Include a strong first-second hook, a fast sequence of scenes, on-screen text, and a memorable ending.","template_story_title":"Story builder","template_story_desc":"Create characters and plot twists","template_story_prompt":"Help me create an original story set in [setting]. Suggest 3 character ideas, an intriguing conflict, and 2 unexpected but believable twists.","template_image_title":"Art direction","template_image_desc":"Describe a consistent visual style","template_image_prompt":"Help me design an image of [subject]. Propose a polished visual concept with composition, lighting, color palette, and specific details. Ask me about any critical missing requirements.","template_name_title":"Name and branding","template_name_desc":"Fresh product or channel ideas","template_name_prompt":"Brainstorm 12 distinct names for [project] aimed at [audience]. Include one-sentence positioning, a tagline, and why the strongest 3 names work.","template_debug_title":"Fix my code","template_debug_desc":"Find causes and test a solution","template_debug_prompt":"Act as a careful coding partner. Review this code and error: [paste code and error]. Diagnose the root cause, propose the smallest safe fix, and give a test to verify it.","template_build_title":"Build a feature","template_build_desc":"Plan implementation in manageable steps","template_build_prompt":"Help me add [feature] to my [framework] project. First describe the user experience, then propose minimal code changes, accessibility considerations, and tests.","template_review_title":"Security check","template_review_desc":"Review safety without overclaiming","template_review_prompt":"Review this app design or code for security and privacy risks: [details]. Rank issues by severity, explain realistic impact, and recommend practical fixes.","template_compare_title":"Compare options","template_compare_desc":"Make a practical decision","template_compare_prompt":"Compare [option A] and [option B] for [goal]. Use a balanced table with price, tradeoffs, risks, and which choice fits different needs.","template_plan_title":"Make a plan","template_plan_desc":"Turn a big goal into small actions","template_plan_prompt":"Help me make an achievable plan for [goal] within [time]. Break it into realistic steps, identify obstacles, and give me a simple first action.","template_rewrite_title":"Polish my writing","template_rewrite_desc":"Clear, natural wording","template_rewrite_prompt":"Improve the clarity, grammar, and tone of this text without changing what I mean: [paste text]. Give me one natural version and a short list of key edits."});
  Object.assign(STRINGS.hy,{"promptGroupAll":"Բոլորը","promptGroupFavorites":"Ընտրյալներ","promptGroupStudy":"Ուսուցում","promptGroupCreative":"Ստեղծագործություն","promptGroupCode":"Ծրագրավորում","promptGroupEveryday":"Առօրյա","promptNoMatch":"Համապատասխան հուշումներ չկան։ Փորձիր այլ բաժին կամ որոնում։","promptAddFavorite":"Ավելացնել ընտրյալներին","promptRemoveFavorite":"Հանել ընտրյալներից","promptUse":"Օգտագործել հուշումը ↗","template_explain_title":"Բացատրել պարզ","template_quiz_title":"Ստուգիր իմ գիտելիքները","template_homework_title":"Օգնություն տնայինում","template_language_title":"Լեզվի վարժանք","template_shorts_title":"Shorts-ի սցենար","template_story_title":"Պատմության ստեղծում","template_image_title":"Նկարի գաղափար","template_name_title":"Անվանում և բրենդ","template_debug_title":"Ուղղել կոդը","template_build_title":"Ստեղծել հնարավորություն","template_review_title":"Անվտանգության ստուգում","template_compare_title":"Համեմատել տարբերակները","template_plan_title":"Կազմել պլան","template_rewrite_title":"Բարելավել տեքստը"});
  Object.assign(STRINGS.ru,{"promptGroupAll":"Все","promptGroupFavorites":"Избранное","promptGroupStudy":"Обучение","promptGroupCreative":"Творчество","promptGroupCode":"Программирование","promptGroupEveryday":"Повседневное","promptNoMatch":"Шаблонов не найдено. Попробуйте другую категорию или запрос.","promptAddFavorite":"Добавить в избранное","promptRemoveFavorite":"Удалить из избранного","promptUse":"Использовать шаблон ↗","template_explain_title":"Объяснить понятно","template_quiz_title":"Проверь мои знания","template_homework_title":"Помощь с домашним заданием","template_language_title":"Практика языка","template_shorts_title":"Сценарий Shorts","template_story_title":"Создать историю","template_image_title":"Идея изображения","template_name_title":"Название и бренд","template_debug_title":"Исправить код","template_build_title":"Создать функцию","template_review_title":"Проверка безопасности","template_compare_title":"Сравнить варианты","template_plan_title":"Составить план","template_rewrite_title":"Улучшить текст"});
  Object.assign(STRINGS.en,{"labTitle":"✦ Premium feature lab","labIntro":"Useful tools you can try now. Starter prompts are never sent automatically.","labEarly":"EARLY ACCESS","labImageTitle":"✦ Image Prompt Studio","labImageDesc":"Build a polished image prompt from a simple idea.","labImageIdea":"Your image idea","labStyle":"Style","labCinematic":"Cinematic","labIllustration":"Illustration","labMinimal":"Minimal graphic","labPhotographic":"Photographic","labImagePrepare":"Prepare image prompt","labVoiceTitle":"◉ Voice Experience","labVoiceDesc":"Adjust browser read-aloud speed. Available voices vary by device.","labPlaybackSpeed":"Playback speed","labVoiceSettings":"Open voice settings","labResearchTitle":"⌕ Research Brief","labResearchDesc":"Prepare a sourced web-search question; full Deep Research is planned.","labTopic":"Topic","labResearchPrepare":"Prepare research prompt","labCodeTitle":"⌘ Coding Starter","labCodeDesc":"Get a structured coding conversation; repository editing is not enabled.","labCodingGoal":"Coding goal","labCodePrepare":"Prepare coding prompt","labPresetTitle":"✳ Assistant Preset Library","labPresetDesc":"Save up to five assistant profiles locally. Use Name and Instructions above, then save.","labSavedProfiles":"Saved profiles","labChoosePreset":"Choose a preset","labSavePreset":"Save preset","labUseSelected":"Use selected","labDeletePreset":"Delete","labVideoTitle":"▣ Video Studio","labVideoDesc":"AI video generation isn't connected yet. No video has been created.","labComingLater":"COMING LATER","labDisclosure":"This is a demo, not a paid subscription. Chat, search and images retain their existing server limits. No checkout, cloud sync or premium AI capacity is enabled.","labPlusPreview":"Plus & Premium preview","labPremiumPreview":"Premium preview","labPlanned":"Premium · Planned"});
  Object.assign(STRINGS.hy,{"labTitle":"✦ Premium հնարավորությունների լաբորատորիա","labIntro":"Փորձիր գործիքները։ Պատրաստի հուշումները ինքնաբերաբար չեն ուղարկվում։","labEarly":"ՎԱՂ ՀԱՍԱՆԵԼԻՈՒԹՅՈՒՆ","labImageTitle":"✦ Նկարի հուշումների ստուդիա","labImageDesc":"Պարզ գաղափարից ստեղծիր մանրամասն նկարի նկարագրություն։","labImageIdea":"Քո նկարի գաղափարը","labStyle":"Ոճ","labCinematic":"Կինեմատոգրաֆիկ","labIllustration":"Նկարազարդում","labMinimal":"Մինիմալ գրաֆիկա","labPhotographic":"Լուսանկարչական","labImagePrepare":"Պատրաստել նկարի հուշումը","labVoiceTitle":"◉ Ձայնային հնարավորություններ","labVoiceDesc":"Կարգավորիր բարձրաձայն ընթերցման արագությունը։ Ձայները կախված են սարքից։","labPlaybackSpeed":"Նվագարկման արագություն","labVoiceSettings":"Բացել ձայնի կարգավորումները","labResearchTitle":"⌕ Հետազոտության ամփոփում","labResearchDesc":"Պատրաստիր աղբյուրներով որոնման հարց։ Խոր հետազոտությունը դեռ նախատեսվում է։","labTopic":"Թեմա","labResearchPrepare":"Պատրաստել հետազոտության հուշումը","labCodeTitle":"⌘ Ծրագրավորման սկիզբ","labCodeDesc":"Սկսիր կառուցվածքային ծրագրավորման զրույց։ Ռեպոզիտորիան չի փոփոխվում։","labCodingGoal":"Ծրագրավորման նպատակ","labCodePrepare":"Պատրաստել կոդի հուշումը","labPresetTitle":"✳ Օգնականների ձևանմուշներ","labPresetDesc":"Պահիր մինչև հինգ օգնականի տեղային ձևանմուշ։ Օգտագործիր վերը նշված անունն ու հրահանգները։","labSavedProfiles":"Պահված ձևանմուշներ","labChoosePreset":"Ընտրիր ձևանմուշ","labSavePreset":"Պահպանել ձևանմուշը","labUseSelected":"Օգտագործել ընտրվածը","labDeletePreset":"Ջնջել","labVideoTitle":"▣ Տեսանյութերի ստուդիա","labVideoDesc":"AI տեսանյութերի ստեղծումը դեռ միացված չէ։ Տեսանյութ չի ստեղծվել։","labComingLater":"ԿԼԻՆԻ ԱՎԵԼԻ ՈՒՇ","labDisclosure":"Սա ցուցադրական տարբերակ է, ոչ թե վճարովի բաժանորդագրություն։ Զրույցը, որոնումն ու նկարները պահպանում են նույն սահմանաչափերը։ Վճարումը, ամպային համաժամեցումը և վճարովի AI լրացուցիչ հզորությունները միացված չեն։","labPlusPreview":"Plus և Premium ցուցադրություն","labPremiumPreview":"Premium ցուցադրություն","labPlanned":"Premium · Նախատեսվում է"});
  Object.assign(STRINGS.ru,{"labTitle":"✦ Лаборатория Premium","labIntro":"Попробуйте полезные инструменты. Шаблоны не отправляются автоматически.","labEarly":"РАННИЙ ДОСТУП","labImageTitle":"✦ Студия промптов для изображений","labImageDesc":"Создайте продуманный промпт из простой идеи.","labImageIdea":"Ваша идея изображения","labStyle":"Стиль","labCinematic":"Кинематографичный","labIllustration":"Иллюстрация","labMinimal":"Минималистичная графика","labPhotographic":"Фотографический","labImagePrepare":"Подготовить промпт изображения","labVoiceTitle":"◉ Голосовые возможности","labVoiceDesc":"Настройте скорость чтения вслух. Голоса зависят от устройства.","labPlaybackSpeed":"Скорость воспроизведения","labVoiceSettings":"Открыть настройки голоса","labResearchTitle":"⌕ Исследовательская справка","labResearchDesc":"Подготовьте поисковый вопрос с источниками; глубокое исследование в планах.","labTopic":"Тема","labResearchPrepare":"Подготовить исследовательский промпт","labCodeTitle":"⌘ Начать программирование","labCodeDesc":"Начните структурированный разговор о коде; редактирование репозитория недоступно.","labCodingGoal":"Цель программирования","labCodePrepare":"Подготовить промпт для кода","labPresetTitle":"✳ Библиотека помощников","labPresetDesc":"Сохраните до пяти локальных профилей помощника, указав имя и инструкции выше.","labSavedProfiles":"Сохранённые профили","labChoosePreset":"Выберите профиль","labSavePreset":"Сохранить профиль","labUseSelected":"Применить выбранный","labDeletePreset":"Удалить","labVideoTitle":"▣ Видеостудия","labVideoDesc":"Генерация видео ИИ ещё не подключена. Видео не создано.","labComingLater":"ПОЗЖЕ","labDisclosure":"Это демонстрация, а не платная подписка. Лимиты чата, поиска и изображений не меняются. Оплата, облачная синхронизация и дополнительная платная мощность ИИ отключены.","labPlusPreview":"Демо Plus и Premium","labPremiumPreview":"Демо Premium","labPlanned":"Premium · Планируется"});
  Object.assign(STRINGS.en,{"planUnavailable":"Plus and Premium subscriptions are not live yet; no payments are being collected.","planPreviewingFree":"Previewing Free ✓","planFeedbackFree":"Preview changed to Free. No payment was made and server limits did not change.","planSaveError":"Could not save locally. Check browser storage settings.","planReportEmpty":"Open a conversation with messages before exporting a report.","planPopupBlocked":"Allow popups for Alenaz to open the printable report.","planReportOpened":"Report opened. Choose Print / Save as PDF in the new tab.","planWarning":"Payments are not live—no charges. Plans and checkout information are previews. Purchases require verified adult-owned merchant setup and payment testing. Server usage limits stay the same for everyone."});
  Object.assign(STRINGS.hy,{"planUnavailable":"Plus և Premium բաժանորդագրությունները դեռ ակտիվ չեն։ Վճարումներ չեն գանձվում։","planPreviewingFree":"Դիտվում է Free-ը ✓","planFeedbackFree":"Ընտրվել է Free ցուցադրությունը։ Գումար չի գանձվել, և սերվերի սահմանաչափերը չեն փոխվել։","planSaveError":"Չհաջողվեց պահել այս դիտարկիչում։ Ստուգիր պահեստի կարգավորումները։","planReportEmpty":"Հաշվետվությունն արտահանելու համար բացիր հաղորդագրություններով զրույց։","planPopupBlocked":"Թույլատրի՛ր բացվող պատուհանները՝ հաշվետվությունը բացելու համար։","planReportOpened":"Հաշվետվությունը բացվեց։ Ընտրիր Տպել / Պահել PDF ձևաչափով։","planWarning":"Վճարումները դեռ ակտիվ չեն, գումար չի գանձվում։ Բաժանորդագրությունների և վճարման էջերը ցուցադրական են։ Գնումները հնարավոր կլինեն միայն չափահասի հաստատված վաճառողային հաշվից և վճարումների փորձարկումից հետո։ Սերվերի սահմանաչափերը բոլորի համար նույնն են։"});
  Object.assign(STRINGS.ru,{"planUnavailable":"Подписки Plus и Premium пока не активны; платежи не принимаются.","planPreviewingFree":"Просмотр Free ✓","planFeedbackFree":"Выбран предварительный просмотр Free. Оплата не производилась, лимиты сервера не изменились.","planSaveError":"Не удалось сохранить локально. Проверьте настройки хранилища.","planReportEmpty":"Откройте чат с сообщениями перед экспортом отчёта.","planPopupBlocked":"Разрешите всплывающие окна, чтобы открыть печатный отчёт.","planReportOpened":"Отчёт открыт. Выберите Печать / Сохранить в PDF.","planWarning":"Оплата пока не работает, списаний нет. Страницы планов и оплаты являются предварительными. Покупки возможны только после настройки проверенного торгового аккаунта взрослого и тестирования платежей. Лимиты сервера одинаковы для всех."});
  Object.assign(STRINGS.en,{"armVariantLabel":"Armenian voice pronunciation","armVariantAuto":"Automatic — follow the speaker","armVariantEastern":"Eastern Armenian (Հայաստան)","armVariantWestern":"Western Armenian (Արեւմտահայերէն)","armVariantHelp":"For Armenian Listen, voice notes and live calls. Other languages follow the speaker. Exact accents depend on AI voice support.","noteAudioInterrupted":"Audio was interrupted. Tap Listen again to resume.","noteVoiceRetry":"Playback needs another tap on iPhone. Tap Listen again; your clip is cached.","liveAudioInterrupted":"Audio paused or interrupted. Tap Enable speaker to restore sound."});
  Object.assign(STRINGS.hy,{"armVariantLabel":"Հայերենի արտասանության տարբերակ","armVariantAuto":"Ինքնաբերաբար՝ հետևել խոսողին","armVariantEastern":"Արևելահայերեն (Հայաստան)","armVariantWestern":"Արևմտահայերեն (Արեւմտահայերէն)","armVariantHelp":"Գործում է հայերեն լսելու, ձայնային հաղորդագրությունների և զանգերի համար։ Այլ լեզուներով խոսքը հետևում է խոսողին։ Արտասանությունը կախված է AI ձայնից։","noteAudioInterrupted":"Ձայնի նվագարկումն ընդհատվել է։ Կրկին սեղմիր «Լսել»։","noteVoiceRetry":"iPhone-ում նվագարկելու համար կրկին սեղմիր «Լսել»․ ձայնը պահպանված է։","liveAudioInterrupted":"Ձայնն ընդհատվեց։ Սեղմիր «Միացնել բարձրախոսը»՝ շարունակելու համար։"});
  Object.assign(STRINGS.ru,{"armVariantLabel":"Вариант армянского произношения","armVariantAuto":"Автоматически — как говорит собеседник","armVariantEastern":"Восточноармянский (Հայաստան)","armVariantWestern":"Западноармянский (Արեւմտահայերէն)","armVariantHelp":"Для армянского озвучивания, голосовых сообщений и звонков. Другие языки следуют за собеседником. Акцент зависит от модели.","noteAudioInterrupted":"Воспроизведение прервано. Нажмите «Слушать» ещё раз.","noteVoiceRetry":"На iPhone нужно ещё раз нажать «Слушать». Запись сохранена в кэше.","liveAudioInterrupted":"Звук прервался. Нажмите «Включить динамик», чтобы восстановить звук."});
  Object.assign(STRINGS.en,{"chatHomeQuestion":"What's on your mind today?","chatDaySunday":"Happy Sunday","chatDayMonday":"Happy Monday","chatDayTuesday":"Happy Tuesday","chatDayWednesday":"Happy Wednesday","chatDayThursday":"Happy Thursday","chatDayFriday":"Happy Friday","chatDaySaturday":"Happy Saturday","chatDashboardOpen":"Open dashboard","chatDashboardClose":"Close dashboard","chatModesLabel":"CHAT MODES","chatToolsLabel":"TOOLS & WORKSPACE","chatModeAuto":"Auto","chatModeStudy":"Study","chatModeCreative":"Creative","chatModeCode":"Code","chatModeSwear":"Strong swearing","chatChooseMode":"Choose chat mode"});
  Object.assign(STRINGS.hy,{"chatHomeQuestion":"Ի՞նչ կա մտքիդ այսօր։","chatDaySunday":"Հաճելի կիրակի","chatDayMonday":"Հաջող երկուշաբթի","chatDayTuesday":"Հաճելի երեքշաբթի","chatDayWednesday":"Հաճելի չորեքշաբթի","chatDayThursday":"Հաճելի հինգշաբթի","chatDayFriday":"Հաճելի ուրբաթ","chatDaySaturday":"Հաճելի շաբաթ","chatDashboardOpen":"Բացել կառավարման վահանակը","chatDashboardClose":"Փակել կառավարման վահանակը","chatModesLabel":"ԶՐՈՒՅՑԻ ՌԵԺԻՄՆԵՐ","chatToolsLabel":"ԳՈՐԾԻՔՆԵՐ ԵՎ ԱՇԽԱՏԱՏԱՐԱԾՔ","chatModeAuto":"Ավտոմատ","chatModeStudy":"Ուսուցում","chatModeCreative":"Ստեղծագործական","chatModeCode":"Ծրագրավորում","chatModeSwear":"Ուժեղ հայհոյանքներ","chatChooseMode":"Ընտրել զրույցի ռեժիմը"});
  Object.assign(STRINGS.ru,{"chatHomeQuestion":"О чём ты думаешь сегодня?","chatDaySunday":"Хорошего воскресенья","chatDayMonday":"Хорошего понедельника","chatDayTuesday":"Хорошего вторника","chatDayWednesday":"Хорошей среды","chatDayThursday":"Хорошего четверга","chatDayFriday":"Хорошей пятницы","chatDaySaturday":"Хорошей субботы","chatDashboardOpen":"Открыть панель управления","chatDashboardClose":"Закрыть панель управления","chatModesLabel":"РЕЖИМЫ ЧАТА","chatToolsLabel":"ИНСТРУМЕНТЫ И РАБОЧЕЕ ПРОСТРАНСТВО","chatModeAuto":"Авто","chatModeStudy":"Обучение","chatModeCreative":"Творчество","chatModeCode":"Код","chatModeSwear":"Сильные ругательства","chatChooseMode":"Выбрать режим чата"});
  Object.assign(STRINGS.en,{"voicePrivacy":"AI-generated voice. The AI provider processes microphone audio during your call; it is not saved as a chat recording. Alenaz no longer ends calls after ten minutes. The provider may end a session after 60 minutes; reconnect to continue. Voice usage is billed to the API account and subject to anti-abuse protection. Language and accent recognition vary.","guiCallTimer":"Elapsed call time","liveChannelClosed":"The voice connection ended. The provider can close sessions after 60 minutes. Tap Retry call to start a new session.","liveContinuing":"Finishing my answer…","liveAnswerIncomplete":"That answer may have been cut short by the provider. Say 'continue' to hear the rest.","liveTimeLimit":"The provider ended this session. Tap Retry call to continue in a new session.","liveRateLimited":"Too many new call attempts in a short period. Try again later."});
  Object.assign(STRINGS.hy,{"voicePrivacy":"Ձայնը ստեղծվում է AI-ի միջոցով։ Զանգի ընթացքում խոսափողի ձայնը մշակում է AI ծառայությունը, և այն չի պահպանվում որպես զրույցի ձայնագրություն։ Alenaz-ն այլևս զանգը չի ավարտում 10 րոպեից։ Ծառայությունը կարող է ավարտել զանգը 60 րոպեից հետո․ շարունակելու համար կրկին զանգիր։ Ձայնային օգտագործումը վճարովի է API հաշվին, գործում են չարաշահման պաշտպանության սահմանափակումներ։ Լեզվի ճանաչումը կարող է տարբեր լինել։","guiCallTimer":"Զանգի անցած ժամանակը","liveChannelClosed":"Ձայնային կապն ավարտվեց։ Ծառայությունը կարող է զանգն ավարտել 60 րոպեից հետո։ Կրկին միանալու համար սեղմիր «Կրկին զանգել»։","liveContinuing":"Ավարտում եմ պատասխանը…","liveAnswerIncomplete":"Ծառայությունը կարող էր կիսատ թողնել պատասխանը։ Ասա «շարունակիր»՝ մնացածը լսելու համար։","liveTimeLimit":"Ծառայությունն ավարտեց զանգը։ Սեղմիր «Կրկին զանգել»՝ շարունակելու համար։","liveRateLimited":"Կարճ ժամանակում չափազանց շատ զանգեր են սկսվել։ Փորձիր ավելի ուշ։"});
  Object.assign(STRINGS.ru,{"voicePrivacy":"Голос создан ИИ. Во время звонка аудио обрабатывает ИИ-провайдер, оно не сохраняется как запись чата. Alenaz больше не завершает звонок через 10 минут. Провайдер может завершить сеанс через 60 минут — подключитесь снова. Использование голоса оплачивается по тарифу API и защищено от злоупотреблений. Точность распознавания зависит от языка.","guiCallTimer":"Прошло времени","liveChannelClosed":"Голосовое соединение завершилось. Провайдер может закрывать сеансы после 60 минут. Нажмите «Повторить звонок», чтобы продолжить.","liveContinuing":"Заканчиваю ответ…","liveAnswerIncomplete":"Провайдер мог оборвать ответ. Скажите «продолжай», чтобы услышать остальное.","liveTimeLimit":"Провайдер завершил сеанс. Нажмите «Повторить звонок», чтобы продолжить.","liveRateLimited":"Слишком много новых звонков за короткое время. Попробуйте позже."});
  Object.assign(STRINGS.en,{"voiceQualityLabel":"Live call intelligence","voiceQualityBalanced":"Balanced — faster, lower API cost","voiceQualitySmart":"Smart — stronger AI, higher API cost","voiceQualityHelp":"Smart uses the full Realtime model at substantially higher API cost than Balanced. Choose before starting a call. It may improve reasoning, but facts still need checking, and live web search is unavailable."});
  Object.assign(STRINGS.hy,{"voiceQualityLabel":"Ձայնային զանգի խելացիություն","voiceQualityBalanced":"Հավասարակշռված — արագ, ավելի էժան","voiceQualitySmart":"Խելացի — ավելի ուժեղ AI, ավելի բարձր արժեք","voiceQualityHelp":"«Խելացի» տարբերակն օգտագործում է ամբողջական Realtime մոդելը և զգալիորեն ավելի շատ API միջոցներ է ծախսում։ Ընտրիր մինչև զանգելը։ Պատասխանները կարող են ավելի լավը լինել, բայց փաստերը պետք է ստուգել․ ուղիղ վեբ որոնում չկա։"});
  Object.assign(STRINGS.ru,{"voiceQualityLabel":"Интеллект голосового звонка","voiceQualityBalanced":"Сбалансированный — быстрее и дешевле","voiceQualitySmart":"Умный — более мощный ИИ, дороже","voiceQualityHelp":"Умный режим использует полную модель Realtime и существенно дороже сбалансированного. Выберите его до звонка. Ответы могут стать лучше, но факты стоит проверять: поиск в интернете во время звонка недоступен."});
  Object.assign(STRINGS.en,{liveSmartUnavailable:"Smart Voice is not available on this API account right now. Open Preferences and choose Balanced for the next call."});
  Object.assign(STRINGS.hy,{liveSmartUnavailable:"«Խելացի ձայնը» այս API հաշվին այժմ հասանելի չէ։ Բացիր կարգավորումները և հաջորդ զանգի համար ընտրիր «Հավասարակշռված»։"});
  Object.assign(STRINGS.ru,{liveSmartUnavailable:"Умный голос сейчас недоступен для этого API-аккаунта. Откройте настройки и выберите «Сбалансированный» для следующего звонка."});
  // Complete offline translations for Armenian/Russian: no AI wait on those locales.
  Object.assign(STRINGS.hy,{"workspace":"Աշխատատարածք","quickActionsLabel":"Արագ գործողություններ","dashboardKicker":"ԱՆՁՆԱԿԱՆ AI ԱՇԽԱՏԱՏԱՐԱԾՔ","heroMeta":"ՔՈ ԳԱՂԱՓԱՐՆԵՐՆ ԱՆՍԱՀՄԱՆ ԵՆ","displayTop":"ՔՈ ՍՏԵՂԾԱԳՈՐԾԱԿԱՆ ՏԱՐԱԾՔԸ","chatsCount":"ԶՐՈՒՅՑՆԵՐ ԱՅՍ ԴԻՏԱՐԿԻՉՈՒՄ","messagesCount":"ՈՒՂԱՐԿՎԱԾ ՀԱՂՈՐԴԱԳՐՈՒԹՅՈՒՆՆԵՐ","toolkitLabel":"ԳՈՐԾԻՔԱԿԱԶՄ","toolkitHint":"ՍԿՍԵԼՈՒ ՉՈՐՍ ԵՂԱՆԱԿ","recentLabel":"ՇԱՐՈՒՆԱԿԻՐ ԱՅՆՏԵՂԻՑ, ՈՐՏԵՂ ԿԱՆԳ ԵՍ ԱՌԵԼ","recentHeading":"Վերջին աշխատանքները","recentAll":"Բոլոր զրույցները","inspirationLabel":"ԳԱՂԱՓԱՐ Է ՊԵՏՔ՞","inspirationStudyTitle":"Սովորիր ամեն ինչ ավելի արագ","inspirationStudyDesc":"Ուսուցման ռեժիմ · Ուղղորդված ուսուցում","inspirationCreativeTitle":"Գտիր հաջորդ մեծ գաղափարդ","inspirationCreativeDesc":"Ստեղծագործական ռեժիմ · Գաղափարների մշակում","inspirationCodeTitle":"Ստեղծիր նոր նախագիծ","inspirationCodeDesc":"Ծրագրավորման ռեժիմ · Սկսիր կառուցել","footerLeft":"ՍՏԵՂԾՎԱԾ ՀԵՏԱՔՐՔՐԱՍԵՐ ՄԱՐԴԿԱՆՑ ՀԱՄԱՐ","footerRight":"ՍՏԵՂԾԻՐ ԱՎԵԼԻՆ։ ԵՐԵՎԱԿԱՅԻՐ ՄԵԾԸ։","recentEmptyTitle":"Քո հաջորդ հիանալի գաղափարը սկսվում է այստեղ։","recentEmptyDesc":"Ստեղծած զրույցներդ կհայտնվեն այս բաժնում։","greetingMorning":"ԲԱՐԻ ԼՈՒՅՍ · ԵԿ ՍՏԵՂԾԵՆՔ","greetingAfternoon":"ԲԱՐԻ ՕՐ · ԱՅՍՕՐՎԱ ՕՐՆ ԱՐԺԵՔԱՎՈՐ ԴԱՐՁՐՈՒ","greetingEvening":"ԲԱՐԻ ԵՐԵԿՈ · ԳԱՂԱՓԱՐՆԵՐԸ ՉԵՆ ՔՆՈՒՄ","conversationTitle":"Զրույց","languagesLoading":"Թարգմանում ենք վահանակը…","languagesError":"Վահանակի որոշ բաժիններ չթարգմանվեցին։ Alenaz-ը դեռ կարող է պատասխանել ընտրված լեզվով։","languagesReady":"Վահանակը թարգմանված է","languagesRetry":"Կրկին փորձել","personalSpace":"Իմ աշխատատարածքը","personalSpaceDesc":"Անձնական տարածք","recentChatsCount":"զրույց","searchLabel":"Որոնում","template_explain_desc":"Հասկացիր բարդ թեման քայլ առ քայլ","template_explain_prompt":"Բացատրիր ինձ [թեման] պարզ քայլերով։ Սկսիր հեշտ օրինակով, տուր հասկանալու ստուգման հարց և սխալներս բացատրիր բարյացակամորեն։","template_quiz_desc":"Վարժվիր անմիջական արձագանքով","template_quiz_prompt":"Քննիր ինձ [թեմայից] 5 հարցով՝ հերթով։ Սպասիր յուրաքանչյուր պատասխանիս, ապա բացատրիր՝ ինչու է այն ճիշտ կամ սխալ։","template_homework_desc":"Հասկացիր մեթոդը, ոչ միայն պատասխանը","template_homework_prompt":"Օգնիր լուծել այս տնային աշխատանքը՝ [առաջադրանք]։ Սկզբում հուշումներ տուր, թող փորձեմ, հետո բացատրիր լուծումը իմ մակարդակով։","template_language_desc":"Վարժվիր հայերենով, անգլերենով կամ այլ լեզվով","template_language_prompt":"Օգնիր սովորել [լեզուն] [մակարդակով]։ Տուր կարճ դաս, օգտակար զրույց և մեղմորեն ուղղիր սխալներս։","template_shorts_desc":"Սկիզբ, պատմություն և հիշվող ավարտ","template_shorts_prompt":"Գրիր 30 վայրկյանանոց ինքնատիպ YouTube Short [թեմայով]։ Ներառիր առաջին վայրկյանի ուժեղ սկիզբ, արագ տեսարաններ, էկրանի տեքստ և հիշվող ավարտ։","template_story_desc":"Ստեղծիր հերոսներ և անսպասելի շրջադարձեր","template_story_prompt":"Օգնիր ստեղծել ինքնատիպ պատմություն [միջավայրում]։ Առաջարկիր 3 հերոսի գաղափար, հետաքրքիր հակամարտություն և 2 անսպասելի, բայց համոզիչ շրջադարձ։","template_image_desc":"Նկարագրիր միասնական տեսողական ոճ","template_image_prompt":"Օգնիր նախագծել [առարկայի] նկար։ Առաջարկիր կազմվածք, լուսավորություն, գունապնակ և մանրամասներ։ Հարցրու կարևոր բացակայող պայմանների մասին։","template_name_desc":"Թարմ գաղափարներ նախագծի կամ ալիքի համար","template_name_prompt":"Առաջարկիր 12 տարբեր անուն [նախագծի] համար՝ նախատեսված [լսարանի] համար։ Տուր կարճ նկարագրություն, կարգախոս և բացատրիր՝ ինչու են 3 լավագույնները հաջող։","template_debug_desc":"Գտիր պատճառը և ստուգիր լուծումը","template_debug_prompt":"Օգնիր ուղղել կոդը։ Ահա կոդը և սխալը՝ [կոդ և սխալ]։ Գտիր հիմնական պատճառը, առաջարկիր ամենափոքր անվտանգ ուղղումը և ստուգման փորձարկում։","template_build_desc":"Իրականացրու նախագիծը հասկանալի քայլերով","template_build_prompt":"Օգնիր ավելացնել [հնարավորություն] իմ [ծրագրավորման միջավայր] նախագծում։ Նախ նկարագրիր օգտագործողի փորձառությունը, հետո առաջարկիր նվազագույն կոդային փոփոխություններ, հասանելիություն և թեստեր։","template_review_desc":"Ստուգիր անվտանգությունը՝ առանց չափազանցնելու","template_review_prompt":"Ստուգիր այս հավելվածը կամ կոդը՝ գաղտնիության և անվտանգության ռիսկերի տեսանկյունից՝ [մանրամասներ]։ Դասակարգիր ըստ լրջության, բացատրիր ազդեցությունը և առաջարկիր գործնական ուղղումներ։","template_compare_desc":"Կայացրու գործնական որոշում","template_compare_prompt":"Համեմատիր [տարբերակ Ա] և [տարբերակ Բ]՝ [նպատակի] համար։ Տուր հավասարակշռված աղյուսակ՝ գներով, առավելություններով, ռիսկերով և առաջարկիր՝ որ տարբերակն ում է հարմար։","template_plan_desc":"Մեծ նպատակը բաժանիր փոքր քայլերի","template_plan_prompt":"Օգնիր կազմել իրագործելի ծրագիր [նպատակի] համար [ժամկետում]։ Բաժանիր քայլերի, նշիր խոչընդոտները և առաջարկիր առաջին գործողությունը։","template_rewrite_desc":"Պարզ և բնական ձևակերպում","template_rewrite_prompt":"Բարելավիր այս տեքստի հստակությունը, քերականությունը և տոնը՝ առանց փոխելու իմաստը՝ [տեքստ]։ Տուր մեկ բնական տարբերակ և կարևոր փոփոխությունների կարճ ցանկ։"});
  Object.assign(STRINGS.ru,{"workspace":"Рабочее пространство","quickActionsLabel":"Быстрые действия","dashboardKicker":"ЛИЧНОЕ ПРОСТРАНСТВО ИИ","heroMeta":"ИДЕИ БЕЗ ГРАНИЦ","displayTop":"ТВОЁ ТВОРЧЕСКОЕ ПРОСТРАНСТВО","chatsCount":"ЧАТОВ В ЭТОМ БРАУЗЕРЕ","messagesCount":"ОТПРАВЛЕНО СООБЩЕНИЙ","toolkitLabel":"ИНСТРУМЕНТЫ","toolkitHint":"ЧЕТЫРЕ СПОСОБА НАЧАТЬ","recentLabel":"ПРОДОЛЖАЙ С ТОГО МЕСТА, ГДЕ ОСТАНОВИЛСЯ","recentHeading":"Недавние работы","recentAll":"Все чаты","inspirationLabel":"НУЖНА ИДЕЯ?","inspirationStudyTitle":"Учись быстрее","inspirationStudyDesc":"Режим обучения · Пошаговое изучение","inspirationCreativeTitle":"Найди следующую большую идею","inspirationCreativeDesc":"Творческий режим · Генерация идей","inspirationCodeTitle":"Создай новый проект","inspirationCodeDesc":"Режим кода · Начни создавать","footerLeft":"ДЛЯ ЛЮБОЗНАТЕЛЬНЫХ","footerRight":"СОЗДАВАЙ БОЛЬШЕ. МЕЧТАЙ СМЕЛЕЕ.","recentEmptyTitle":"Твоя следующая идея начинается здесь.","recentEmptyDesc":"Созданные чаты появятся в этом разделе.","greetingMorning":"ДОБРОЕ УТРО · ДАВАЙ СОЗДАВАТЬ","greetingAfternoon":"ДОБРЫЙ ДЕНЬ · СДЕЛАЙ ЭТОТ ДЕНЬ ЯРКИМ","greetingEvening":"ДОБРЫЙ ВЕЧЕР · ИДЕИ НЕ СПЯТ","conversationTitle":"Разговор","languagesLoading":"Переводим панель…","languagesError":"Не все разделы удалось перевести. Alenaz по-прежнему может отвечать на выбранном языке.","languagesReady":"Панель переведена","languagesRetry":"Повторить","personalSpace":"Моё пространство","personalSpaceDesc":"Личное пространство","recentChatsCount":"чатов","searchLabel":"Поиск","template_explain_desc":"Изучай сложную тему шаг за шагом","template_explain_prompt":"Объясни мне [тему] простыми шагами. Начни с лёгкого примера, задай проверочный вопрос и доброжелательно объясни мои ошибки.","template_quiz_desc":"Практика с мгновенной обратной связью","template_quiz_prompt":"Проведи викторину по [теме] из пяти вопросов, по одному за раз. Дождись каждого ответа и объясни, почему он верный или неверный.","template_homework_desc":"Пойми метод, а не только ответ","template_homework_prompt":"Помоги решить домашнюю задачу: [задание]. Сначала дай подсказки, позволь попробовать, а затем объясни решение на моём уровне.","template_language_desc":"Практикуй армянский, английский или другой язык","template_language_prompt":"Помоги мне практиковать [язык] на уровне [уровень]. Дай короткий урок, полезный диалог и мягко исправляй ошибки.","template_shorts_desc":"Завязка, сюжет и яркий финал","template_shorts_prompt":"Напиши оригинальный YouTube Short на 30 секунд о [теме]. Добавь цепляющее начало, быстрые сцены, текст на экране и запоминающийся финал.","template_story_desc":"Придумывай персонажей и повороты сюжета","template_story_prompt":"Помоги создать оригинальную историю в [месте действия]. Предложи 3 идеи персонажей, интересный конфликт и 2 неожиданных, но правдоподобных поворота.","template_image_desc":"Создай цельный визуальный стиль","template_image_prompt":"Помоги составить описание изображения [объекта]. Предложи композицию, свет, цветовую палитру и детали. Уточни важные недостающие требования.","template_name_desc":"Новые названия для проекта или канала","template_name_prompt":"Придумай 12 разных названий для [проекта] с аудиторией [аудитория]. Добавь краткое позиционирование, слоган и объясни три лучших варианта.","template_debug_desc":"Найди причину и проверь исправление","template_debug_prompt":"Будь внимательным помощником по коду. Вот код и ошибка: [код и ошибка]. Найди причину, предложи минимальное безопасное исправление и тест для проверки.","template_build_desc":"Планируй реализацию по шагам","template_build_prompt":"Помоги добавить [функцию] в проект на [фреймворке]. Сначала опиши опыт пользователя, затем минимальные изменения кода, доступность и тесты.","template_review_desc":"Проверяй безопасность без преувеличения","template_review_prompt":"Проверь этот дизайн или код на риски безопасности и конфиденциальности: [детали]. Расставь приоритеты, объясни последствия и предложи практические меры.","template_compare_desc":"Принимай взвешенные решения","template_compare_prompt":"Сравни [вариант А] и [вариант Б] для [цели]. Сделай таблицу с ценами, компромиссами и рисками и объясни, кому что подходит.","template_plan_desc":"Преврати большую цель в маленькие шаги","template_plan_prompt":"Помоги составить выполнимый план для [цели] за [срок]. Разбей на шаги, отметь трудности и предложи первое действие.","template_rewrite_desc":"Ясные и естественные формулировки","template_rewrite_prompt":"Улучши ясность, грамматику и тон текста, не меняя смысла: [текст]. Дай одну естественную версию и краткий список изменений."});
  // Keep reviewed translations separate from AI translations across multiple UI sections.
  const REVIEWED = {hy:{...STRINGS.hy},ru:{...STRINGS.ru}};
  // Instant core dashboard labels for common languages, before the full async translation.
  const QUICK_KEYS = ["home","newChat","webSearch","images","savedChats","languages","preferences","toolkit","ask","research","art","build","swearMode","modeSwear","overview","quickActionsLabel","searchButton","start","explore","promptPlaceholder"];
  const QUICK_PACKS = {"es":["Inicio","Nueva conversación","Buscar en la web","Crear imágenes","Chats guardados","Idiomas","Preferencias","¿Qué te gustaría hacer?","Pregunta lo que quieras","Explorar","Crear arte","Crear un proyecto","Modo con palabrotas","⚡ Modo con palabrotas","Resumen","Acciones rápidas","Buscar","Empezar a crear","Explorar ideas","Pregúntale a Alenaz…"],"fr":["Accueil","Nouvelle conversation","Recherche web","Créer des images","Conversations enregistrées","Langues","Préférences","Que voulez-vous faire ?","Poser une question","Explorer","Créer une image","Créer un projet","Mode gros mots","⚡ Mode gros mots","Aperçu","Actions rapides","Rechercher","Commencer à créer","Explorer des idées","Demandez à Alenaz…"],"de":["Startseite","Neuer Chat","Websuche","Bilder erstellen","Gespeicherte Chats","Sprachen","Einstellungen","Was möchtest du tun?","Alles fragen","Entdecken","Kunst erstellen","Etwas bauen","Fluchmodus","⚡ Fluchmodus","Übersicht","Schnellaktionen","Suchen","Jetzt loslegen","Ideen entdecken","Frag Alenaz etwas…"],"it":["Home","Nuova conversazione","Ricerca web","Genera immagini","Chat salvate","Lingue","Preferenze","Che cosa vuoi fare?","Chiedi qualsiasi cosa","Esplora","Crea immagini","Crea un progetto","Modalità parolacce","⚡ Modalità parolacce","Panoramica","Azioni rapide","Cerca","Inizia a creare","Esplora idee","Chiedi ad Alenaz…"],"pt":["Início","Nova conversa","Pesquisa na web","Gerar imagens","Conversas salvas","Idiomas","Preferências","O que você quer fazer?","Pergunte qualquer coisa","Explorar","Criar arte","Criar um projeto","Modo palavrões","⚡ Modo palavrões","Visão geral","Ações rápidas","Buscar","Começar a criar","Explorar ideias","Pergunte ao Alenaz…"],"nl":["Start","Nieuw gesprek","Zoeken op internet","Afbeeldingen maken","Opgeslagen chats","Talen","Voorkeuren","Wat wil je doen?","Vraag maar raak","Ontdekken","Kunst maken","Iets bouwen","Vloekmodus","⚡ Vloekmodus","Overzicht","Snelle acties","Zoeken","Begin met maken","Ideeën ontdekken","Vraag Alenaz iets…"],"pl":["Strona główna","Nowa rozmowa","Wyszukiwanie w sieci","Tworzenie obrazów","Zapisane czaty","Języki","Ustawienia","Co chcesz zrobić?","Zapytaj o wszystko","Odkrywaj","Twórz obrazy","Zbuduj coś","Tryb przekleństw","⚡ Tryb przekleństw","Przegląd","Szybkie działania","Szukaj","Zacznij tworzyć","Poznaj pomysły","Zapytaj Alenaz o cokolwiek…"],"uk":["Головна","Новий чат","Пошук в інтернеті","Створення зображень","Збережені чати","Мови","Налаштування","Що хочете зробити?","Запитайте будь-що","Досліджуйте","Створюйте зображення","Створіть проєкт","Режим лайки","⚡ Режим лайки","Огляд","Швидкі дії","Пошук","Почати творити","Переглянути ідеї","Запитайте Alenaz…"],"ka":["მთავარი","ახალი საუბარი","ვებძიება","სურათების შექმნა","შენახული ჩატები","ენები","პარამეტრები","რისი გაკეთება გსურს?","იკითხე რაც გინდა","გამოიკვლიე","შექმენი სურათი","შექმენი პროექტი","გინების რეჟიმი","⚡ გინების რეჟიმი","მიმოხილვა","სწრაფი მოქმედებები","ძიება","შექმნის დაწყება","იდეების ნახვა","ჰკითხე Alenaz-ს…"],"ar":["الرئيسية","محادثة جديدة","البحث على الويب","إنشاء صور","المحادثات المحفوظة","اللغات","التفضيلات","ماذا تريد أن تفعل؟","اسأل عن أي شيء","استكشف","أنشئ صورًا","أنشئ مشروعًا","وضع الألفاظ النابية","⚡ وضع الألفاظ النابية","نظرة عامة","إجراءات سريعة","بحث","ابدأ الإبداع","استكشف الأفكار","اسأل Alenaz أي شيء…"],"zh":["主页","新对话","网页搜索","生成图片","已保存的聊天","语言","偏好设置","你想做什么？","随便问","探索","创作图片","创建项目","脏话模式","⚡ 脏话模式","概览","快捷操作","搜索","开始创作","探索灵感","向 Alenaz 提问…"],"ja":["ホーム","新しい会話","ウェブ検索","画像を生成","保存したチャット","言語","設定","何をしたいですか？","何でも質問","調べる","画像を作る","何かを作る","暴言モード","⚡ 暴言モード","概要","クイック操作","検索","作成を始める","アイデアを探す","Alenaz に質問…"],"ko":["홈","새 대화","웹 검색","이미지 생성","저장된 채팅","언어","설정","무엇을 하고 싶나요?","무엇이든 질문","탐색하기","이미지 만들기","프로젝트 만들기","욕설 모드","⚡ 욕설 모드","개요","빠른 작업","검색","만들기 시작","아이디어 탐색","Alenaz에게 질문…"],"hi":["होम","नई बातचीत","वेब पर खोजें","चित्र बनाएँ","सहेजी गई चैट","भाषाएँ","सेटिंग्स","आप क्या करना चाहेंगे?","कुछ भी पूछें","खोजें","चित्र बनाएँ","प्रोजेक्ट बनाएँ","गाली मोड","⚡ गाली मोड","अवलोकन","त्वरित कार्य","खोजें","बनाना शुरू करें","विचार खोजें","Alenaz से कुछ भी पूछें…"],"el":["Αρχική","Νέα συνομιλία","Αναζήτηση στον ιστό","Δημιουργία εικόνων","Αποθηκευμένες συνομιλίες","Γλώσσες","Προτιμήσεις","Τι θέλετε να κάνετε;","Ρωτήστε οτιδήποτε","Εξερευνήστε","Δημιουργήστε εικόνες","Φτιάξτε ένα έργο","Λειτουργία βρισιών","⚡ Λειτουργία βρισιών","Επισκόπηση","Γρήγορες ενέργειες","Αναζήτηση","Ξεκινήστε να δημιουργείτε","Εξερευνήστε ιδέες","Ρωτήστε το Alenaz…"]};
  for (const [language, labels] of Object.entries(QUICK_PACKS)) {
    STRINGS[language] = Object.assign({},STRINGS.en,
      Object.fromEntries(QUICK_KEYS.map((key,index)=>[key,labels[index]])));
  }
  const ui = (key) => (STRINGS[activeUi()] || STRINGS.en)[key] || STRINGS.en[key] || key;
  const activeUi = () => STRINGS[settings.language] ? settings.language : "en";
  function validCustom(name) {
    return typeof name === "string" && name.length >= 2 && name.length <= 60 &&
      /^[\p{L}\p{M}][\p{L}\p{M}\p{Zs}'’\-]{1,59}$/u.test(name);
  }
  function normalize(value) {
    if (typeof value !== "string") return "en";
    if (VALID.has(value)) return value;
    if (value.startsWith("custom:") && validCustom(value.slice(7))) return value;
    return "en";
  }
  settings.language = normalize(settings.language || "en");
  const isPriority = code => !NON_PRIORITY.has(code);
  const displayEn = code => {
    const known = NATIVE_LABELS.find(v=>v.code===code);
    return known ? known.name : (COMPLETE_LANGUAGE_NAMES[code] || FALLBACK_NAMES[code] || code);
  };
  const displayNative = code => {
    const known = NATIVE_LABELS.find(v=>v.code===code);
    if (known) return known.native;
    try {
      const value = new Intl.DisplayNames([code],{type:"language"}).of(code);
      return value && value.toLowerCase() !== code ? value : displayEn(code);
    } catch (_) { return displayEn(code); }
  };
  const labelFor = code => {
    if (code.startsWith("custom:")) return code.slice(7);
    const known = NATIVE_LABELS.find(v=>v.code===code);
    if(known) return known.native;
    return displayNative(code);
  };
  const SORTED_LANGUAGES = CODES.map(code=>({code,name:displayEn(code),native:displayNative(code)}))
    .sort((a,b)=>a.name.localeCompare(b.name,"en"));
  const PRIORITY = SORTED_LANGUAGES.filter(item=>isPriority(item.code));
  const OTHER = SORTED_LANGUAGES.filter(item=>!isPriority(item.code));
  let modal = $("languageModal"), lastFocused = null, search = $("languageSearch"), returnToSettings = false;
  function setText(selector,key) {
    const el = document.querySelector(selector);
    if(el) el.textContent = ui(key);
  }
  function replaceButtonText(id,key) {
    const el = $(id);
    if(!el) return;
    for (const node of el.childNodes) {
      if (node.nodeType === 3 && node.textContent.trim()) {node.textContent = " " + ui(key) + " ";return;}
    }
  }
  const nodeLabels = [
    ["#newChatButton span:nth-child(2)","newChat"],["#profileName","profileName"],
    ["#settingsTitle","preferences"],["#profileNameInputTitle","profileQuestion"],
    ["#readAloudLabel","aloud"],["#readAloudDesc","aloudDesc"],
    ["#compactLabel","compact"],["#compactDesc","compactDesc"],
    ["#privacyTitle","privacy"],["#privacyDescription","privacyDesc"],
    ["#saveSettings","save"],["#clearHistoryButton","clear"],
    ["#languageSettingTitle","languages"],["#languageSettingDescription","languageRow"],
    ["#languageTitle","languages"],["#languageSubtitle","languageSub"],["#languageVipTitle","vip"],["#languageAllTitle","allLanguages"],
    ["#languageCustomTitle","custom"],["#languageCustomButton","useCustom"],["#languageNote","languageNote"],
    ["#languageCurrentTitle","current"],["#languageCountLabel","allCount"],
    ["#sidebarSearchLabel","webSearch"],["#sidebarImageLabel","images"],["#sidebarSwearLabel","swearMode"],
    ["#commandNavLabel","command"],["#promptLibraryNavLabel","promptLibrary"],
    ["#savedChatsNavLabel","savedChats"],["#accountCenterLabel","account"],
    ["#homeNavLabel","home"],["#sidebarHistoryTitle","recentChats"],
    ["#heroIntro","intro"],["#toolsHeading","toolkit"],
    ["#inspirationHeading","inspiration"],["#alDisclaimer","disclaimer"],
    [".tool-talk .tool-bottom strong","ask"],[".tool-research .tool-bottom strong","research"],
    [".tool-art .tool-bottom strong","art"],[".tool-build .tool-bottom strong","build"],
    [".tool-talk .tool-bottom small","askDesc"],[".tool-research .tool-bottom small","researchDesc"],
    [".tool-art .tool-bottom small","artDesc"],[".tool-build .tool-bottom small","buildDesc"],
    ["#heroStartLabel","start"],["#heroExploreLabel","explore"],["#searchToggle span","searchButton"],
    ["#languageModalClose","close"]
  ];
  function updateLanguageUI() {
    const code = normalize(settings.language);
    const uiLang = activeUi();
    document.documentElement.lang = code.startsWith("custom:") ? "en" : code;
    // Keep navigation layout stable; direction only changes inside editable text.
    if($("promptInput")) $("promptInput").dir = ["ar","fa","he","ur","ps","sd","ug","yi","dv"].includes(code) ? "rtl" : "auto";
    for(const [selector,key] of nodeLabels) {
      if(key === "profileName") continue;
      setText(selector,key);
    }
    // Headings with a separately styled punctuation mark retain their layout.
    document.querySelectorAll?.("[data-alenaz-i18n-leading]").forEach(node=>{
      const key=node.getAttribute("data-alenaz-i18n-leading");
      if(!key || !Object.prototype.hasOwnProperty.call(STRINGS.en,key))return;
      const textNode=Array.from(node.childNodes).find(child=>child.nodeType===3);
      if(textNode)textNode.textContent=ui(key).replace(/[.!։。]+$/u,"");
    });
    // Text, accessibility names, hints and placeholders all follow the chosen language.
    [["data-alenaz-i18n-title","title"],["data-alenaz-i18n-aria","aria-label"],
     ["data-alenaz-i18n-placeholder","placeholder"]].forEach(([attr,target])=>{
      document.querySelectorAll?.("["+attr+"]").forEach(node=>{
        const key=node.getAttribute(attr);
        if(key && Object.prototype.hasOwnProperty.call(STRINGS.en,key))
          node.setAttribute(target,ui(key));
      });
    });
    // Additional dashboard labels are mapped declaratively, including on mobile.
    document.querySelectorAll?.("[data-alenaz-i18n]").forEach(node => {
      const key = node.getAttribute("data-alenaz-i18n");
      if (key && Object.prototype.hasOwnProperty.call(STRINGS.en,key)) node.textContent = ui(key);
    });
    const p = document.querySelector(".hero-editorial h1");
    if(p) {
      const textNodes = Array.from(p.childNodes).filter(n=>n.nodeType===3);
      if(textNodes[0]) textNodes[0].textContent = ui("headline1");
      if(textNodes[1]) textNodes[1].textContent = ui("headline2");
      const accent = p.querySelector(".headline-highlight");
      if(accent && accent.firstChild) accent.firstChild.textContent = ui("headline3");
    }
    const placeholders=[["historySearch","findChat"],["promptInput","promptPlaceholder"],
      ["languageSearch","search"],["customLanguageInput","customPlaceholder"]];
    placeholders.forEach(([id,key])=>{const el=$(id);if(el) el.placeholder=ui(key);});
    [["sidebarSearch","webSearch"],["sidebarImage","images"],["openCommandFromSidebar","command"],
      ["promptLibraryNav","promptLibrary"],["savedChatsNav","savedChats"],["accountCenterNav","account"],
      ["homeNav","home"]].forEach(([id,key])=>{
        if(!$(id)?.querySelector("[id$='Label']"))replaceButtonText(id,key);
      });
    const mode = $("modeSelect");
    if(mode) [["auto","modeAuto"],["study","modeStudy"],["creative","modeCreative"],["code","modeCode"],["swear","modeSwear"]]
      .forEach(([value,key])=>{const opt=mode.querySelector('option[value="'+value+'"]');if(opt)opt.textContent=ui(key);});
    const head = $("languageButtonLabel");
    if(head) head.textContent = code.startsWith("custom:") ? "🌐" : code.toUpperCase();
    const current = $("languageCurrent");
    if(current) current.textContent = labelFor(code);
    const title = $("languageButton");
    if(title) title.setAttribute("aria-label",ui("languages")+" — "+labelFor(code));
    const close = $("languageModalClose");
    if(close) close.setAttribute("aria-label",ui("close"));
    const customBtn=$("languageCustomButton");
    if(customBtn) customBtn.title=ui("chooseLanguage");
    if(search) search.setAttribute("aria-label",ui("search"));
    const currentChoice=$("languageCurrentChoice");
    if(currentChoice) currentChoice.textContent=labelFor(code);
    const active = $("languageSettingButton");
    if(active) active.setAttribute("aria-label",ui("languages")+" — "+labelFor(code));
    if(!$("viewTitle")?.dataset?.original) $("viewTitle")?.setAttribute("data-original","overview");
    const label = $("languagesInlineLabel");
    if(label) label.textContent = ui("languages");
    const intro = $("langScreenDescription");
    if(intro) intro.textContent = ui("languageSub");
  }
  const CACHE_PREFIX = "alenaz_dashboard_locale_v12_";
  const I18N_EXCEPTIONS = new Set(["en","hy","ru"]);
  const sectionControllers = new Map();
  function translationStatus(kind) {
    const box = $("languageTranslationStatus");
    const message = $("languageTranslationMessage");
    const retry = $("retryLanguageTranslation");
    if (!box || !message) return;
    box.classList.toggle("hidden", !kind);
    if (!kind) return;
    message.textContent = kind === "loading" ? ui("languagesLoading") : ui("languagesError");
    if (retry) retry.textContent = ui("languagesRetry");
    if (retry) retry.classList.toggle("hidden",kind !== "error");
  }
  function cacheKey(language, section, part) {
    return CACHE_PREFIX + encodeURIComponent(language + ":" + section + ":" + part);
  }
  function readTranslationCache(language, section, part) {
    try {
      const raw=localStorage.getItem(cacheKey(language,section,part));
      const parsed=raw ? JSON.parse(raw) : null;
      return parsed && parsed.version===12 &&
        Number.isInteger(parsed.part_count) && parsed.part_count>=1 &&
        parsed.translations && typeof parsed.translations==="object" &&
        !Array.isArray(parsed.translations) ? parsed : null;
    }catch(_){return null;}
  }
  function saveTranslationCache(language, section, part, count, translations, backend) {
    try{
      localStorage.setItem(cacheKey(language,section,part),
        JSON.stringify({version:12,part_count:count,backend,translations}));
    }catch(_){/* Storage is optional. The current UI still gets translated. */}
  }
  function applyRemoteTranslations(language,values) {
    const source=STRINGS.en;
    if(!values || typeof values!=="object" || Array.isArray(values))return false;
    const translated={};
    Object.entries(values).forEach(([key,value])=>{
      if(Object.prototype.hasOwnProperty.call(source,key) &&
          typeof value==="string" && value.trim().length>0 && value.length<=900) {
        translated[key]=value;
      }
    });
    if(!Object.keys(translated).length)return false;
    // Curated Armenian/Russian copy overrides imperfect machine translations.
    const reviewed=REVIEWED[language] || {};
    STRINGS[language]=Object.assign({},source,STRINGS[language]||{},translated,reviewed);
    if(settings.language===language){
      updateLanguageUI();
      window.dispatchEvent(new CustomEvent("alenaz:ui-translated",{detail:{language}}));
    }
    return true;
  }
  // Chunked translations are individually cacheable. A failed batch no longer
  // discards all other translated labels or holds the entire dashboard hostage.
  async function ensureDashboardTranslation(language,force=false,section="core"){
    if(!["core","prompts","lab"].includes(section))return;
    if(I18N_EXCEPTIONS.has(language)){
      if(section==="core" && settings.language===language)translationStatus(null);
      return;
    }
    const requestKey=language+":"+section;
    sectionControllers.get(requestKey)?.abort();
    const controller=new AbortController();
    sectionControllers.set(requestKey,controller);
    let hasIssues=false;
    let backendHint=window.AlenazTranslationBackend||"openai";
    if(section==="core" && settings.language===language)translationStatus("loading");

    // One fast, shared pack download replaces dozens of model calls on
    // subsequent visits. Packs contain only public UI text, never chat content.
    try {
      const response=await fetch("/api/ui_locale_pack?language="+encodeURIComponent(language),{
        method:"GET",signal:controller.signal
      });
      if(controller.signal.aborted)return;
      if(response.ok){
        const pack=await response.json();
        if(controller.signal.aborted)return;
        if(pack.language===language && pack.translations &&
           typeof pack.translations==="object" &&
           !Array.isArray(pack.translations)){
          applyRemoteTranslations(language,pack.translations);
          if(pack.complete_sections?.[section]===true){
            if(section==="core" && settings.language===language)translationStatus(null);
            sectionControllers.delete(requestKey);
            return;
          }
        }
      }
    }catch(error){
      if(controller.signal.aborted)return;
      // An unavailable shared pack is not an error; use existing translation.
    }

    async function loadPart(part) {
      // Previously successful chunks stay cached even when the user presses
      // Retry; incomplete chunks are never cached, so only those reload.
      const cached=readTranslationCache(language,section,part);
      if(cached && (!window.AlenazTranslationBackend ||
                     cached.backend===window.AlenazTranslationBackend) &&
         applyRemoteTranslations(language,cached.translations)){
        backendHint=cached.backend||backendHint;
        return cached.part_count;
      }
      if(controller.signal.aborted)return null;
      try{
        const response=await fetch("/api/ui_translations",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({language,section,part}),
          signal:controller.signal
        });
        if(!response.ok)throw new Error("Translation chunk unavailable");
        const data=await response.json();
        if(data.language!==language || data.section!==section || data.part!==part ||
           !Number.isInteger(data.part_count) || data.part_count<1 ||
           !applyRemoteTranslations(language,data.translations))
          throw new Error("Invalid translation chunk");
        backendHint=data.translation_backend||backendHint;
        if(data.complete===true)
          saveTranslationCache(language,section,part,data.part_count,data.translations,backendHint);
        else hasIssues=true; // Keep partial copy visible, offer a retry.
        return data.part_count;
      }catch(error){
        if(error?.name!=="AbortError" && !controller.signal.aborted)hasIssues=true;
        return null;
      }
    }

    try{
      const partCount=await loadPart(0);
      if(controller.signal.aborted)return;
      if(!Number.isInteger(partCount) || partCount<1 || partCount>24){
        hasIssues=true;
      }else{
        // One local translation at a time avoids overloading an 8 GB Mac.
        // Keep the faster batching for the already-configured cloud provider.
        const batchSize=backendHint==="ollama"?1:3;
        for(let first=1;first<partCount;first+=batchSize){
          if(controller.signal.aborted)return;
          const indexes=Array.from({length:Math.min(batchSize,partCount-first)},(_,i)=>first+i);
          await Promise.all(indexes.map(index=>loadPart(index)));
        }
      }
    }finally{
      if(sectionControllers.get(requestKey)===controller){
        sectionControllers.delete(requestKey);
        if(section==="core" && settings.language===language && !controller.signal.aborted)
          translationStatus(hasIssues?"error":null);
      }
    }
  }
  $("retryLanguageTranslation")?.addEventListener("click",()=>ensureDashboardTranslation(settings.language,true));

  const matches = (value,query)=> !query || value.toLocaleLowerCase().includes(query);
  function createOption(item, priority) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "language-option" + (priority ? " priority-language" : "") +
      (settings.language === item.code ? " selected" : "");
    button.setAttribute("aria-pressed", String(settings.language === item.code));
    const lead = document.createElement("span");
    lead.className = "language-native";
    lead.textContent = item.native;
    const subtitle = document.createElement("span");
    subtitle.className = "language-english";
    subtitle.textContent = item.name + " · " + item.code.toUpperCase();
    const check = document.createElement("span");
    check.className = "language-check";
    check.textContent = settings.language === item.code ? "✓" : (priority ? "✦" : "");
    button.append(lead, subtitle, check);
    button.addEventListener("click", () => chooseLanguage(item.code));
    return button;
  }
  function renderOptions() {
    const q = (search?.value || "").trim().toLocaleLowerCase();
    const priorityList = $("languageVipList"), otherList = $("languageAllList");
    const visible = item => matches(item.name,q) || matches(item.native,q) || matches(item.code,q);
    if (priorityList) {
      priorityList.replaceChildren();
      PRIORITY.filter(visible).forEach(item => priorityList.appendChild(createOption(item, true)));
      $("languageVipSection")?.classList.toggle("hidden", priorityList.children.length === 0);
    }
    if (otherList) {
      otherList.replaceChildren();
      OTHER.filter(visible).forEach(item => otherList.appendChild(createOption(item, false)));
      $("languageOtherSection")?.classList.toggle("hidden", otherList.children.length === 0);
    }
    const count = (priorityList?.children.length || 0) + (otherList?.children.length || 0);
    $("languageEmpty")?.classList.toggle("hidden", count !== 0);
    if ($("languageFoundCount")) $("languageFoundCount").textContent =
      count + " / " + CODES.length + " " + ui("count");
  }
  function closeModal() {
    modal?.classList.add("hidden");
    document.body.classList.remove("language-dialog-open");
    if(returnToSettings) $("settingsModal")?.classList.remove("hidden");
    returnToSettings = false;
    if(lastFocused && lastFocused.isConnected) lastFocused.focus();
  }
  function openModal() {
    if(!modal)return;
    lastFocused=document.activeElement;
    returnToSettings = !!$("settingsModal") && !$("settingsModal").classList.contains("hidden");
    $("settingsModal")?.classList.add("hidden");
    modal.classList.remove("hidden");
    document.body.classList.add("language-dialog-open");
    updateLanguageUI();
    renderOptions();
    search?.focus();
  }
  function chooseLanguage(value) {
    const code=normalize(value);
    if(value !== code) return;
    settings.language=code;
    // A quick language switch must cancel old requests, not spend API credits
    // translating a language the user has already left.
    for(const [requestKey,controller] of sectionControllers){
      if(!requestKey.startsWith(code+":")){
        controller.abort();
        sectionControllers.delete(requestKey);
      }
    }
    saveJSON(SETTINGS_KEY,settings);
    updateLanguageUI();
    window.dispatchEvent(new CustomEvent("alenaz:language-changed",{detail:{language:code}}));
    ensureDashboardTranslation(code);
    closeModal();
  }
  $("languageButton")?.addEventListener("click",openModal);
  $("languageSettingButton")?.addEventListener("click",openModal);
  $("languageModalClose")?.addEventListener("click",closeModal);
  modal?.addEventListener("click",e=>{if(e.target===modal)closeModal();});
  modal?.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeModal();}
    if(e.key==="Tab"){
      const nodes=Array.from(modal.querySelectorAll('button:not([disabled]),input:not([disabled])')).filter(n=>n.getClientRects().length);
      if(!nodes.length)return;
      if(e.shiftKey && document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus();}
      else if(!e.shiftKey && document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}
    }
  });
  search?.addEventListener("input",renderOptions);
  $("languageCustomButton")?.addEventListener("click",()=>{
    const input=$("customLanguageInput");
    const value=(input?.value||"").trim();
    if(!validCustom(value)){
      const message=$("languageCustomError");
      if(message){message.textContent=ui("invalidCustom");message.classList.remove("hidden");}
      input?.focus();return;
    }
    $("languageCustomError")?.classList.add("hidden");
    chooseLanguage("custom:"+value);
  });
  $("customLanguageInput")?.addEventListener("keydown",e=>{
    if(e.key==="Enter"){e.preventDefault();$("languageCustomButton")?.click();}
  });
  window.addEventListener("alenaz:language-changed",()=>{
    updateLanguageUI();
    renderOptions();
  });
  updateLanguageUI();
  renderOptions();
  ensureDashboardTranslation(settings.language);
  window.AlenazLanguages = {catalogSize:CODES.length,get:()=>settings.language,choose:chooseLanguage,
    open:openModal,display:labelFor,translate:ui,
    ensureSection:section=>ensureDashboardTranslation(settings.language,false,section),
    speechLocale:()=>{
      if(settings.language==="hy")return "hy-AM";
      if(settings.language==="ru")return "ru-RU";
      if(settings.language==="en")return "en-US";
      return VALID.has(settings.language) ? settings.language : (navigator.language || "en-US");
    }};
})();