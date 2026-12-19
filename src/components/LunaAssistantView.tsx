import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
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
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  loadSavedConversationId,
  saveConversationId,
  sendPeriodChat,
} from '../lib/periodBackendApi';
import { useBackHandler } from '../lib/backHandler';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import type { CyclePhaseInfo, LunaMessage, PregnancyStageInfo, UserProfile } from '../types';

interface LunaAssistantViewProps {
  profile: UserProfile;
  displayName?: string;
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

interface BrowserSpeechRecognitionEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b_${keyIdx++}`} className="font-semibold text-[var(--fc-text)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`c_${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-[var(--fc-surface-muted)] font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`i_${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function FormattedAssistantMessage({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;
  let blockKey = 0;

  const flushList = () => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol key={`ol_${blockKey++}`} className="list-decimal pl-5 space-y-1 my-1.5">
          {listItems.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>,
      );
    } else {
      blocks.push(
        <ul key={`ul_${blockKey++}`} className="list-disc pl-5 space-y-1 my-1.5">
          {listItems.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>,
      );
    }
    listItems = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushList();
      blocks.push(
        <p key={`h_${blockKey++}`} className="font-semibold text-[var(--fc-text)] pt-1.5 pb-0.5">
          {renderInlineMarkdown(headingMatch[2])}
        </p>,
      );
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      if (listItems && listItems.ordered) flushList();
      if (!listItems) listItems = { ordered: false, items: [] };
      listItems.items.push(bulletMatch[1]);
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      if (listItems && !listItems.ordered) flushList();
      if (!listItems) listItems = { ordered: true, items: [] };
      listItems.items.push(orderedMatch[1]);
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p_${blockKey++}`} className="leading-relaxed my-1 first:mt-0 last:mb-0">
        {renderInlineMarkdown(trimmed)}
      </p>,
    );
  }

  flushList();

  return <Fragment>{blocks}</Fragment>;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function LunaAssistantView({
  profile,
  displayName,
  cyclePhase,
  pregnancy,
  messages,
  initialPrompt,
  onConsumeInitialPrompt,
  onBack,
  onSaveTurn,
}: LunaAssistantViewProps) {
  const [input, setInput] = useState('');
  const [pendingUserText, setPendingUserText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(() =>
    loadSavedConversationId(),
  );
  const [rateLimitRemainingSec, setRateLimitRemainingSec] = useState(0);
  const [retryableQuestion, setRetryableQuestion] = useState<string | null>(null);
  const [retryableWasExpired, setRetryableWasExpired] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  // Start at 0 so returning to Chat tab preserves the visible ongoing conversation
  const [sessionStartIndex, setSessionStartIndex] = useState<number>(0);
  const [isListening, setIsListening] = useState(false);

  // Track live visualViewport height so mobile virtual keyboards never hide chat or composer
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Designer Voice Call Mode state
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceSpeaker, setVoiceSpeaker] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>(
    'idle',
  );
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceLastReply, setVoiceLastReply] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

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

  // Listen to VisualViewport changes on mobile (Android WebView, Chrome, Safari)
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    let maxHeight = Math.max(window.innerHeight, Math.round(vv.height));
    const syncViewport = () => {
      const h = Math.round(vv.height);
      const innerH = window.innerHeight;
      if (innerH > maxHeight) maxHeight = innerH;
      if (h > maxHeight) maxHeight = h;
      setViewportHeight(h);
      const isKb = maxHeight - h > 110;
      setKeyboardOpen(isKb);
      if (isKb) {
        // Keep viewport pinned to top so iOS/Android doesn't scroll header out of view
        window.scrollTo(0, 0);
        window.setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 80);
      }
    };

    const handleOrientation = () => {
      window.setTimeout(() => {
        maxHeight = Math.max(window.innerHeight, Math.round(vv.height));
        syncViewport();
      }, 220);
    };

    syncViewport();
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
    window.addEventListener('orientationchange', handleOrientation);
    return () => {
      vv.removeEventListener('resize', syncViewport);
      vv.removeEventListener('scroll', syncViewport);
      window.removeEventListener('orientationchange', handleOrientation);
    };
  }, []);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const prompt = initialPrompt.trim();
      onConsumeInitialPrompt?.();
      void sendQuestion(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, isSending, pendingUserText, errorText]);

  useEffect(() => {
    if (rateLimitRemainingSec <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitRemainingSec]);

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
      const plain = text.replace(/[*#`]/g, '').slice(0, 600);
      const utter = new SpeechSynthesisUtterance(plain);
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
      const msg =
        'Voice recognition is unavailable in this mobile view or browser. Please type your message below.';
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
    rec.onerror = (event) => {
      setIsListening(false);
      if (forVoiceCall) setVoiceStatus('idle');
      const code = event?.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        const msg = 'Microphone access was blocked. Allow microphone permission or type below.';
        if (forVoiceCall) setVoiceLastReply(msg);
        else setErrorText(msg);
      } else if (code === 'no-speech') {
        const msg = 'No speech detected. Tap the microphone and try again.';
        if (forVoiceCall) setVoiceLastReply(msg);
        else setErrorText(msg);
      } else if (code && code !== 'aborted') {
        const msg = 'Could not capture voice right now. Please type your question below.';
        if (forVoiceCall) setVoiceLastReply(msg);
        else setErrorText(msg);
      }
    };
    rec.onend = () => {
      setIsListening(false);
      if (forVoiceCall) {
        setVoiceStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      }
    };
    recognitionRef.current = rec;
    try {
      setIsListening(true);
      if (forVoiceCall) setVoiceStatus('listening');
      rec.start();
    } catch {
      setIsListening(false);
      if (forVoiceCall) {
        setVoiceStatus('idle');
        setVoiceLastReply('Voice capture could not start on this device. Please type below.');
      } else {
        setErrorText('Voice capture could not start on this device. Please type below.');
      }
    }
  }

  function toggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    startSpeechCapture(false);
  }

  function handleStartNewChat() {
    setSessionStartIndex(messages.length);
    setConversationId(null);
    saveConversationId(null);
    setErrorText('');
    setRetryableQuestion(null);
    setRetryableWasExpired(false);
  }

  async function sendQuestion(
    questionText: string,
    fromVoiceCall = false,
    forceFreshConversation = false,
  ) {
    const trimmed = questionText.trim();
    if (!trimmed || isSending || rateLimitRemainingSec > 0) return;

    setIsSending(true);
    setErrorText('');
    setRetryableQuestion(null);
    setRetryableWasExpired(false);
    setInput('');
    setPendingUserText(trimmed);
    if (fromVoiceCall) {
      setVoiceStatus('thinking');
      setVoiceLastReply('');
    }

    try {
      const result = await sendPeriodChat(
        trimmed,
        forceFreshConversation ? null : conversationId,
      );

      if (result.ok) {
        if (result.conversationId) {
          setConversationId(result.conversationId);
          saveConversationId(result.conversationId);
        }

        const finalText = result.reply.trim();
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
          id: result.messageId || `msg_${now + 1}_a`,
          userId: profile.userId,
          role: 'assistant',
          content: finalText,
          phaseContext: stageLabel,
          createdAtMs: now + 1,
        };

        setPendingUserText('');
        setIsSending(false);
        void Promise.resolve(onSaveTurn(userMsg, assistantMsg)).catch((saveErr) => {
          console.warn('Failed to persist Aria chat turn:', saveErr);
        });

        if (fromVoiceCall) {
          setVoiceLastReply(finalText);
          if (voiceSpeaker) {
            speakText(finalText);
          } else {
            setVoiceStatus('idle');
          }
        }
        return;
      }

      let msg = 'Unable to reach Aria right now.';
      if (result.kind === 'conversation_gone') {
        setConversationId(null);
        saveConversationId(null);
        msg = 'This previous conversation expired. Start a fresh chat to send your message.';
        setRetryableQuestion(trimmed);
        setRetryableWasExpired(true);
      } else if (result.kind === 'rate_limited') {
        setRateLimitRemainingSec(result.retryAfterSeconds);
        msg = `Hourly chat limit reached. You can send another message in ${formatCountdown(result.retryAfterSeconds)}.`;
      } else if (result.kind === 'unavailable') {
        msg = 'Aria is temporarily unavailable. Nothing was lost — please try again.';
        setRetryableQuestion(trimmed);
      } else if (result.kind === 'unauthorized') {
        msg = result.message;
      } else if (result.kind === 'invalid_input') {
        msg = result.message;
      } else if (result.kind === 'offline') {
        msg = 'No internet connection. Check your network and try again.';
        setRetryableQuestion(trimmed);
      } else if (result.kind === 'timeout') {
        msg = 'Aria took too long to reply. Please try again.';
        setRetryableQuestion(trimmed);
      } else {
        msg = `Something went wrong while reaching Aria.${result.requestId ? ` (ref ${result.requestId})` : ''}`;
        setRetryableQuestion(trimmed);
      }

      setErrorText(msg);
      if (fromVoiceCall) {
        setVoiceLastReply(msg);
        setVoiceStatus('idle');
      }
      setPendingUserText('');
    } catch {
      const msg = 'Unable to reach Aria right now. Please try again.';
      setErrorText(msg);
      setRetryableQuestion(trimmed);
      if (fromVoiceCall) {
        setVoiceLastReply(msg);
        setVoiceStatus('idle');
      }
      setPendingUserText('');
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

  useBackHandler(showHistory, () => setShowHistory(false));
  useBackHandler(voiceCallOpen, closeVoiceCall);

  const greetingName = displayName?.trim() ? displayName.trim() : 'there';

  return (
    <div
      className="max-w-3xl w-full mx-auto flex flex-col relative overflow-hidden"
      style={{
        height: viewportHeight
          ? `calc(${viewportHeight}px - var(--fc-safe-top, 0px) - 12px)`
          : 'calc(100dvh - var(--fc-safe-top, 0px) - 16px)',
      }}
    >
      {/* Fixed Aria Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 pb-3 border-b border-[var(--fc-border)] bg-[var(--fc-bg)]">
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
          {(activeMessages.length > 0 || conversationId) && (
            <button
              type="button"
              disabled={isSending}
              onClick={handleStartNewChat}
              aria-label="Start new conversation"
              className="min-h-[38px] px-3 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] disabled:opacity-45 inline-flex items-center gap-1 cursor-pointer"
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

      {/* Independent Scrollable Chat Viewport */}
      <div
        ref={scrollAreaRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 space-y-4 pr-0.5"
      >
        {activeMessages.length === 0 && !pendingUserText ? (
          <div className="flex flex-col items-center text-center pt-2 sm:pt-6 space-y-5">
            {/* Iridescent Aria Orb Portrait */}
            <div className="relative">
              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-full fc-aria-orb fc-orb-animate p-1 flex items-center justify-center">
                <img
                  src={FEMCURA_MEDIA.ariaPortrait}
                  alt="Aria AI Companion"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-2 max-w-md px-2">
              <div className="text-sm font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                Hi {greetingName}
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
                  disabled={isSending || rateLimitRemainingSec > 0}
                  onClick={() => void sendQuestion(item.full)}
                  className="w-full text-left px-4 py-3.5 min-h-[54px] fc-card hover:border-[#8357E8]/55 disabled:opacity-50 text-sm text-[var(--fc-text)] leading-snug transition-colors cursor-pointer"
                >
                  {item.prefix}
                  <span className="fc-gradient-text font-bold">{item.highlight}</span>
                  {item.suffix}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-[var(--fc-text-secondary)] max-w-sm leading-relaxed pt-1">
              General wellness information only, not medical advice. Always consult a healthcare professional for medical concerns.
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
                  className={`max-w-[88%] sm:max-w-[82%] rounded-[20px] px-4 py-3 text-sm leading-relaxed break-words ${
                    msg.role === 'user'
                      ? 'fc-gradient text-white shadow-sm whitespace-pre-wrap'
                      : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)]'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <FormattedAssistantMessage content={msg.content} />
                  ) : (
                    msg.content
                  )}
                </div>
                <span className="text-[11px] text-[var(--fc-text-secondary)] mt-1 px-1">
                  {msg.role === 'user' ? 'You' : 'Aria'} · {msg.phaseContext}
                </span>
              </div>
            ))}

            {pendingUserText && (
              <div className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed fc-gradient text-white whitespace-pre-wrap break-words">
                  {pendingUserText}
                </div>
                <span className="text-[11px] text-[var(--fc-text-secondary)] mt-1 px-1">
                  You · {stageLabel}
                </span>
              </div>
            )}

            {isSending && (
              <div className="flex flex-col items-start">
                <div className="max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] break-words">
                  <span className="inline-flex items-center gap-2 text-[#8357E8] dark:text-[#C4B5FD]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Aria is typing...
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {rateLimitRemainingSec > 0 && (
          <div className="text-xs text-[#D96B38] dark:text-[#FF9E6D] bg-[#FF9E6D]/12 border border-[#FF9E6D]/35 rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
            <span>Hourly chat limit reached. Please wait before sending again.</span>
            <span className="font-mono font-bold tabular-nums shrink-0">
              {formatCountdown(rateLimitRemainingSec)}
            </span>
          </div>
        )}

        {errorText && rateLimitRemainingSec === 0 && (
          <div className="text-xs text-[#E63946] bg-[#E63946]/10 border border-[#E63946]/30 rounded-2xl px-4 py-3 space-y-2.5">
            <p className="leading-relaxed">{errorText}</p>
            {retryableQuestion && (
              <button
                type="button"
                disabled={isSending}
                onClick={() => void sendQuestion(retryableQuestion, false, retryableWasExpired)}
                className="min-h-[34px] px-3.5 rounded-full bg-[#E63946] hover:bg-[#D12B38] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {retryableWasExpired ? 'Start fresh & resend' : 'Try again'}
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} className="h-1" />
      </div>

      {/* Bottom Rounded Pill Composer pinned cleanly above virtual keyboard */}
      <div
        className={`shrink-0 pt-2 bg-[var(--fc-bg)] border-t border-[var(--fc-border)]/50 ${
          keyboardOpen ? 'pb-2' : 'pb-[calc(10px+var(--fc-safe-bottom))] lg:pb-1'
        }`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex items-center gap-2"
        >
          <div className="flex-1 flex items-center bg-[var(--fc-surface)] border border-[var(--fc-border)] focus-within:border-[#8357E8] rounded-full pl-4 pr-1.5 min-h-[50px] shadow-xs">
            <input
              type="text"
              maxLength={2000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                window.setTimeout(() => {
                  bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 120);
              }}
              placeholder="Ask about cycle, pregnancy, or nutrition..."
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
            disabled={isSending || rateLimitRemainingSec > 0 || !input.trim()}
            aria-label="Send message to Aria"
            className="w-[50px] h-[50px] flex items-center justify-center rounded-full fc-gradient hover:opacity-95 disabled:opacity-40 text-white transition-opacity shrink-0 shadow-md shadow-[#8357E8]/25 cursor-pointer"
          >
            {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowUp className="w-5 h-5" />}
          </button>
        </form>
        {input.length > 1700 && (
          <div className="text-[10px] font-mono text-right text-[var(--fc-text-secondary)] pt-1 pr-2">
            {input.length}/2000
          </div>
        )}
        {!keyboardOpen && (activeMessages.length > 0 || pendingUserText) && (
          <p className="text-[10px] text-[var(--fc-text-secondary)] text-center pt-1.5 leading-snug">
            General wellness information only, not medical advice.
          </p>
        )}
      </div>

      {/* Designer Voice Call Screen Overlay */}
      {voiceCallOpen && (
        <div className="fixed inset-0 z-[70] bg-[var(--fc-bg)] flex flex-col items-center justify-between px-6 pt-[calc(24px+var(--fc-safe-top))] pb-[calc(32px+var(--fc-safe-bottom))] fc-page-rise">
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
              disabled={voiceMuted || voiceStatus === 'thinking' || rateLimitRemainingSec > 0}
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
                  {voiceLastReply.replace(/[*#`]/g, '')}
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
        <div
          onClick={() => setShowHistory(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[80dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] flex flex-col overflow-hidden shadow-2xl fc-sheet-up"
          >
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
            <div className="flex-1 overflow-y-auto p-4 pb-[calc(24px+var(--fc-safe-bottom))] space-y-2.5">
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
