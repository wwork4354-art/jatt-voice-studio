export type LanguageId = "urdu" | "punjabi" | "hindi" | "english";

export type EmotionId = "natural" | "happy" | "sad" | "serious" | "dramatic";

export type PrebuiltVoice =
  | "Charon"
  | "Puck"
  | "Fenrir"
  | "Orus"
  | "Umbriel"
  | "Enceladus"
  | "Zephyr"
  | "Kore"
  | "Aoede"
  | "Leda"
  | "Sulafat"
  | "Gacrux";

export interface LanguageOption {
  id: LanguageId;
  name: string;
  nativeName: string;
  dir: "rtl" | "ltr";
  placeholder: string;
}

export interface VoicePersona {
  id: string;
  name: string;
  role: string;
  gender: "male" | "female";
  voiceName: PrebuiltVoice;
  description: string;
  styleDirective: string;
  bestFor: string;
  previewLine: Record<LanguageId, string>;
}

export interface EmotionOption {
  id: EmotionId;
  label: string;
  hint: string;
}

export interface SampleScript {
  id: string;
  language: LanguageId;
  title: string;
  recommendedPersonaId: string;
  recommendedEmotion: EmotionId;
  text: string;
}

export const LANGUAGES: LanguageOption[] = [
  {
    id: "urdu",
    name: "Urdu",
    nativeName: "اردو",
    dir: "rtl",
    placeholder: "یہاں اپنا اردو اسکرپٹ لکھیں یا نمونہ منتخب کریں...",
  },
  {
    id: "punjabi",
    name: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    dir: "ltr",
    placeholder: "ਇੱਥੇ ਆਪਣੀ ਪੰਜਾਬੀ ਸਕ੍ਰਿਪਟ ਲਿਖੋ ਜਾਂ ਨਮੂਨਾ ਚੁਣੋ...",
  },
  {
    id: "hindi",
    name: "Hindi",
    nativeName: "हिन्दी",
    dir: "ltr",
    placeholder: "यहाँ अपनी हिंदी स्क्रिप्ट लिखें या सैंपल चुनें...",
  },
  {
    id: "english",
    name: "English",
    nativeName: "English",
    dir: "ltr",
    placeholder: "Type or paste your voiceover script here, or load a sample below...",
  },
];

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: "zain-narrator",
    name: "Zain Qureshi",
    role: "Deep Narrator",
    gender: "male",
    voiceName: "Charon",
    description: "Rich baritone resonance built for documentaries and cinema.",
    styleDirective:
      "Deep, resonant, authoritative baritone narrator with warm studio microphone proximity and cinematic gravitas.",
    bestFor: "Documentaries & Trailers",
    previewLine: {
      urdu: "آداب، میں زین قریشی ہوں۔ آپ کی کہانی کو ایک گہری اور پُراثر آواز دینے کے لیے حاضر ہوں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਜ਼ੈਨ ਕੁਰੈਸ਼ੀ ਹਾਂ। ਤੁਹਾਡੀ ਕਹਾਣੀ ਨੂੰ ਦਮਦਾਰ ਆਵਾਜ਼ ਦੇਣ ਲਈ ਤਿਆਰ ਹਾਂ।",
      hindi: "नमस्कार, मैं ज़ैन कुरैशी हूँ। आपकी कहानी को गहरी और प्रभावशाली आवाज़ देने के लिए तैयार हूँ।",
      english: "Hello, I am Zain Qureshi. Let me bring cinematic depth and resonance to your next story.",
    },
  },
  {
    id: "aisha-storyteller",
    name: "Aisha Siddiqui",
    role: "Soft Storyteller",
    gender: "female",
    voiceName: "Zephyr",
    description: "Gentle, intimate warmth ideal for audiobooks and poetry.",
    styleDirective:
      "Soft, soothing, intimate female storyteller with velvety warmth, expressive pauses, and tender clarity.",
    bestFor: "Audiobooks & Poetry",
    previewLine: {
      urdu: "السلام علیکم، میں عائشہ صدیقی ہوں۔ آئیں الفاظ کو نرم اور دلکش احساس کے ساتھ سنائیں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਆਇਸ਼ਾ ਸਿੱਦੀਕੀ ਹਾਂ। ਆਓ ਆਪਣੀ ਕਹਾਣੀ ਨੂੰ ਨਿੱਘੀ ਆਵਾਜ਼ ਵਿੱਚ ਸੁਣਾਈਏ।",
      hindi: "नमस्ते, मैं आयशा सिद्दीकी हूँ। आइए आपके शब्दों को कोमल और सजीव भावना के साथ सुनाएं।",
      english: "Hi, I am Aisha Siddiqui. I specialize in gentle, intimate narration for audiobooks and poetry.",
    },
  },
  {
    id: "arjun-youtuber",
    name: "Arjun Gill",
    role: "Energetic YouTuber",
    gender: "male",
    voiceName: "Puck",
    description: "Charismatic, punchy delivery made for creator videos and tech.",
    styleDirective:
      "Upbeat, charismatic, energetic male creator voice with lively vocal inflection and engaging hooks.",
    bestFor: "YouTube & Reels",
    previewLine: {
      urdu: "السلام علیکم دوستو! میں ہوں ارجن گل، اور آج ہم آپ کی ویڈیو میں جان ڈالنے والے ہیں!",
      punjabi: "ਹਾਂਜੀ ਦੋਸਤੋ, ਕਿਵੇਂ ਹੋ ਸਾਰੇ! ਮੈਂ ਹਾਂ ਅਰਜੁਨ ਗਿੱਲ, ਤੇ ਅੱਜ ਦੀ ਵੀਡੀਓ ਬਹੁਤ ਖ਼ਾਸ ਹੋਣ ਵਾਲੀ ਹੈ!",
      hindi: "नमस्कार दोस्तों! मैं हूँ अर्जुन गिल, और आज हम आपके वीडियो को शानदार बनाने वाले हैं!",
      english: "What is up everyone! I am Arjun Gill, bringing high energy and crisp hooks to your creator videos.",
    },
  },
  {
    id: "meher-anchor",
    name: "Meher Kapur",
    role: "News Anchor",
    gender: "female",
    voiceName: "Kore",
    description: "Poised, crisp articulation for headlines and briefings.",
    styleDirective:
      "Confident, poised, crystal-clear female broadcast news anchor with precise diction and authoritative cadence.",
    bestFor: "News & Corporate",
    previewLine: {
      urdu: "آداب ناظرین، میں مہر کپور ہوں۔ تازہ ترین خبروں اور اہم تجزیوں کے ساتھ آپ کی خدمت میں حاضر ہوں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਦਰਸ਼ਕੋ, ਮੈਂ ਮਹਿਰ ਕਪੂਰ ਹਾਂ। ਅੱਜ ਦੀਆਂ ਮੁੱਖ ਖ਼ਬਰਾਂ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ।",
      hindi: "नमस्कार दर्शकों, मैं मेहर कपूर हूँ। आज की प्रमुख ख़बरों और विशेष रिपोर्ट में आपका स्वागत है।",
      english: "Good evening, I am Meher Kapur. Here is a crisp, authoritative delivery for your broadcast.",
    },
  },
  {
    id: "kabir-anchor",
    name: "Kabir Mehra",
    role: "Prime-Time Anchor",
    gender: "male",
    voiceName: "Fenrir",
    description: "Steady, commanding broadcast tone with sharp clarity.",
    styleDirective:
      "Crisp, composed, authoritative male prime-time news anchor with steady rhythm and clear emphasis.",
    bestFor: "Broadcast & Reports",
    previewLine: {
      urdu: "خوش آمدید، میں کبیر مہرا ہوں۔ پیش ہے آج کی سب سے اہم اور مستند خبر کا خلاصہ۔",
      punjabi: "ਜੀ ਆਇਆਂ ਨੂੰ, ਮੈਂ ਕਬੀਰ ਮਹਿਰਾ ਹਾਂ। ਅੱਜ ਦੀ ਖ਼ਾਸ ਰਿਪੋਰਟ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ।",
      hindi: "नमस्कार, मैं कबीर मेहरा हूँ। प्रस्तुत है आज के विशेष बुलेटिन की सबसे अहम रिपोर्ट।",
      english: "I am Kabir Mehra. Count on a steady, commanding broadcast tone for your daily briefings.",
    },
  },
  {
    id: "simran-youtuber",
    name: "Simran Kaur",
    role: "Lifestyle Creator",
    gender: "female",
    voiceName: "Aoede",
    description: "Bright, breezy energy for vlogs, lifestyle, and brand promos.",
    styleDirective:
      "Bright, breezy, enthusiastic female creator voice with dynamic pacing and friendly conversational charm.",
    bestFor: "Vlogs & Social Ads",
    previewLine: {
      urdu: "ہیلو دوستو، میں سمرن کور ہوں! چلیے آج ایک نئے اور دلچسپ انداز میں بات شروع کرتے ہیں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ, ਮੈਂ ਸਿਮਰਨ ਕੌਰ ਹਾਂ! ਆਓ ਅੱਜ ਮਿਲ ਕੇ ਇੱਕ ਨਵੀਂ ਤੇ ਮਜ਼ੇਦਾਰ ਗੱਲਬਾਤ ਸ਼ੁਰੂ ਕਰੀਏ।",
      hindi: "हैलो दोस्तों, मैं सिमरन कौर हूँ! चलिए आज कुछ नया, ताज़ा और बेहद दिलचस्प शुरू करते हैं।",
      english: "Hey there, I am Simran Kaur! Bright, breezy, and ready to make your lifestyle scripts shine.",
    },
  },
  {
    id: "tariq-poet",
    name: "Tariq Mahmood",
    role: "Poet & Literary Host",
    gender: "male",
    voiceName: "Orus",
    description: "Measured, grounded cadence crafted for Urdu prose and memoirs.",
    styleDirective:
      "Firm, soulful, measured male literary narrator with thoughtful breath control, refined Urdu diction, and warm emotion.",
    bestFor: "Memoirs & Urdu Prose",
    previewLine: {
      urdu: "آداب، میں طارق محمود ہوں۔ لفظ جب دل سے نکلتے ہیں تو سیدھے روح میں اتر جاتے ہیں۔",
      punjabi: "ਆਦਾਬ, ਮੈਂ ਤਾਰਿਕ ਮਹਿਮੂਦ ਹਾਂ। ਸੱਚੇ ਬੋਲ ਹਮੇਸ਼ਾ ਦਿਲ ਦੀਆਂ ਡੂੰਘਾਈਆਂ ਤੱਕ ਜਾਂਦੇ ਹਨ।",
      hindi: "आदाब, मैं तारिक महमूद हूँ। जब शब्द दिल से निकलते हैं, तो सुनने वाले के मन में बस जाते हैं।",
      english: "Greetings, I am Tariq Mahmood. I bring measured literary poise and warmth to every sentence.",
    },
  },
  {
    id: "nadia-doc",
    name: "Nadia Farooq",
    role: "Documentary Voice",
    gender: "female",
    voiceName: "Sulafat",
    description: "Warm, cultured narration for explainers, history, and learning.",
    styleDirective:
      "Warm, cultured, balanced female documentary narrator with steady pacing and reassuring clarity.",
    bestFor: "E-Learning & Explainers",
    previewLine: {
      urdu: "السلام علیکم، میں نادیہ فاروق ہوں۔ تاریخ اور علم کی ان کہی داستانیں سننے کے لیے تیار ہو جائیں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਨਾਦੀਆ ਫ਼ਾਰੂਕ ਹਾਂ। ਇਤਿਹਾਸ ਅਤੇ ਵਿਰਸੇ ਦੀ ਇਸ ਯਾਤਰਾ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ।",
      hindi: "नमस्कार, मैं नादिया फारूक हूँ। आइए इतिहास और ज्ञान की रोचक कहानियों को करीब से समझें।",
      english: "Hello, I am Nadia Farooq. Let us guide your audience clearly through every chapter and lesson.",
    },
  },
  {
    id: "harpreet-storyteller",
    name: "Harpreet Sandhu",
    role: "Warm Storyteller",
    gender: "male",
    voiceName: "Umbriel",
    description: "Easy-going, heartfelt voice ideal for Punjabi folklore and radio.",
    styleDirective:
      "Easy-going, warm, approachable male narrator with rich folksy charm, natural pauses, and heartfelt authenticity.",
    bestFor: "Folklore & Radio Shows",
    previewLine: {
      urdu: "السلام علیکم جی، میں ہرپریت سندھو ہوں۔ آئیے مل بیٹھ کر ایک خوبصورت قصہ سنتے ہیں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ, ਮੈਂ ਹਰਪ੍ਰੀਤ ਸੰਧੂ ਹਾਂ। ਆਓ ਪੰਜਾਬ ਦੀ ਮਿੱਟੀ ਦੀ ਇੱਕ ਸੋਹਣੀ ਕਹਾਣੀ ਸੁਣਦੇ ਹਾਂ।",
      hindi: "नमस्ते जी, मैं हरप्रीत संधू हूँ। आइए आराम से बैठकर एक प्यारी सी लोककथा सुनते हैं।",
      english: "Hello friend, I am Harpreet Sandhu. Sit back for a warm, easy-going voiceover experience.",
    },
  },
  {
    id: "zoya-creator",
    name: "Zoya Khan",
    role: "Youthful Narrator",
    gender: "female",
    voiceName: "Leda",
    description: "Fresh, expressive tone built for reels, promos, and Gen-Z stories.",
    styleDirective:
      "Youthful, expressive, lively female voiceover artist with modern conversational rhythm and sparkling clarity.",
    bestFor: "Reels & Brand Promos",
    previewLine: {
      urdu: "ہائے، میں زویا خان ہوں! آپ کے برانڈ اور کہانی کو تازہ اور دلکش آواز دینے کے لیے تیار ہوں۔",
      punjabi: "ਹੈਲੋ ਜੀ, ਮੈਂ ਜ਼ੋਇਆ ਖ਼ਾਨ ਹਾਂ! ਤੁਹਾਡੇ ਬ੍ਰਾਂਡ ਅਤੇ ਕਹਾਣੀ ਲਈ ਇੱਕ ਤਾਜ਼ਾ ਤੇ ਦਿਲਚਸਪ ਆਵਾਜ਼।",
      hindi: "हाय, मैं ज़ोया खान हूँ! आपकी रील्स और कहानियों को एक ताज़ा, आधुनिक आवाज़ देने के लिए तैयार।",
      english: "Hi, I am Zoya Khan! Fresh, expressive, and tailored for modern reels and brand stories.",
    },
  },
  {
    id: "bilal-podcast",
    name: "Bilal Raza",
    role: "Podcast Host",
    gender: "male",
    voiceName: "Enceladus",
    description: "Soft, close-mic breathy tone for late-night podcasts and mindfulness.",
    styleDirective:
      "Soft, breathy, close-mic conversational male podcast host with calm intimacy and relaxed studio flow.",
    bestFor: "Podcasts & Mindfulness",
    previewLine: {
      urdu: "السلام علیکم، میں بلال رضا ہوں۔ آج کی پرسکون گفتگو اور پوڈکاسٹ میں خوش آمدید۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਬਿਲਾਲ ਰਜ਼ਾ ਹਾਂ। ਅੱਜ ਦੀ ਇਸ ਸ਼ਾਂਤ ਤੇ ਦਿਲਚਸਪ ਗੱਲਬਾਤ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ।",
      hindi: "नमस्कार, मैं बिलाल रज़ा हूँ। आज के इस शांत और गहरे पॉडकास्ट संवाद में आपका स्वागत है।",
      english: "Hey, I am Bilal Raza. Pull up a chair for calm, close-mic podcast storytelling.",
    },
  },
  {
    id: "rukhsana-heritage",
    name: "Rukhsana Begum",
    role: "Classic Narrator",
    gender: "female",
    voiceName: "Gacrux",
    description: "Mature, dignified voice with timeless South Asian dramatic poise.",
    styleDirective:
      "Mature, dignified, commanding female narrator with rich emotional depth, classical poise, and resonant authority.",
    bestFor: "Heritage & Drama",
    previewLine: {
      urdu: "آداب، میں رخسانہ بیگم ہوں۔ وقت کے اوراق میں چھپی عظیم داستانیں آپ کے سامنے پیش ہیں۔",
      punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਰੁਖ਼ਸਾਨਾ ਬੇਗਮ ਹਾਂ। ਸਮੇਂ ਦੇ ਪੰਨਿਆਂ ਵਿੱਚ ਸਾਂਭੀਆਂ ਪੁਰਾਣੀਆਂ ਦਾਸਤਾਨਾਂ ਸੁਣੋ।",
      hindi: "आदाब, मैं रुखसाना बेगम हूँ। समय के पन्नों में छिपी अनमोल गाथाएँ सुनने के लिए तैयार हो जाइए।",
      english: "Greetings, I am Rukhsana Begum. I bring seasoned grace and dramatic poise to classic narratives.",
    },
  },
];

export const EMOTIONS: EmotionOption[] = [
  { id: "natural", label: "Natural", hint: "Balanced conversational tone" },
  { id: "happy", label: "Happy", hint: "Warm and uplifting energy" },
  { id: "sad", label: "Sad", hint: "Reflective and tender tone" },
  { id: "serious", label: "Serious", hint: "Focused and authoritative" },
  { id: "dramatic", label: "Dramatic", hint: "Cinematic weight and tension" },
];

export const SAMPLE_SCRIPTS: SampleScript[] = [
  {
    id: "urdu-lahore",
    language: "urdu",
    title: "Urdu · Evening Story",
    recommendedPersonaId: "zain-narrator",
    recommendedEmotion: "dramatic",
    text: "لاہور کی شام جب دھیرے دھیرے رات کے آغوش میں اترتی ہے، تو پرانی گلیوں میں کہانیوں کے چراغ جل اٹھتے ہیں۔ ہر دروازہ، ہر محراب، صدیوں پرانی صداؤں کا امین ہے۔ آؤ، آج ہم وقت کے اس سفر پر چلتے ہیں جہاں لفظ خود سانس لیتے ہیں۔",
  },
  {
    id: "punjabi-vlog",
    language: "punjabi",
    title: "Punjabi · Creator Intro",
    recommendedPersonaId: "arjun-youtuber",
    recommendedEmotion: "happy",
    text: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਦੋਸਤੋ! ਕਿਵੇਂ ਹੋ ਸਾਰੇ? ਅੱਜ ਦੀ ਵੀਡੀਓ ਵਿੱਚ ਅਸੀਂ ਪੰਜਾਬ ਦੇ ਪਿੰਡਾਂ ਦੀ ਮਿੱਟੀ ਦੀ ਖੁਸ਼ਬੂ, ਸੱਭਿਆਚਾਰ ਅਤੇ ਉਹਨਾਂ ਅਣਸੁਣੀਆਂ ਕਹਾਣੀਆਂ ਬਾਰੇ ਗੱਲ ਕਰਾਂਗੇ ਜੋ ਸਾਡੇ ਦਿਲਾਂ ਦੇ ਬੇਹੱਦ ਕਰੀਬ ਹਨ।",
  },
  {
    id: "hindi-news",
    language: "hindi",
    title: "Hindi · Documentary",
    recommendedPersonaId: "meher-anchor",
    recommendedEmotion: "serious",
    text: "नमस्कार, आज के विशेष बुलेटिन में हम बात करेंगे आधुनिक तकनीक और भारतीय भाषाओं के बदलते स्वरूप की। आर्टिफिशियल इंटेलिजेंस की मदद से अब हर रचनाकार अपनी मातृभाषा में स्टूडियो जैसी स्पष्ट आवाज़ तैयार कर सकता है।",
  },
  {
    id: "english-trailer",
    language: "english",
    title: "English · Studio Narration",
    recommendedPersonaId: "aisha-storyteller",
    recommendedEmotion: "natural",
    text: "Every great story begins with a voice that makes you pause and listen. Whether you are crafting a documentary, narrating an audiobook, or launching a podcast across borders, the right tone turns simple words into an unforgettable moment.",
  },
];

export const MAX_SCRIPT_CHARS = 3000;
