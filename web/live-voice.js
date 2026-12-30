/* ChessCoach Pro v8.0 - True Two-Way Live Voice Coach
 * Powered by Gemini Live 1 (gemini-live-1) over BidiGenerateContent WebSocket (v1beta).
 *   - Real-time bidirectional voice: speak out loud, Coach hears & answers in <1s.
 *   - True barge-in: interrupt Coach mid-sentence naturally.
 *   - Live event push: send sharp board moments (blunder, threat, rushing) silently into the session.
 * Zero hardcoded keys. Reads user's key from localStorage via window.VoiceCoach.
 */
(function (root) {
  'use strict';

  const WS_BASE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
  const MODEL = 'models/gemini-live-1';

  let ws = null;
  let micStream = null;
  let micCtx = null;
  let micSource = null;
  let micProc = null;
  let playCtx = null;
  let nextPlayTime = 0;
  let activeSources = [];
  let connected = false;
  let status = 'off'; // 'off' | 'connecting' | 'live' | 'error'
  let modelTextBuf = '';
  let userTextBuf = '';
  let listeners = [];

  function emit(nextStatus, extra = {}) {
    status = nextStatus;
    connected = nextStatus === 'live';
    listeners.forEach((fn) => {
      try { fn(nextStatus, extra); } catch (_) {}
    });
  }

  function onEvent(fn) {
    listeners.push(fn);
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  function base64ToUint8(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function downsampleTo16kPcm(floatBuf, inRate) {
    if (!floatBuf || !floatBuf.length) return null;
    const ratio = inRate / 16000;
    const outLen = Math.max(1, Math.floor(floatBuf.length / ratio));
    const pcm = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(floatBuf.length - 1, Math.floor(i * ratio));
      const s = Math.max(-1, Math.min(1, floatBuf[idx]));
      pcm[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return new Uint8Array(pcm.buffer);
  }

  function clearPlaybackQueue() {
    activeSources.forEach((src) => {
      try { src.onended = null; src.stop(0); src.disconnect(); } catch (_) {}
    });
    activeSources = [];
    if (playCtx) nextPlayTime = playCtx.currentTime;
  }

  function queuePcm24k(b64) {
    if (!playCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      playCtx = new Ctx({ sampleRate: 24000 });
    }
    if (playCtx.state === 'suspended') {
      playCtx.resume().catch(() => {});
    }
    const bytes = base64ToUint8(b64);
    // Filter tiny all-zero leading chunks per Gemini Live spec
    if (bytes.length <= 4 && bytes.every((b) => b === 0)) return;
    const sampleCount = Math.floor(bytes.length / 2);
    if (sampleCount <= 0) return;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const buf = playCtx.createBuffer(1, sampleCount, 24000);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      ch[i] = view.getInt16(i * 2, true) / 32768;
    }

    const src = playCtx.createBufferSource();
    src.buffer = buf;
    src.connect(playCtx.destination);
    const startAt = Math.max(playCtx.currentTime + 0.02, nextPlayTime);
    nextPlayTime = startAt + buf.duration;
    activeSources.push(src);
    src.onended = () => {
      activeSources = activeSources.filter((s) => s !== src);
      if (!activeSources.length && connected) emit('live', { speaking: false });
    };
    emit('live', { speaking: true });
    src.start(startAt);
  }

  async function startMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone not supported in this browser.');
    }
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    micCtx = new Ctx();
    if (micCtx.state === 'suspended') await micCtx.resume().catch(() => {});
    micSource = micCtx.createMediaStreamSource(micStream);
    micProc = micCtx.createScriptProcessor(4096, 1, 1);
    micProc.onaudioprocess = (ev) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const input = ev.inputBuffer.getChannelData(0);
      if (ws.bufferedAmount > 65536) return;
      const pcmBytes = downsampleTo16kPcm(input, micCtx.sampleRate);
      if (!pcmBytes) return;
      ws.send(JSON.stringify({
        realtimeInput: {
          audio: {
            data: bytesToBase64(pcmBytes),
            mimeType: 'audio/pcm;rate=16000'
          }
        }
      }));
    };
    micSource.connect(micProc);
    micProc.connect(micCtx.destination);
  }

  function stopMic() {
    if (micProc) {
      try { micProc.onaudioprocess = null; micProc.disconnect(); } catch (_) {}
      micProc = null;
    }
    if (micSource) {
      try { micSource.disconnect(); } catch (_) {}
      micSource = null;
    }
    if (micStream) {
      try { micStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      micStream = null;
    }
    if (micCtx) {
      try { micCtx.close(); } catch (_) {}
      micCtx = null;
    }
  }

  async function connect(options = {}) {
    const VC = root.VoiceCoach;
    const apiKey = VC?.getApiKey?.() || '';
    if (!apiKey) throw new Error('Connect your Gemini API key in Settings first.');
    if (VC?.isQuotaPaused?.()) {
      throw new Error(`Quota paused ${VC.getQuotaWaitSec()}s to save your key limit. Stockfish 19 & text coaching are still live!`);
    }
    disconnect();

    emit('connecting');
    modelTextBuf = '';
    userTextBuf = '';

    // Unlock playback context directly inside user gesture
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && !playCtx) {
      try { playCtx = new Ctx({ sampleRate: 24000 }); } catch (_) { playCtx = new Ctx(); }
    }
    if (playCtx && playCtx.state === 'suspended') {
      await playCtx.resume().catch(() => {});
    }

    const persona = VC?.getPersona?.() || { name: 'Coach Leo', voice: 'Puck', promptTone: 'calm grandmaster mentor' };
    const memory = options.memoryBrief || '';
    const sysPrompt = `You are ${persona.name}, a real human chess coach sitting right beside the student during a live mobile game.
Personality: ${persona.promptTone}.
${memory ? `Memory of this student: ${memory}` : ''}
Rules:
- Talk naturally like a real human friend — contractions, warm voice, short punchy responses (1–2 sentences max unless asked for more).
- Smart silence: NEVER spam generic praise on boring routine moves. Focus on threats, blunders, rushing, mentality, and plans.
- Never spoil exact engine move sequences unless teaching a mistake after it happened. Train the student's OWN mind with sharp questions.
- Say chess moves smoothly in spoken English ("knight to f3", not "Nf3").`;

    await startMic();

    return new Promise((resolve, reject) => {
      let settled = false;
      const socket = new WebSocket(`${WS_BASE}?key=${encodeURIComponent(apiKey)}`);
      ws = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({
          setup: {
            model: MODEL,
            generationConfig: {
              responseModalities: ['AUDIO'],
              thinkingConfig: { thinkingLevel: 'LOW' },
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: persona.voice || 'Fola' }
                }
              }
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{ text: sysPrompt }]
            }
          }
        }));
      };

      socket.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (_) { return; }

        if (msg.setupComplete && !settled) {
          settled = true;
          emit('live', { speaking: false });
          if (options.initialGreeting) {
            sendText(options.initialGreeting);
          }
          resolve(true);
          return;
        }

        const sc = msg.serverContent;
        if (!sc) return;

        if (sc.interrupted) {
          clearPlaybackQueue();
          modelTextBuf = '';
          emit('live', { speaking: false, interrupted: true });
        }
        if (sc.modelTurn?.parts) {
          for (const part of sc.modelTurn.parts) {
            if (part.inlineData?.data) {
              queuePcm24k(part.inlineData.data);
            }
          }
        }
        if (sc.outputTranscription?.text) {
          modelTextBuf += sc.outputTranscription.text;
          emit('live', { transcript: modelTextBuf.trim(), source: 'model' });
        }
        if (sc.inputTranscription?.text) {
          userTextBuf = sc.inputTranscription.text;
          emit('live', { transcript: userTextBuf.trim(), source: 'user' });
        }
        if (sc.turnComplete || sc.interactionStatus === 'IDLE') {
          modelTextBuf = '';
        }
      };

      socket.onerror = () => {
        if (!settled) {
          settled = true;
          disconnect();
          reject(new Error('Live voice connection failed — using standard voice fallback.'));
        }
      };

      socket.onclose = (ev) => {
        const wasLive = connected;
        ws = null;
        stopMic();
        clearPlaybackQueue();
        const reasonStr = String(ev.reason || '');
        const hitQuota = /quota|rate limit|resource_exhausted|429/i.test(reasonStr) || ev.code === 1011;
        if (hitQuota) VC?.tripQuotaCooldown?.(30);
        if (!settled) {
          settled = true;
          const msg = hitQuota
            ? 'Gemini Live quota reached — pausing voice 30s. Text & Stockfish 19 stay active!'
            : `Live voice closed (${ev.code}).`;
          emit('error', { message: msg });
          reject(new Error(msg));
        } else if (wasLive) {
          emit(hitQuota ? 'error' : 'off', hitQuota ? { message: 'Live quota hit — paused 30s.' } : {});
        }
      };
    });
  }

  function sendText(text) {
    if (!ws || ws.readyState !== WebSocket.OPEN || !text) return false;
    ws.send(JSON.stringify({ realtimeInput: { text } }));
    return true;
  }

  function disconnect() {
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    stopMic();
    clearPlaybackQueue();
    emit('off');
  }

  root.LiveVoice = {
    MODEL,
    connect,
    disconnect,
    sendText,
    onEvent,
    isConnected: () => connected,
    getStatus: () => status
  };
})(typeof window !== 'undefined' ? window : self);
