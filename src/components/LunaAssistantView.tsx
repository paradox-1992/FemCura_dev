import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  History,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Plus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { apiUrl } from '../lib/apiBase';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import type { CyclePhaseInfo, LunaMessage, PregnancyStageInfo, UserProfile } from '../types';

interface LunaAssistantViewProps {
  profile: UserProfile;
  cyclePhase: CyclePhaseInfo;
  pregnancy: PregnancyStageInfo;
  contextSummary: string;
  messages: LunaMessage[];
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  onBack?: () => void;
  onSaveTurn: (userMsg: LunaMessage, assistantMsg: LunaMessage) => Promise<void>;
}

interface HighlightPrompt {
  prefix: string;
  highlight: string;
  suffix: string;
  full: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function LunaAssistantView({
  profile,
  cyclePhase,
  pregnancy,
  contextSummary,
  messages,
  initialPrompt,
  onConsumeInitialPrompt,
  onBack,
  onSaveTurn,
}: LunaAssistantViewProps) {
  const [input, setInput] = useState('');
  const [streamingText, setStreamingText] = useState('');
  const [pendingUserText, setPendingUserText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [sessionStartIndex, setSessionStartIndex] = useState<number>(() => messages.length);
  const [isListening, setIsListening] = useState(false);

  // Designer Voice Call Mode state (Matching NutritionChatInsights.kt VoiceCallScreen)
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceSpeaker, setVoiceSpeaker] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceLastReply, setVoiceLastReply] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const stageLabel =
    profile.trackingMode === 'pregnancy'
      ? `Pregnancy · Week ${pregnancy.gestationalWeek}`
      : `${cyclePhase.shortName} · Day ${cyclePhase.dayInCycle}`;

  const starterPrompts: HighlightPrompt[] =
    profile.trackingMode === 'pregnancy'
      ? [
          {
            prefix: 'What dinner ideas boost iron and ',
            highlight: `folate for Week ${pregnancy.gestationalWeek}`,
            suffix: '?',
            full: `What dinner ideas boost iron and folate for Week ${pregnancy.gestationalWeek}?`,
          },
          {
            prefix: 'How can I manage evening fatigue and ',
            highlight: 'stay hydrated today',
            suffix: '?',
            full: 'How can I manage evening fatigue and stay hydrated today?',
          },
          {
            prefix: 'Which gentle prenatal stretches feel ',
            highlight: 'best in this trimester',
            suffix: '?',
            full: 'Which gentle prenatal stretches feel best in this trimester?',
          },
        ]
      : [
          {
            prefix: 'Is it normal to feel happier and more ',
            highlight: 'confident this week',
            suffix: '?',
            full: 'Is it normal to feel happier and more confident this week?',
          },
          {
            prefix: 'Why do I feel more energetic after ',
            highlight: 'my period ends',
            suffix: '?',
            full: 'Why do I feel more energetic after my period ends?',
          },
          {
            prefix: 'What foods help balance hormones and ',
            highlight: 'boost energy now',
            suffix: '?',
            full: 'What foods help balance hormones and boost energy now?',
          },
        ];

  const activeMessages = messages.slice(sessionStartIndex);

  useEffect(() => {
    if (messages.length < sessionStartIndex) {
      setSessionStartIndex(0);
    }
  }, [messages.length, sessionStartIndex]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const prompt = initialPrompt.trim();
      onConsumeInitialPrompt?.();
      void sendQuestion(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, streamingText, pendingUserText]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakText(text: string) {
    if (!voiceSpeaker || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.slice(0, 600));
      utter.rate = 1.0;
      utter.onstart = () => setVoiceStatus('speaking');
      utter.onend = () => setVoiceStatus('idle');
      utter.onerror = () => setVoiceStatus('idle');
      window.speechSynthesis.speak(utter);
    } catch {
      setVoiceStatus('idle');
    }
  }

  function startSpeechCapture(forVoiceCall: boolean) {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      const msg = 'Voice input is not supported in this browser. Type your question below.';
      if (forVoiceCall) {
        setVoiceLastReply(msg);
      } else {
        setErrorText(msg);
      }
      return;
    }

    setErrorText('');
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        if (forVoiceCall) {
          setVoiceTranscript(transcript);
          void sendQuestion(transcript, true);
        } else {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      if (forVoiceCall) setVoiceStatus('idle');
    };
    rec.onend = () => {
      setIsListening(false);
      if (forVoiceCall && voiceStatus === 'listening') setVoiceStatus('idle');
    };
    recognitionRef.current = rec;
    setIsListening(true);
    if (forVoiceCall) setVoiceStatus('listening');
    rec.start();
  }

  function toggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    startSpeechCapture(false);
  }

  async function sendQuestion(questionText: string, fromVoiceCall = false) {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    setIsSending(true);
    setErrorText('');
    setInput('');
    setPendingUserText(trimmed);
    setStreamingText('');
    if (fromVoiceCall) {
      setVoiceStatus('thinking');
      setVoiceLastReply('');
    }

    try {
      const response = await fetch(apiUrl('/api/luna/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          contextSummary,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Aria could not respond right now.');
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream')) {
        throw new Error(
          'Aria could not reach the FemCura AI server. If you are running an APK, publish the app and set VITE_API_BASE_URL before building.',
        );
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullReply = '';

      const processChunk = (chunk: string) => {
        const line = chunk.trim();
        if (!line.startsWith('data:')) return;
        const payloadStr = line.slice(5).trim();
        if (!payloadStr) return;
        const parsed = JSON.parse(payloadStr) as {
          delta?: string;
          done?: boolean;
          error?: string;
        };
        if (parsed.error) {
          throw new Error(parsed.error);
        }
        if (parsed.delta) {
          fullReply += parsed.delta;
          setStreamingText(fullReply);
          if (fromVoiceCall) setVoiceLastReply(fullReply);
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          processChunk(chunk);
        }
      }
      if (buffer.trim()) {
        processChunk(buffer);
      }

      const finalText = fullReply.trim();
      if (!finalText) {
        throw new Error('Aria did not receive a reply. Please try sending your message again.');
      }
      const now = Date.now();
      const userMsg: LunaMessage = {
        id: `msg_${now}_u`,
        userId: profile.userId,
        role: 'user',
        content: trimmed,
        phaseContext: stageLabel,
        createdAtMs: now,
      };
      const assistantMsg: LunaMessage = {
        id: `msg_${now + 1}_a`,
        userId: profile.userId,
        role: 'assistant',
        content: finalText,
        phaseContext: stageLabel,
        createdAtMs: now + 1,
      };

      setPendingUserText('');
      setStreamingText('');
      await onSaveTurn(userMsg, assistantMsg);

      if (fromVoiceCall) {
        setVoiceLastReply(finalText);
        if (voiceSpeaker) {
          speakText(finalText);
        } else {
          setVoiceStatus('idle');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Aria.';
      setErrorText(msg);
      if (fromVoiceCall) {
        setVoiceLastReply(msg);
        setVoiceStatus('idle');
      }
      setPendingUserText('');
      setStreamingText('');
    } finally {
      setIsSending(false);
    }
  }

  function closeVoiceCall() {
    recognitionRef.current?.stop();
    setIsListening(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceStatus('idle');
    setVoiceCallOpen(false);
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col min-h-[calc(100dvh-146px)] lg:min-h-[calc(100dvh-110px)] relative">
      {/* Designer Aria Header (Matching NutritionChatInsights.kt) */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--fc-border)]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="lg:hidden min-h-[40px] min-w-[40px] -ml-1.5 flex items-center justify-center text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] rounded-full cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <img
            src={FEMCURA_MEDIA.ariaPortrait}
            alt="Aria"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-[#8357E8]/35 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display text-xl text-[var(--fc-text)] leading-tight truncate">
              Aria
            </h1>
            <p className="text-[11px] font-medium text-[var(--fc-text-secondary)] truncate">
              your FemCura companion · {stageLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeMessages.length > 0 && (
            <button
              type="button"
              onClick={() => setSessionStartIndex(messages.length)}
              aria-label="Start new conversation"
              className="min-h-[38px] px-3 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            aria-label="Conversation history"
            className="w-10 h-10 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] flex items-center justify-center cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setVoiceTranscript('');
              setVoiceLastReply('');
              setVoiceStatus('idle');
              setVoiceCallOpen(true);
            }}
            aria-label="Start voice call with Aria"
            className="w-10 h-10 rounded-full fc-gradient text-white shadow-md shadow-[#8357E8]/25 hover:opacity-95 flex items-center justify-center cursor-pointer"
          >
            <PhoneCall className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="flex-1 overflow-y-auto py-5 space-y-4">
        {activeMessages.length === 0 && !pendingUserText ? (
          <div className="flex flex-col items-center text-center pt-3 sm:pt-6 space-y-6">
            {/* Iridescent Aria Orb Portrait */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full fc-aria-orb fc-orb-animate p-1 flex items-center justify-center">
                <img
                  src={FEMCURA_MEDIA.ariaPortrait}
                  alt="Aria AI Companion"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-2 max-w-md px-2">
              <div className="text-sm font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                Hi {profile.displayName}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--fc-text)] leading-snug">
                I’m Aria, your personalized FemCura companion.
              </h2>
              <p className="text-sm text-[var(--fc-text-secondary)]">
                Ask about your cycle, pregnancy milestones, symptoms, or nutrition.
              </p>
            </div>

            {/* 3 Clean Prompt Cards */}
            <div className="w-full max-w-lg space-y-2.5 pt-1">
              {starterPrompts.map((item) => (
                <button
                  key={item.full}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendQuestion(item.full)}
                  className="w-full text-left px-4 py-3.5 min-h-[54px] fc-card hover:border-[#8357E8]/55 text-sm text-[var(--fc-text)] leading-snug transition-colors cursor-pointer"
                >
                  {item.prefix}
                  <span className="fc-gradient-text font-bold">{item.highlight}</span>
                  {item.suffix}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-[var(--fc-text-secondary)] max-w-sm leading-relaxed pt-1">
              Educational wellness guidance tailored to your logged cycle and nutrition—not a substitute for clinical medical care.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[82%] rounded-[20px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'fc-gradient text-white shadow-sm'
                      : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)]'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-[11px] text-[var(--fc-text-secondary)] mt-1 px-1">
                  {msg.role === 'user' ? 'You' : 'Aria'} · {msg.phaseContext}
                </span>
              </div>
            ))}

            {pendingUserText && (
              <div className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed fc-gradient text-white">
                  {pendingUserText}
                </div>
                <span className="text-[11px] text-[var(--fc-text-secondary)] mt-1 px-1">
                  You · {stageLabel}
                </span>
              </div>
            )}

            {isSending && (
              <div className="flex flex-col items-start">
                <div className="max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] whitespace-pre-wrap">
                  {streamingText || (
                    <span className="inline-flex items-center gap-2 text-[#8357E8] dark:text-[#C4B5FD]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Aria is preparing your guidance...
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {errorText && (
          <div className="text-xs text-[#E63946] bg-[#E63946]/10 border border-[#E63946]/30 rounded-2xl px-4 py-3">
            {errorText}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Bottom Rounded Pill Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="pt-2 pb-1 flex items-center gap-2 sticky bottom-0 bg-[var(--fc-bg)]"
      >
        <div className="flex-1 flex items-center bg-[var(--fc-surface)] border border-[var(--fc-border)] focus-within:border-[#8357E8] rounded-full pl-4 pr-1.5 min-h-[52px] shadow-xs">
          <input
            type="text"
            maxLength={2000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Aria anything..."
            className="flex-1 bg-transparent text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)] focus:outline-none min-w-0"
          />
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={isListening ? 'Stop voice input' : 'Voice input'}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isListening
                ? 'fc-gradient text-white'
                : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={isSending || !input.trim()}
          aria-label="Send message to Aria"
          className="w-[52px] h-[52px] flex items-center justify-center rounded-full fc-gradient hover:opacity-95 disabled:opacity-40 text-white transition-opacity shrink-0 shadow-md shadow-[#8357E8]/25 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      </form>
      {(activeMessages.length > 0 || pendingUserText) && (
        <p className="text-[10px] text-[var(--fc-text-secondary)] text-center pt-1 pb-0.5 leading-snug">
          Aria provides educational wellness information only and is not a substitute for professional medical advice.
        </p>
      )}

      {/* Designer Voice Call Screen Overlay (Matching NutritionChatInsights.kt) */}
      {voiceCallOpen && (
        <div className="fixed inset-0 z-[70] bg-[var(--fc-bg)] flex flex-col items-center justify-between px-6 pt-[calc(24px+var(--fc-safe-top))] pb-[calc(32px+var(--fc-safe-bottom))]">
          <div className="w-full max-w-md flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#8357E8] dark:text-[#C4B5FD]">
                Voice Companion
              </div>
              <div className="font-display text-2xl text-[var(--fc-text)]">Aria</div>
            </div>
            <button
              type="button"
              onClick={closeVoiceCall}
              aria-label="Close voice call"
              className="w-10 h-10 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center space-y-6 max-w-md w-full">
            <button
              type="button"
              disabled={voiceMuted || voiceStatus === 'thinking'}
              onClick={() => {
                if (isListening) {
                  recognitionRef.current?.stop();
                  setIsListening(false);
                  setVoiceStatus('idle');
                } else {
                  startSpeechCapture(true);
                }
              }}
              aria-label="Tap orb to speak with Aria"
              className={`w-48 h-48 sm:w-56 sm:h-56 rounded-full fc-aria-orb p-2 flex items-center justify-center transition-transform cursor-pointer ${
                voiceStatus === 'listening' || voiceStatus === 'speaking'
                  ? 'scale-105 fc-orb-animate'
                  : 'hover:scale-[1.02]'
              }`}
            >
              <img
                src={FEMCURA_MEDIA.ariaPortrait}
                alt="Aria voice orb"
                className="w-full h-full rounded-full object-cover opacity-95"
              />
            </button>

            <div className="space-y-2 min-h-[96px]">
              <div className="text-sm font-bold text-[#8357E8] dark:text-[#C4B5FD]">
                {voiceStatus === 'listening'
                  ? 'Listening...'
                  : voiceStatus === 'thinking'
                    ? 'Aria is thinking...'
                    : voiceStatus === 'speaking'
                      ? 'Aria is speaking...'
                      : voiceMuted
                        ? 'Microphone muted'
                        : 'Tap the orb to speak with Aria'}
              </div>
              {voiceTranscript && (
                <p className="text-xs text-[var(--fc-text-secondary)] italic">
                  “{voiceTranscript}”
                </p>
              )}
              {voiceLastReply && (
                <p className="text-sm text-[var(--fc-text)] leading-relaxed line-clamp-4">
                  {voiceLastReply}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 pb-4">
            <button
              type="button"
              onClick={() => {
                if (!voiceMuted && isListening) {
                  recognitionRef.current?.stop();
                  setIsListening(false);
                  setVoiceStatus('idle');
                }
                setVoiceMuted((m) => !m);
              }}
              aria-label={voiceMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-14 h-14 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                voiceMuted
                  ? 'bg-[#E63946]/15 border-[#E63946]/40 text-[#E63946]'
                  : 'bg-[var(--fc-surface)] border-[var(--fc-border)] text-[var(--fc-text)]'
              }`}
            >
              {voiceMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={closeVoiceCall}
              aria-label="End voice call"
              className="w-16 h-16 rounded-full bg-[#E63946] hover:bg-[#D12B38] text-white shadow-lg shadow-[#E63946]/35 flex items-center justify-center cursor-pointer"
            >
              <PhoneOff className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (voiceSpeaker && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setVoiceSpeaker((s) => !s);
              }}
              aria-label={voiceSpeaker ? 'Mute speaker' : 'Unmute speaker'}
              className={`w-14 h-14 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                !voiceSpeaker
                  ? 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                  : 'bg-[var(--fc-surface)] border-[var(--fc-border)] text-[var(--fc-text)]'
              }`}
            >
              {voiceSpeaker ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}

      {/* Saved History Modal Sheet */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <div className="w-full sm:max-w-md max-h-[80dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-[var(--fc-border)] flex items-center justify-between">
              <h3 className="font-display text-xl text-[var(--fc-text)]">Conversation History</h3>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                aria-label="Close history"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-sm text-[var(--fc-text-secondary)] text-center py-8">
                  No past conversations saved yet. Ask Aria your first question!
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionStartIndex(0);
                      setShowHistory(false);
                    }}
                    className="w-full min-h-[44px] rounded-full fc-btn-secondary text-xs font-semibold cursor-pointer"
                  >
                    Load All {messages.length} Saved Messages
                  </button>
                  {messages
                    .filter((m) => m.role === 'user')
                    .slice()
                    .reverse()
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const idx = messages.findIndex((item) => item.id === m.id);
                          setSessionStartIndex(idx >= 0 ? idx : 0);
                          setShowHistory(false);
                        }}
                        className="w-full text-left p-3.5 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8]/50 space-y-1 cursor-pointer"
                      >
                        <div className="text-[11px] font-semibold text-[#C44B8F]">
                          {m.phaseContext}
                        </div>
                        <div className="text-xs font-semibold text-[var(--fc-text)] line-clamp-2">
                          {m.content}
                        </div>
                      </button>
                    ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
