/**
 * Speech normalization, intelligent OS voice quality scoring, Studio AI voice catalog
 * (Kokoro-82M), and expressive character voice personas for Dolyniuktopia.
 */

export const STUDIO_AI_VOICES = [
  { id: 'af_heart', name: 'Warm Storyteller', emoji: '💖', accent: 'US', gender: 'f' },
  { id: 'af_bella', name: 'Sunny Bella', emoji: '☀️', accent: 'US', gender: 'f' },
  { id: 'af_sky', name: 'Playful Sky', emoji: '🌈', accent: 'US', gender: 'f' },
  { id: 'am_michael', name: 'Friendly Michael', emoji: '🦸', accent: 'US', gender: 'm' },
  { id: 'am_puck', name: 'Playful Puck', emoji: '🎭', accent: 'US', gender: 'm' },
  { id: 'bf_emma', name: 'British Emma', emoji: '🇬🇧', accent: 'UK', gender: 'f' },
  { id: 'bm_george', name: 'Gentleman George', emoji: '🎩', accent: 'UK', gender: 'm' }
];

/** Expressive voice personas for narrators, feedback, player avatars, and all 18 Hub NPCs. */
export const VOICE_PERSONAS = {
  narrator: { aiVoice: null, systemRole: 'narrator', rateMul: 1.0, pitchOffset: 0.0, dsp: null },
  praise: { aiVoice: null, systemRole: 'bright', rateMul: 1.03, pitchOffset: 0.05, dsp: null },
  hint: { aiVoice: null, systemRole: 'narrator', rateMul: 0.96, pitchOffset: -0.02, dsp: null },
  explorer: { aiVoice: 'am_puck', systemRole: 'playful', rateMul: 1.04, pitchOffset: 0.06, dsp: null },
  minnie: { aiVoice: 'af_sky', systemRole: 'bright', rateMul: 1.05, pitchOffset: 0.14, dsp: null },
  mayor: { aiVoice: 'bm_george', systemRole: 'hero', rateMul: 0.96, pitchOffset: -0.08, dsp: null },
  officer: { aiVoice: 'am_michael', systemRole: 'hero', rateMul: 1.0, pitchOffset: -0.06, dsp: null },
  spooky: { aiVoice: 'am_puck', systemRole: 'playful', rateMul: 0.95, pitchOffset: 0.09, dsp: null },
  ghost: { aiVoice: 'af_sky', systemRole: 'bright', rateMul: 0.92, pitchOffset: 0.14, dsp: 'ghost' },
  monk: { aiVoice: 'am_puck', systemRole: 'playful', rateMul: 1.02, pitchOffset: 0.05, dsp: null },
  cheerful: { aiVoice: 'af_bella', systemRole: 'bright', rateMul: 1.03, pitchOffset: 0.06, dsp: null },
  frosty: { aiVoice: 'am_michael', systemRole: 'hero', rateMul: 0.94, pitchOffset: -0.05, dsp: null },
  guide: { aiVoice: 'af_heart', systemRole: 'narrator', rateMul: 0.97, pitchOffset: 0.0, dsp: null },
  british: { aiVoice: 'bf_emma', systemRole: 'british', rateMul: 1.0, pitchOffset: 0.03, dsp: null },
  georgeGuide: { aiVoice: 'bm_george', systemRole: 'british', rateMul: 0.97, pitchOffset: -0.04, dsp: null },
  robot: { aiVoice: 'am_puck', systemRole: 'hero', rateMul: 1.04, pitchOffset: -0.04, dsp: 'robot' },
  villager: { aiVoice: 'am_michael', systemRole: 'hero', rateMul: 0.93, pitchOffset: -0.1, dsp: null },
  sheep: { aiVoice: 'af_sky', systemRole: 'bright', rateMul: 1.02, pitchOffset: 0.16, dsp: null },
  hero: { aiVoice: 'am_michael', systemRole: 'hero', rateMul: 1.03, pitchOffset: -0.02, dsp: null },
  mickey: { aiVoice: 'am_puck', systemRole: 'playful', rateMul: 1.06, pitchOffset: 0.16, dsp: null },
  arcade: { aiVoice: 'am_puck', systemRole: 'playful', rateMul: 1.07, pitchOffset: 0.04, dsp: 'robot' }
};

// Acronyms and phonics digraphs that SHOULD stay uppercase when spoken
const KEEP_ACRONYMS = new Set([
  'OK', 'TV', 'AI', 'UI', 'LED', 'PCB', 'USB', 'CPU', 'USA', 'UK', 'DJ', 'HQ', 'VIP',
  'SH', 'CH', 'TH', 'PH', 'WH', 'CK', 'OO', 'EE', 'AR', 'OR', 'ER', 'ST', 'TR', 'FR', 'BL', 'CL', 'FL', 'GL', 'PL', 'SL', 'BR', 'CR', 'DR', 'GR', 'PR', 'SN', 'SP', 'SW'
]);

/**
 * Cleans emojis, fill-in-the-blank underscores, math operators, and accidental ALL-CAPS
 * so TTS engines pronounce every prompt warmly and naturally!
 */
export function prepareTextForSpeech(raw) {
  if (raw === null || raw === undefined) return '';
  let text = String(raw);

  // 1. Strip emojis, pictographs, dingbats, & variation selectors (never speak "person cartwheeling"!)
  text = text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ');

  // 2. Replace fill-in-the-blank runs ("___", "____") with natural "blank"
  text = text.replace(/(^|\s)_{2,}(\s|[.,!?]|$)/g, '$1blank$2');
  text = text.replace(/\b_\b/g, 'blank');

  // 3. Speak currency & math symbols cleanly
  text = text.replace(/(\d+)\s*¢/g, '$1 cents');
  text = text.replace(/=\s*\?/g, ' equals what?');
  text = text.replace(/(\d+)\s*\+\s*(\d+)/g, '$1 plus $2');
  text = text.replace(/(\d+)\s*[−–-]\s*(\d+)/g, '$1 minus $2');
  text = text.replace(/(\d+)\s*[×xX]\s*(\d+)/g, '$1 times $2');
  text = text.replace(/(\d+)\s*÷\s*(\d+)/g, '$1 divided by $2');
  text = text.replace(/(\d+)\s*=\s*(\d+)/g, '$1 equals $2');
  text = text.replace(/\s*\+\s*/g, ' plus ');
  text = text.replace(/\s*÷\s*/g, ' divided by ');
  text = text.replace(/\s*×\s*/g, ' times ');
  text = text.replace(/\b2P\b/g, 'two player');
  text = text.replace(/\bLv\s*(\d+)\b/gi, 'Level $1');

  // 4. Normalize accidental ALL-CAPS words (3+ chars like "PLAY", "CAPE", "LEGO") so TTS
  //    speaks them as real words instead of spelling out letters!
  text = text.replace(/\b([A-Z]{3,})\b/g, (word) => {
    if (KEEP_ACRONYMS.has(word)) return word;
    if (word === 'LEGO') return 'Lego';
    if (word === 'LEGOLAND') return 'Legoland';
    if (word === 'WASD') return 'W A S D';
    return word.charAt(0) + word.slice(1).toLowerCase();
  });

  // 5. Collapse bullet separators & excessive whitespace into clean natural pauses
  text = text.replace(/\s*[•|·]\s*/g, '. ');
  text = text.replace(/\s+([,!.?])/g, '$1');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

const LOW_QUALITY_VOICE_RE =
  /\b(zira|david|mark|espeak|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|junior|kathy|organ|ralph|trinoids|whisper|zarvox|superstar|wobble|flo|grandma|grandpa|sandy|shelley|eddy|reed|rocko|eloquence|compact)\b/i;

const NEURAL_VOICE_RE = /\b(natural|neural|online|premium|enhanced|siri|wavenet|studio)\b/i;

const WARM_VOICE_RE =
  /\b(ana|aria|jenny|ava|zoe|emma|samantha|nicky|karen|serena|martha|moira|tessa|allison|susan|victoria|google us english|google uk english female|chloe|claire|stephanie|libby|sonia)\b/i;

const MALE_WARM_VOICE_RE =
  /\b(michael|guy|daniel|arthur|brian|ryan|aaron|oliver|thomas|alex|google uk english male|christopher|eric|andrew)\b/i;

export function isHighQualityNeuralVoice(voice) {
  if (!voice?.name) return false;
  return NEURAL_VOICE_RE.test(voice.name) || /google us english/i.test(voice.name);
}

/**
 * Scores a browser SpeechSynthesisVoice for warmth, clarity, and naturalness for young kids.
 */
export function scoreSystemVoice(voice, role = 'narrator') {
  if (!voice) return -999;
  const name = voice.name || '';
  const lang = (voice.lang || '').toLowerCase();
  let score = 0;

  // Must be English
  if (!/^en([-_]|$)/i.test(lang)) return -500;

  // Language preference by role
  if (role === 'british') {
    if (lang.includes('gb') || lang.includes('uk')) score += 75;
    else if (lang.includes('au')) score += 35;
    else if (lang.includes('us')) score += 15;
  } else {
    if (lang === 'en-us' || lang === 'en_us') score += 40;
    else if (lang.includes('gb') || lang.includes('au') || lang.includes('ca')) score += 24;
    else score += 10;
  }

  // Huge boost for true Neural / Natural / Enhanced / Premium / Siri voices
  if (/\bonline\s*\(natural\)/i.test(name) || /\bnatural\b/i.test(name)) score += 145;
  else if (/\bneural\b|\bpremium\b|\bsiri\b/i.test(name)) score += 130;
  else if (/\benhanced\b/i.test(name)) score += 115;
  else if (/google us english/i.test(name)) score += 105;
  else if (/google uk english/i.test(name)) score += 92;
  else if (/google/i.test(name)) score += 70;

  // Kid-friendly warm voice names
  if (/\bana\b/i.test(name) && /natural/i.test(name)) score += 35; // Microsoft Ana Natural (child-friendly!)
  if (role === 'hero') {
    if (MALE_WARM_VOICE_RE.test(name)) score += 65;
    else if (WARM_VOICE_RE.test(name)) score += 15;
  } else if (role === 'british') {
    if (/\b(emma|sonia|libby|serena|martha|kate|daniel|arthur|oliver|google uk)\b/i.test(name)) score += 60;
  } else if (role === 'bright' || role === 'playful') {
    if (/\b(ana|aria|jenny|ava|zoe|nicky|samantha|karen|google us english)\b/i.test(name)) score += 55;
  } else {
    if (WARM_VOICE_RE.test(name)) score += 55;
    else if (MALE_WARM_VOICE_RE.test(name)) score += 28;
  }

  // Penalize robotic legacy & novelty macOS/Windows/Linux voices heavily
  if (LOW_QUALITY_VOICE_RE.test(name)) score -= 140;
  if (!voice.localService && /online|natural|google/i.test(name)) score += 12;

  return score;
}

/** Returns English system voices sorted from highest natural quality to lowest. */
export function rankSystemVoices(voices = [], role = 'narrator') {
  return [...voices]
    .filter((v) => v && /^en([-_]|$)/i.test(v.lang || ''))
    .map((voice) => ({ voice, score: scoreSystemVoice(voice, role) }))
    .sort((a, b) => b.score - a.score);
}

/** Builds a clean role-to-voice map from installed OS voices so NPCs sound distinct. */
export function pickSystemVoiceCast(voices = []) {
  const roles = ['narrator', 'bright', 'hero', 'british', 'playful'];
  const cast = {};
  for (const role of roles) {
    const ranked = rankSystemVoices(voices, role);
    cast[role] = ranked[0]?.voice || voices[0] || null;
  }
  // If bright/playful ended up identical to narrator and another high-scoring voice exists, diversify slightly
  const rankedBright = rankSystemVoices(voices, 'bright');
  if (cast.bright && cast.narrator && cast.bright.name === cast.narrator.name && rankedBright.length > 1 && rankedBright[1].score > 40) {
    cast.bright = rankedBright[1].voice;
  }
  return cast;
}
