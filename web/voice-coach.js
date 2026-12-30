/* ChessCoach Pro v4.0 - Realistic Human AI Voice Coach
 * Powered directly by Gemini Interactions API (v1beta):
 *   - Thinking & explanations: gemini-helium
 *   - Expressive realistic human voice: gemini-3.8-flash-lite-tts (or gemini-3.8-flash-tts)
 * Zero hardcoded keys. User's API key is stored ONLY in phone localStorage.
 * Zero robotic browser speechSynthesis fallback.
 */
(function (root) {
  'use strict';

  const KEY_STORAGE = 'chesscoach_gemini_key_v1';
  const PREFS_STORAGE = 'chesscoach_voice_prefs_v1';
  const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

  const PERSONAS = {
    mentor: {
      id: 'mentor',
      name: 'Calm GM Mentor',
      voice: 'Puck',
      style: 'warm, calm, encouraging, natural human chess grandmaster sitting beside a friend, unhurried conversational pace',
      promptTone: 'warm, calm, supportive grandmaster sitting beside a friend'
    },
    sharp: {
      id: 'sharp',
      name: 'Sharp Tactician',
      voice: 'Kore',
      style: 'crisp, energetic, confident chess coach who spots tactics fast, natural human conversational inflection',
      promptTone: 'energetic, direct, sharp tactical coach who keeps it exciting and concise'
    }
  };

  const DEFAULT_PREFS = {
    persona: 'mentor',
    studioQuality: false, // false = gemini-3.8-flash-lite-tts (fast), true = gemini-3.8-flash-tts (studio)
    autoSpeak: true,
    customVoiceId: ''
  };

  let currentAudio = null;
  let audioCache = new Map();
  let stateListeners = [];
  let speaking = false;

  function getApiKey() {
    try { return (localStorage.getItem(KEY_STORAGE) || '').trim(); } catch (_) { return ''; }
  }

  function setApiKey(key) {
    try {
      const cleaned = (key || '').trim();
      if (cleaned) localStorage.setItem(KEY_STORAGE, cleaned);
      else localStorage.removeItem(KEY_STORAGE);
    } catch (_) {}
  }

  function hasKey() {
    return getApiKey().length >= 20;
  }

  function getPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_STORAGE);
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_STORAGE, JSON.stringify({ ...DEFAULT_PREFS, ...prefs })); } catch (_) {}
  }

  function onSpeakingChange(fn) {
    stateListeners.push(fn);
  }

  function setSpeaking(flag) {
    speaking = flag;
    stateListeners.forEach((fn) => { try { fn(flag); } catch (_) {} });
  }

  function stopAudio() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (_) {}
      currentAudio = null;
    }
    setSpeaking(false);
  }

  function extractTextFromInteraction(json) {
    const steps = json?.steps || [];
    const chunks = [];
    for (let i = steps.length - 1; i >= 0; i--) {
      if (steps[i].type !== 'model_output') continue;
      const content = steps[i].content || [];
      for (const item of content) {
        if (item.type === 'text' && item.text) chunks.push(item.text);
      }
      if (chunks.length) break;
    }
    return chunks.join(' ').trim();
  }

  function extractAudioFromInteraction(json) {
    const steps = json?.steps || [];
    for (let i = steps.length - 1; i >= 0; i--) {
      if (steps[i].type !== 'model_output') continue;
      const content = steps[i].content || [];
      for (let j = content.length - 1; j >= 0; j--) {
        if (content[j].type === 'audio' && content[j].data) {
          return { data: content[j].data, mime: content[j].mime_type || 'audio/wav' };
        }
      }
    }
    return null;
  }

  async function callInteractions(body) {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error('NO_API_KEY');
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || detail;
      } catch (_) {}
      throw new Error(detail);
    }
    return res.json();
  }

  /**
   * Generates a natural, human, spoken GM coaching script tailored to the live board
   * and the player's actual CoachBrain weaknesses & habits.
   */
  async function generateCoachScript(ctx) {
    const prefs = getPrefs();
    const persona = PERSONAS[prefs.persona] || PERSONAS.mentor;

    const modeInstructions = {
      think: 'Act like a strict but supportive Socratic GM coach. Do NOT just tell the student the exact move to play. Ask ONE sharp guiding question about the opponent threat, a weak square, or piece activity so THEY spot the move themselves.',
      opening: 'Explain the core plan and best opening ideas from this exact position (center, development, king safety, and common trap). Keep the student thinking about WHY.',
      explain: 'Explain the last move or threat naturally: what changed on the board, what the opponent is aiming for, and the habit to keep in mind next turn.',
      chat: `Answer the student's exact question naturally and concisely as a GM coach coordinating their training: "${ctx.userQuestion || ''}". Never play the move for them — guide their thinking clearly!`,
      gameOver: 'Give a motivating, sharp 3-sentence post-game coach wrap-up highlighting the biggest lesson for next game.'
    };
    const goal = modeInstructions[ctx.mode] || modeInstructions.think;

    const systemInstruction = `You are a ${persona.promptTone} coordinating a live chess training session out loud.
Rules:
- Talk like a REAL human coach speaking naturally (contractions, warm pacing, short sentences).
- Keep it to 2–3 punchy sentences (~30–55 words max) so it's fast and crisp to listen to.
- Never give away autoplay answers — train the student's mind first by pointing to the right concept or question.
- Never say symbols like "plus zero point four", "centipawns", "FEN", or markdown formatting (no asterisks, no bullets, no emojis).
- Say chess moves smoothly in spoken English when needed (for example "knight to c3", not "Nc3" spam).
- You may occasionally use <short pause> once if it makes the delivery sound more natural.`;

    const prompt = `Task: ${goal}

Position Context:
- Opening / Phase: ${ctx.opening || 'Starting Position'}
- Turn: ${ctx.turn === 'b' ? 'Black' : 'White'} to move
- Player side: ${ctx.playerSide === 'b' ? 'Black' : ctx.playerSide === 'w' ? 'White' : 'Both'}
- FEN: ${ctx.fen}
- Last moves: ${ctx.recentMoves || 'none yet'}
- Eval: ${ctx.evalText || 'equal'}
- Engine best idea: ${ctx.bestSan || 'unknown'} (${ctx.bestConcept || ''})
- Top continuation: ${ctx.pvLine || 'n/a'}
- Opponent threat: ${ctx.threatText || 'none urgent'}
- Player hanging pieces: ${ctx.hangingText || 'none'}
- Student profile: ~${ctx.elo || 900} rating, weakest area: ${ctx.weakestSkill || 'tactics'}, top habit: ${ctx.topHabit || 'none yet'}, last move alert: ${ctx.alertText || 'none'}`;

    const json = await callInteractions({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: prompt,
      store: false
    });
    const text = extractTextFromInteraction(json);
    if (!text) throw new Error('Empty coaching response.');
    return text.replace(/[*_`#]/g, '').trim();
  }

  /**
   * Synthesizes realistic, expressive human speech via Gemini 3.8 TTS (returns playable WAV).
   */
  async function synthesizeHumanVoice(text) {
    const prefs = getPrefs();
    const persona = PERSONAS[prefs.persona] || PERSONAS.mentor;
    const voice = (prefs.customVoiceId || '').trim() || persona.voice;
    const model = prefs.studioQuality ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

    const cacheKey = `${model}|${voice}|${persona.style}|${text}`;
    if (audioCache.has(cacheKey)) {
      return audioCache.get(cacheKey);
    }

    const json = await callInteractions({
      model,
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
          annotations: [{
            type: 'speech_metadata',
            style: persona.style
          }]
        }]
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice }]
      },
      store: false
    });

    const audio = extractAudioFromInteraction(json);
    if (!audio) throw new Error('No audio returned by voice model.');
    const dataUrl = `data:${audio.mime};base64,${audio.data}`;

    if (audioCache.size > 24) {
      const firstKey = audioCache.keys().next().value;
      audioCache.delete(firstKey);
    }
    audioCache.set(cacheKey, dataUrl);
    return dataUrl;
  }

  async function playDataUrl(dataUrl) {
    stopAudio();
    const audio = new Audio(dataUrl);
    currentAudio = audio;
    setSpeaking(true);
    audio.onended = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        setSpeaking(false);
      }
    };
    audio.onerror = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        setSpeaking(false);
      }
    };
    await audio.play();
  }

  async function speakText(rawText) {
    const clean = (rawText || '').replace(/[★✓?!📖⚠🚨🔥✅💡⚡➜•—–]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const dataUrl = await synthesizeHumanVoice(clean);
    await playDataUrl(dataUrl);
    return clean;
  }

  async function coachSpeak(ctx) {
    const script = await generateCoachScript(ctx);
    const dataUrl = await synthesizeHumanVoice(script);
    await playDataUrl(dataUrl);
    return script.replace(/<[^>]+>/g, '').trim();
  }

  async function testVoiceSample() {
    const prefs = getPrefs();
    const persona = PERSONAS[prefs.persona] || PERSONAS.mentor;
    const sample = persona.id === 'sharp'
      ? "Hey! I'm your chess coach. <short pause> Whenever you play, I'll spot tactics fast, call out traps, and show you how to think like a killer on the board."
      : "Hey, glad you're here. <short pause> Take a breath, look at what your opponent just threatened, and let's find the strongest plan together.";
    const dataUrl = await synthesizeHumanVoice(sample);
    await playDataUrl(dataUrl);
    return sample.replace(/<[^>]+>/g, '');
  }

  root.VoiceCoach = {
    PERSONAS,
    getApiKey,
    setApiKey,
    hasKey,
    getPrefs,
    savePrefs,
    onSpeakingChange,
    isSpeaking: () => speaking,
    stopAudio,
    generateCoachScript,
    synthesizeHumanVoice,
    speakText,
    coachSpeak,
    testVoiceSample
  };
})(window);
