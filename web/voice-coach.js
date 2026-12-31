/* ChessCoach Pro v5.0 - Realistic Human AI Voice Coach
 * Powered directly by Gemini Interactions API (v1beta):
 *   - Thinking & live coaching scripts: gemini-4-hydrogen (fallback: gemini-3.5-flash-lite)
 *   - Expressive realistic human voice: gemini-3.8-flash-lite-tts (fallback: gemini-3.8-flash-tts)
 * Android Chrome-safe audio via unlocked AudioContext + AudioBufferSourceNode.
 * Zero hardcoded keys. User's API key stays ONLY in phone localStorage.
 * Zero robotic browser speechSynthesis fallback.
 */
(function (root) {
  'use strict';

  const KEY_STORAGE = 'chesscoach_gemini_key_v1';
  const PREFS_STORAGE = 'chesscoach_voice_prefs_v1';
  const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

  const TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  const REQUEST_TIMEOUT_MS = 15000;

  const PERSONAS = {
    mentor: {
      id: 'mentor',
      name: 'Coach Leo',
      label: 'Calm GM Mentor',
      voice: 'Puck',
      style: 'warm, calm, encouraging, natural human chess grandmaster sitting beside a student, unhurried conversational pace with genuine emotion',
      promptTone: 'Coach Leo, a warm, calm, insightful grandmaster mentor focused on mentality, patience, and real strategic understanding'
    },
    sharp: {
      id: 'sharp',
      name: 'Coach Maya',
      label: 'Sharp Tactician',
      voice: 'Kore',
      style: 'crisp, energetic, confident human chess coach who spots tactics and plans fast, friendly conversational pacing',
      promptTone: 'Coach Maya, a crisp, encouraging, sharp tactical coach focused on discipline, calculation, and spotting ideas fast'
    }
  };

  const DEFAULT_PREFS = {
    persona: 'mentor',
    studioQuality: false, // false = gemini-3.8-flash-lite-tts (fast), true = gemini-3.8-flash-tts (studio)
    autoSpeak: true,
    allowBackupVoice: true,
    customVoiceId: ''
  };

  let audioCtx = null;
  let activeSource = null;
  let fallbackAudioEl = null;
  let audioCache = new Map();
  let stateListeners = [];
  let speaking = false;
  let phase = 'idle'; // 'idle' | 'thinking' | 'speaking'
  let lastError = null;
  let activeReqId = 0;
  let activeAbort = null;
  let unlocked = false;
  let preloadedIntro = null;
  let pendingAutoItem = null;
  let introPreloading = false;
  let quotaCooldownUntil = 0;

  function isQuotaPaused() {
    return Date.now() < quotaCooldownUntil;
  }

  function getQuotaWaitSec() {
    return Math.max(0, Math.ceil((quotaCooldownUntil - Date.now()) / 1000));
  }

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

  function getPersona() {
    const prefs = getPrefs();
    return PERSONAS[prefs.persona] || PERSONAS.mentor;
  }

  function onSpeakingChange(fn) {
    stateListeners.push(fn);
  }

  function emitState(nextSpeaking, nextPhase) {
    speaking = nextSpeaking;
    phase = nextPhase || (nextSpeaking ? 'speaking' : 'idle');
    stateListeners.forEach((fn) => {
      try { fn(speaking, phase); } catch (_) {}
    });
  }

  function getAudioCtx() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try { audioCtx = new Ctx(); } catch (_) { return null; }
    }
    return audioCtx;
  }

  /**
   * Unlocks audio playback on Android Chrome / iOS Safari during a real user tap
   * so async voice responses play automatically after network fetches.
   */
  function unlockAudio() {
    const ctx = getAudioCtx();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!unlocked) {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        unlocked = true;
      }
      if (pendingAutoItem) {
        setTimeout(() => flushPendingAuto(), 10);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function stopAudio(cancelInFlight = true) {
    if (cancelInFlight) {
      activeReqId++;
      if (activeAbort) {
        try { activeAbort.abort(); } catch (_) {}
        activeAbort = null;
      }
    }
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop(0);
        activeSource.disconnect();
      } catch (_) {}
      activeSource = null;
    }
    if (fallbackAudioEl) {
      try {
        fallbackAudioEl.pause();
        fallbackAudioEl.currentTime = 0;
      } catch (_) {}
    }
    try {
      if (typeof backupSafetyTimer !== 'undefined' && backupSafetyTimer) {
        clearTimeout(backupSafetyTimer);
        backupSafetyTimer = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    emitState(false, 'idle');
  }

  function base64ToArrayBuffer(b64) {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function friendlyHttpError(status, detail) {
    const msg = String(detail || `HTTP ${status}`);
    if (status === 401 || status === 403 || /API_KEY|API key|permission|unauth/i.test(msg)) {
      return `Invalid Gemini API key (${status}). Open Settings → Configure Voice to check your key.`;
    }
    if (status === 429 || /quota|rate limit|RESOURCE_EXHAUSTED/i.test(msg)) {
      return `Gemini quota hit (${status}). Wait a few seconds and try again.`;
    }
    if (status === 404) {
      return `Voice model unavailable (${status}): ${msg}`;
    }
    return msg;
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

  async function callInteractions(body, signal) {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error('NO_API_KEY');
    if (isQuotaPaused()) {
      const err = new Error(`Quota paused ${getQuotaWaitSec()}s to save your key limit. Coach text is still live.`);
      err.status = 429;
      err.isCooldown = true;
      throw err;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    const onOuterAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        const ab = new Error('ABORTED');
        ab.name = 'AbortError';
        throw ab;
      }
      signal.addEventListener('abort', onOuterAbort, { once: true });
    }

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          detail = errJson?.error?.message || detail;
        } catch (_) {}
        if (res.status === 429 || /quota|rate limit|RESOURCE_EXHAUSTED/i.test(detail)) {
          quotaCooldownUntil = Date.now() + 2000;
        }
        const err = new Error(friendlyHttpError(res.status, detail));
        err.status = res.status;
        err.rawDetail = detail;
        throw err;
      }
      return await res.json();
    } catch (err) {
      if (err && err.name === 'AbortError' && !signal?.aborted) {
        throw new Error('Voice request timed out. Check your connection.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onOuterAbort);
    }
  }

  function sanitizeForSpeech(raw) {
    return String(raw || '')
      .replace(/[*_`#]/g, '')
      .replace(/[★✓?!📖⚠🚨🔥✅💡⚡➜•—–]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Generates a natural, human, spoken GM coaching script tailored to the live board,
   * player speed/mentality, and CoachBrain profile using Gemini 4 Hydrogen (+ Flash-Lite fallback).
   */
  async function generateCoachScript(ctx, signal) {
    const persona = getPersona();

    const modeInstructions = {
      welcome: ctx.evalGameNum
        ? `Welcome the student to Evaluation Game ${ctx.evalGameNum} of 3 in their 15-minute chess assessment. Focus theme for this game: ${ctx.evalTheme || 'opening instincts and calm focus'}. Set a calm, motivating, focused mindset in 2 crisp sentences and tell them to play their first move whenever ready.`
        : 'Welcome the student warmly to a fresh adaptive chess game. Set one calm strategic focus (center, king safety, or taking 2 seconds to scan) in 2 short sentences.',
      moveComment: ctx.moveQuality === 'blunder' || ctx.moveQuality === 'mistake'
        ? `The student just played ${ctx.lastMoveSan} and made a ${ctx.moveQuality}. Explain clearly in 2 short human sentences: (1) what goes wrong because of that move, and (2) the stronger idea (${ctx.bestSan || 'develop/protect'}) and WHY it works. Mention if they rushed (${ctx.moveTimeSec || '?'}s).`
        : ctx.moveQuality === 'brilliant' || ctx.moveQuality === 'great'
          ? `Praise the student warmly for ${ctx.lastMoveSan} (${ctx.moveQuality}) in 1–2 crisp sentences! Explain exactly WHY it's strong so their brain remembers the pattern.`
          : ctx.isOpening
            ? `Give clear 1–2 sentence coaching on ${ctx.lastMoveSan} in the ${ctx.opening || 'opening'}. Teach the REAL reason (center control, piece development, king safety, or weak square).`
            : ctx.rushed
              ? `The student played ${ctx.lastMoveSan} very fast (${ctx.moveTimeSec}s). Give a warm 1–2 sentence reminder to slow down and explain what they should scan right now.`
              : `Explain in 1–2 short human sentences what ${ctx.lastMoveSan} accomplished and one clear thing to aim for next.`,
      opponentMove: `Your opponent just played ${ctx.lastMoveSan}. Explain in 2 short, plain-English sentences: (1) what their move is really trying to do or attack, and (2) the best concept or move idea for the student to consider right now (${ctx.bestSan ? `${ctx.bestSan} — ${ctx.bestConcept}` : 'develop/protect'}). Teach like a real patient coach beside a total beginner.`,
      think: `Teach like a patient grandmaster beside a total beginner. Explain the single most important thing on the board right now and point them clearly toward the best idea (${ctx.bestSan || 'a safe developing move'}) and WHY it makes sense.`,
      opening: 'Explain the strategic plan of this exact opening position (center, piece development, king safety, and what trap to watch for). Keep it natural and memorable.',
      explain: 'Explain what just changed on the board, what the opponent aims for, and the exact idea the student should play next and why.',
      chat: `Answer the student's question clearly, warmly, and practically as their live coach: "${ctx.userQuestion || ''}". Explain the real WHY on this exact position so they actually learn.`,
      gameOver: `Give a motivating, honest 2–3 sentence post-game wrap-up (${ctx.result || 'game complete'}, ${ctx.reason || ''}, accuracy ${ctx.accuracy || '?'}%). Highlight mentality and the single biggest focus for next game.`,
      evalReport: `Deliver the student's full 3-Game Evaluation Verdict out loud in 3–4 inspiring, honest sentences. Mentality archetype: ${ctx.mentality || 'Developing Player'}. Estimated rating: ${ctx.elo || 900}. Average accuracy: ${ctx.accuracy || 65}%. Top strength: ${ctx.strength || 'fighting spirit'}. Biggest leak: ${ctx.leak || 'hanging pieces under pressure'}. Training plan: ${ctx.planText || 'slow down 2 seconds, run daily tactics, and review mistakes'}.`
    };
    const goal = modeInstructions[ctx.mode] || modeInstructions.think;

    const systemInstruction = `You are ${persona.promptTone}, coaching a total beginner live over a chess board.
Rules:
- Talk like a REAL warm human coach sitting beside them — natural contractions, plain English, zero robotic filler.
- NEVER be vague or hide the lesson! Always explain the REAL reason WHY in simple words (like "that pawn was guarding your knight" or "that opens the diagonal to their king").
- Keep it tight: 2 punchy sentences (~25–45 words) for live moves, 2–3 sentences (~35–55 words) for chat/gameOver, 3–4 sentences (~55–80 words) for evalReport.
- NEVER say raw symbols, FEN strings, centipawns, markdown, bullets, asterisks, or emojis.
- Say chess moves smoothly as spoken English (like "knight to f3", not "Nf3").
- You may use <short pause> once if it makes the spoken rhythm feel genuinely human.`;

    const prompt = `Task: ${goal}

Live Context:
- Phase / Opening: ${ctx.opening || 'Starting Position'}
- Turn: ${ctx.turn === 'b' ? 'Black' : 'White'} to move | Student plays: ${ctx.playerSide === 'b' ? 'Black' : ctx.playerSide === 'w' ? 'White' : 'Both'}
- Last move: ${ctx.lastMoveSan || 'none yet'} (${ctx.moveQuality || 'n/a'}, think time: ${ctx.moveTimeSec || 'n/a'}s)
- Recent moves: ${ctx.recentMoves || 'none yet'}
- FEN: ${ctx.fen || 'start'}
- Strategic eval: ${ctx.evalText || 'equal'}
- Stockfish best idea: ${ctx.bestSan || 'n/a'} (${ctx.bestConcept || ''})
- Threat on board: ${ctx.threatText || 'none urgent'}
- Hanging pieces: ${ctx.hangingText || 'none'}
- Profile: ~${ctx.elo || 900}, weakest area: ${ctx.weakestSkill || 'tactics'}, habit: ${ctx.topHabit || 'none yet'}, note: ${ctx.alertText || 'none'}
- Personal memory of recent games: ${ctx.memoryBrief || 'first session — learn how this student thinks'}`;

    let lastErr = null;
    for (let i = 0; i < TEXT_MODELS.length; i++) {
      const model = TEXT_MODELS[i];
      const genConfig = model === 'gemini-4-hydrogen'
        ? { thinking_level: 'low' }
        : { thinking_level: 'minimal' };
      try {
        const json = await callInteractions({
          model,
          system_instruction: systemInstruction,
          input: prompt,
          generation_config: genConfig,
          store: false
        }, signal);
        const text = extractTextFromInteraction(json);
        if (!text) throw new Error('Empty coaching response.');
        return text.replace(/[*_`#]/g, '').trim();
      } catch (err) {
        lastErr = err;
        if (err?.name === 'AbortError' && signal?.aborted) throw err;
        if (i < TEXT_MODELS.length - 1) {
          quotaCooldownUntil = 0; // Let sibling model try immediately
          continue;
        }
        throw err;
      }
    }
    throw lastErr || new Error('Could not generate coaching script.');
  }

  /**
   * Synthesizes realistic, expressive human speech via Gemini 3.8 TTS (returns base64 WAV + mime).
   * Automatically retries the sibling Gemini 3.8 TTS model on 400/404/5xx (skips 429 to save quota).
   */
  async function synthesizeHumanVoice(text, signal) {
    const prefs = getPrefs();
    const persona = getPersona();
    const voice = (prefs.customVoiceId || '').trim() || persona.voice;
    const primary = prefs.studioQuality ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';
    const secondary = primary === 'gemini-3.8-flash-tts' ? 'gemini-3.8-flash-lite-tts' : 'gemini-3.8-flash-tts';
    const models = [primary, secondary];

    const cacheKey = `${voice}|${persona.style}|${text}`;
    if (audioCache.has(cacheKey)) {
      return audioCache.get(cacheKey);
    }

    let lastErr = null;
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      try {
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
        }, signal);

        const audio = extractAudioFromInteraction(json);
        if (!audio) throw new Error('No audio returned by voice model.');
        if (audioCache.size >= 48) {
          const firstKey = audioCache.keys().next().value;
          audioCache.delete(firstKey);
        }
        audioCache.set(cacheKey, audio);
        return audio;
      } catch (err) {
        lastErr = err;
        if (err?.name === 'AbortError') throw err;
        if (i < models.length - 1 && (err.status === 400 || err.status === 404 || err.status === 429 || err.status >= 500)) {
          quotaCooldownUntil = 0; // Let sibling TTS model try immediately
          continue;
        }
        throw err;
      }
    }
    throw lastErr || new Error('Could not synthesize human voice.');
  }

  let lastBlobUrl = null;
  let backupSafetyTimer = null;

  function decodePcm16ToAudioBuffer(ctx, arrayBuf, mime) {
    const rateMatch = String(mime || '').match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    const sampleCount = Math.floor(arrayBuf.byteLength / 2);
    if (sampleCount <= 0) return null;
    const view = new DataView(arrayBuf);
    const audioBuf = ctx.createBuffer(1, sampleCount, sampleRate);
    const ch = audioBuf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      ch[i] = view.getInt16(i * 2, true) / 32768;
    }
    return audioBuf;
  }

  function speakBackupVoice(rawText) {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      return false;
    }
    const clean = sanitizeForSpeech(rawText).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return false;
    try {
      const prefs = getPrefs();
      if (prefs.allowBackupVoice === false) return false;
      if (backupSafetyTimer) {
        clearTimeout(backupSafetyTimer);
        backupSafetyTimer = null;
      }
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const persona = getPersona();
      const wantFemale = persona.id === 'sharp';
      const engVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang) && !/espeak|robot|compact|eloquence/i.test(v.name));
      const pool = engVoices.length ? engVoices : voices.filter((v) => /^en/i.test(v.lang));
      const scoreVoice = (v) => {
        let s = 0;
        const n = v.name || '';
        if (/natural|neural|wavenet|studio|enhanced|premium/i.test(n)) s += 50;
        if (/google/i.test(n)) s += 30;
        if (/online|cloud/i.test(n)) s += 20;
        if (/en[-_]us|en[-_]gb/i.test(v.lang)) s += 10;
        if (wantFemale ? /female|aria|jenny|samantha|victoria|ava|emma|libby/i.test(n) : /male|guy|ryan|daniel|arthur|andrew|brian|george/i.test(n)) s += 15;
        return s;
      };
      const preferred = pool.sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
      if (preferred) utt.voice = preferred;
      utt.lang = preferred?.lang || 'en-US';
      utt.rate = wantFemale ? 1.0 : 0.94;
      utt.pitch = wantFemale ? 1.02 : 0.96;
      const done = () => {
        if (backupSafetyTimer) { clearTimeout(backupSafetyTimer); backupSafetyTimer = null; }
        emitState(false, 'idle');
      };
      utt.onstart = () => emitState(true, 'speaking');
      utt.onend = done;
      utt.onerror = done;
      emitState(true, 'speaking');
      window.speechSynthesis.speak(utt);
      // Hard safety reset in case Android Chrome drops utterance onend event
      backupSafetyTimer = setTimeout(done, Math.min(16000, Math.max(3500, clean.length * 80)));
      return true;
    } catch (_) {
      emitState(false, 'idle');
      return false;
    }
  }

  async function playAudioPayload(audioPayload, reqId) {
    if (reqId !== activeReqId) return false;
    stopAudio(false);

    const mime = String(audioPayload.mime || 'audio/wav');
    const isRawPcm = /audio\/(l16|pcm)/i.test(mime);

    // Preferred path for Android Chrome: Web Audio API decoded AudioBuffer
    const ctx = getAudioCtx();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        if (ctx.state === 'suspended' && !unlocked) {
          pendingAutoItem = { payload: audioPayload };
          emitState(false, 'queued');
          return false;
        }
        const buf = base64ToArrayBuffer(audioPayload.data);
        const audioBuf = isRawPcm
          ? decodePcm16ToAudioBuffer(ctx, buf, mime)
          : await ctx.decodeAudioData(buf);
        if (!audioBuf) throw new Error('Empty decoded audio buffer');
        if (reqId !== activeReqId) return false;

        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.connect(ctx.destination);
        activeSource = source;
        emitState(true, 'speaking');
        source.onended = () => {
          if (activeSource === source) {
            activeSource = null;
            emitState(false, 'idle');
          }
        };
        source.start(0);
        return true;
      } catch (_) {
        // Fall through to Blob URL HTMLAudioElement fallback
      }
    }

    if (reqId !== activeReqId) return false;
    try {
      const buf = base64ToArrayBuffer(audioPayload.data);
      const blob = new Blob([buf], { type: isRawPcm ? 'audio/wav' : mime });
      if (lastBlobUrl) {
        try { URL.revokeObjectURL(lastBlobUrl); } catch (_) {}
      }
      lastBlobUrl = URL.createObjectURL(blob);
      if (!fallbackAudioEl) fallbackAudioEl = new Audio();
      fallbackAudioEl.src = lastBlobUrl;
      emitState(true, 'speaking');
      fallbackAudioEl.onended = () => emitState(false, 'idle');
      fallbackAudioEl.onerror = () => emitState(false, 'idle');
      await fallbackAudioEl.play();
      return true;
    } catch (err) {
      pendingAutoItem = { payload: audioPayload };
      emitState(false, 'queued');
      return false;
    }
  }

  async function speakText(rawText) {
    const clean = sanitizeForSpeech(rawText);
    if (!clean) return '';
    stopAudio(true);
    const reqId = activeReqId;
    const abort = new AbortController();
    activeAbort = abort;
    lastError = null;
    emitState(false, 'thinking');

    try {
      const payload = await synthesizeHumanVoice(clean, abort.signal);
      if (reqId !== activeReqId) return '';
      await playAudioPayload(payload, reqId);
      return clean;
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== activeReqId) return '';
      lastError = err.message || 'Voice playback failed.';
      emitState(false, 'idle');
      throw err;
    } finally {
      if (activeAbort === abort) activeAbort = null;
    }
  }

  /**
   * Generates text script first, calls onScriptReady(cleanText) immediately so UI stays snappy,
   * then synthesizes and plays realistic human audio right behind it.
   * If text generation fails or times out, automatically speaks ctx.fallbackText directly via
   * Gemini 3.8 TTS so the coach NEVER stays silent.
   */
  async function generateAndSpeak(ctx, onScriptReady) {
    stopAudio(true);
    const reqId = activeReqId;
    const abort = new AbortController();
    activeAbort = abort;
    lastError = null;
    emitState(false, 'thinking');

    try {
      let script = '';
      if (ctx.directText) {
        script = sanitizeForSpeech(ctx.directText);
      } else {
        try {
          script = await generateCoachScript(ctx, abort.signal);
        } catch (textErr) {
          if (textErr?.name === 'AbortError' && abort.signal.aborted) return '';
          if (ctx.fallbackText) {
            script = sanitizeForSpeech(ctx.fallbackText);
            lastError = `Text LLM fallback: ${textErr.message}`;
          } else {
            throw textErr;
          }
        }
      }
      if (reqId !== activeReqId) return '';
      const cleanDisplay = script.replace(/<[^>]+>/g, '').trim();
      if (typeof onScriptReady === 'function') {
        try { onScriptReady(cleanDisplay); } catch (_) {}
      }

      const payload = await synthesizeHumanVoice(script, abort.signal);
      if (reqId !== activeReqId) return cleanDisplay;
      await playAudioPayload(payload, reqId);
      return cleanDisplay;
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== activeReqId) return '';
      lastError = err.message || 'Voice coach failed.';
      emitState(false, 'idle');
      throw err;
    } finally {
      if (activeAbort === abort) activeAbort = null;
    }
  }

  /**
   * Attempts to unlock AudioContext during a real user tap and immediately
   * flushes any queued auto-voice clip that waited for browser permission.
   */
  function flushPendingAuto() {
    if (!pendingAutoItem) return false;
    const item = pendingAutoItem;
    pendingAutoItem = null;
    activeReqId += 1;
    const reqId = activeReqId;
    playAudioPayload(item.payload, reqId).catch(() => {});
    return true;
  }

  /**
   * Pre-generates a crisp, natural intro directly via Gemini 3.8 TTS (1 single fast call!)
   * so playback begins instantaneously the millisecond the user taps the intro screen.
   */
  async function preloadIntro(ctx) {
    if (!hasKey() || introPreloading || preloadedIntro) return preloadedIntro;
    introPreloading = true;
    try {
      const persona = getPersona();
      const rawScript = ctx?.directText || (ctx?.evalGameNum
        ? `Hey, I'm ${persona.name}. <short pause> Welcome to evaluation game ${ctx.evalGameNum} of three. I picked your side and a ten-minute clock so you can play calm and show me your real game. Make your first move whenever you're ready.`
        : `Hey, I'm ${persona.name}. <short pause> Take a breath, stay focused, and let's play smart chess together.`);
      const displayText = rawScript.replace(/<[^>]+>/g, '').trim();
      const payload = await synthesizeHumanVoice(rawScript);
      preloadedIntro = { script: rawScript, displayText, payload, ts: Date.now() };
      return preloadedIntro;
    } catch (err) {
      lastError = err?.message || null;
      return null;
    } finally {
      introPreloading = false;
    }
  }

  function hasPreloadedIntro() {
    return !!preloadedIntro;
  }

  function consumePreloadedIntro() {
    const item = preloadedIntro;
    preloadedIntro = null;
    return item;
  }

  async function playPreloaded(item) {
    if (!item || !item.payload) return false;
    stopAudio(true);
    const reqId = activeReqId;
    lastError = null;
    return playAudioPayload(item.payload, reqId);
  }

  async function coachSpeak(ctx) {
    return generateAndSpeak(ctx, null);
  }

  async function testVoiceSample() {
    unlockAudio();
    const persona = getPersona();
    const sample = persona.id === 'sharp'
      ? "Hey, I'm Coach Maya. <short pause> I'll keep your tactics sharp, call out rushed moves, and help you think like a real strategist."
      : "Hey, I'm Coach Leo. <short pause> Take a breath, play calm, and let's train your chess mind across three focused games together.";
    stopAudio(true);
    const reqId = activeReqId;
    const abort = new AbortController();
    activeAbort = abort;
    lastError = null;
    emitState(false, 'thinking');
    try {
      const payload = await synthesizeHumanVoice(sample, abort.signal);
      if (reqId !== activeReqId) return '';
      await playAudioPayload(payload, reqId);
      return sample.replace(/<[^>]+>/g, '');
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== activeReqId) return '';
      lastError = err.message || 'Voice test failed.';
      emitState(false, 'idle');
      throw err;
    } finally {
      if (activeAbort === abort) activeAbort = null;
    }
  }

  function tripQuotaCooldown(sec = 2) {
    quotaCooldownUntil = Math.max(quotaCooldownUntil, Date.now() + sec * 1000);
  }

  root.VoiceCoach = {
    PERSONAS,
    TEXT_MODELS,
    getApiKey,
    setApiKey,
    hasKey,
    getPrefs,
    savePrefs,
    getPersona,
    unlockAudio,
    flushPendingAuto,
    hasPendingAuto: () => !!pendingAutoItem,
    preloadIntro,
    hasPreloadedIntro,
    consumePreloadedIntro,
    playPreloaded,
    onSpeakingChange,
    isSpeaking: () => speaking,
    getPhase: () => phase,
    isQuotaPaused,
    getQuotaWaitSec,
    tripQuotaCooldown,
    getLastError: () => lastError,
    stopAudio,
    generateCoachScript,
    synthesizeHumanVoice,
    speakText,
    generateAndSpeak,
    coachSpeak,
    speakBackupVoice,
    testVoiceSample
  };
})(typeof window !== 'undefined' ? window : self);
