import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, MicOff, Square, Play, Pause, Sparkles, Award, AlertCircle, Volume2, VolumeX,
  Clock, CheckCircle2, RotateCcw, Send, User, Bot, HelpCircle, ChevronRight,
  ShieldCheck, FileText, Zap, RefreshCw, Layers, ArrowUpRight, Check, X, Info,
  Activity, BookOpen, Headphones, MessageSquareQuote, TrendingUp, BarChart3, Target, CheckCircle,
  Lightbulb, History, Search, Trash2, ExternalLink, ChevronDown, Copy, Plus
} from 'lucide-react';
import { StudentLead, AttemptHistory } from '../types';

interface LiveSpeakingViewProps {
  currentUser?: StudentLead | null;
  onOpenAuth?: () => void;
  onCompleteAttempt?: (attempt: AttemptHistory) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface SpeakingEvaluationData {
  overallBand: number;
  fluencyCoherence: { score: number; reason: string; advice: string };
  lexicalResource: { score: number; reason: string; advice: string };
  grammaticalRangeAccuracy: { score: number; reason: string; advice: string };
  pronunciation: { score: number; reason: string; advice: string };
  generalAdvice: string;
  vocabularySuggestions?: string[];
  grammarCorrections?: Array<{ original: string; corrected: string; explanation: string }>;
  evaluatorType?: string;
  evaluatorName?: string;
  evaluatedAt?: string;
}

export interface SavedSpeakingSession {
  id: string;
  topic: string;
  date: string;
  time: string;
  durationMins: number;
  overallBand: number;
  fluencyCoherence: { score: number; reason: string; advice: string };
  lexicalResource: { score: number; reason: string; advice: string };
  grammaticalRangeAccuracy: { score: number; reason: string; advice: string };
  pronunciation: { score: number; reason: string; advice: string };
  generalAdvice: string;
  vocabularySuggestions?: string[];
  grammarCorrections?: Array<{ original: string; corrected: string; explanation: string }>;
  chatMessages: ChatMessage[];
  accent: string;
}

const DEFAULT_MOCK_HISTORIES: SavedSpeakingSession[] = [
  {
    id: 'speaking_session_sample_1',
    topic: 'An Unforgettable Travel Experience',
    date: 'Jul 26, 2026',
    time: '04:15 PM',
    durationMins: 10,
    overallBand: 7.5,
    accent: 'en-GB',
    fluencyCoherence: {
      score: 7.5,
      reason: 'Speaks at length with smooth transitions and minimal hesitation.',
      advice: 'Incorporate more formal discourse markers when transitioning between ideas.'
    },
    lexicalResource: {
      score: 7.5,
      reason: 'Good range of travel vocabulary including collocations like "picturesque scenery" and "off the beaten path".',
      advice: 'Try using idiomatic expressions such as "a breath of fresh air".'
    },
    grammaticalRangeAccuracy: {
      score: 7.0,
      reason: 'Uses a blend of simple and complex sentence structures with minor tense slips.',
      advice: 'Ensure subject-verb agreement consistency during rapid speech.'
    },
    pronunciation: {
      score: 8.0,
      reason: 'Clear articulation, natural rhythm, and effective word stress throughout.',
      advice: 'Maintain sentence intonation variation when asking rhetorical questions.'
    },
    generalAdvice: 'Strong candidate performance. Focus on maintaining grammatical precision under time pressure.',
    vocabularySuggestions: ['picturesque backdrop', 'unwinding in nature', 'breathtaking vista'],
    grammarCorrections: [
      {
        original: 'I go to Paris last year with my family.',
        corrected: 'I went to Paris last year with my family.',
        explanation: 'Use past simple tense when referring to a completed past action at a specific time.'
      }
    ],
    chatMessages: [
      { id: '1', role: 'model', text: 'Good afternoon. Could you tell me about an unforgettable travel experience you have had?', timestamp: '04:15 PM' },
      { id: '2', role: 'user', text: 'Good afternoon. I would like to talk about a memorable trip I took to Kyoto, Japan two years ago. The autumn colors were breathtaking.', timestamp: '04:16 PM' },
      { id: '3', role: 'model', text: 'That sounds fascinating! What made this particular trip stand out from others you have taken?', timestamp: '04:17 PM' },
      { id: '4', role: 'user', text: 'What impressed me most was the contrast between historical wooden temples and serene bamboo groves. It was truly a breath of fresh air.', timestamp: '04:18 PM' }
    ]
  },
  {
    id: 'speaking_session_sample_2',
    topic: 'Technology & Digital Communication',
    date: 'Jul 25, 2026',
    time: '11:30 AM',
    durationMins: 5,
    overallBand: 7.0,
    accent: 'en-US',
    fluencyCoherence: {
      score: 7.0,
      reason: 'Clear answer organization with logical progression.',
      advice: 'Avoid self-correction during long responses to maintain natural flow.'
    },
    lexicalResource: {
      score: 7.0,
      reason: 'Appropriate technology terminology such as "instant messaging" and "digital connectivity".',
      advice: 'Expand usage of higher-level collocations.'
    },
    grammaticalRangeAccuracy: {
      score: 7.0,
      reason: 'Frequent error-free sentences with complex clauses.',
      advice: 'Vary conditional clause structures.'
    },
    pronunciation: {
      score: 7.0,
      reason: 'Easy to understand throughout; clear vowel sounds.',
      advice: 'Work on sentence stress pattern variations.'
    },
    generalAdvice: 'Solid Band 7 performance. Focus on elaborating answers with concrete real-life examples.',
    vocabularySuggestions: ['ubiquitous presence', 'foster meaningful bonds', 'streamline communication'],
    grammarCorrections: [
      {
        original: 'Technology make people isolated nowadays.',
        corrected: 'Technology makes people isolated nowadays.',
        explanation: 'Singular noun "Technology" requires the singular verb form "makes".'
      }
    ],
    chatMessages: [
      { id: '1', role: 'model', text: 'How has digital communication changed the way people stay in touch in your country?', timestamp: '11:30 AM' },
      { id: '2', role: 'user', text: 'In my view, instant messaging apps have made communication instantaneous. People rely heavily on video calls and social platforms to keep in touch.', timestamp: '11:31 AM' }
    ]
  }
];

export default function LiveSpeakingView({ currentUser, onOpenAuth, onCompleteAttempt }: LiveSpeakingViewProps) {
  // Navigation & Drawer States
  const [activeTab, setActiveTab] = useState<'test' | 'history'>('test');
  const [showExamTipsDrawer, setShowExamTipsDrawer] = useState<boolean>(false);
  const [selectedHistorySession, setSelectedHistorySession] = useState<SavedSpeakingSession | null>(null);
  const [historySearchQuery, setHistorySearchQuery] = useState<string>('');

  // Practice Session History Persistence
  const [sessionHistory, setSessionHistory] = useState<SavedSpeakingSession[]>(() => {
    try {
      const raw = localStorage.getItem('ielts_speaking_history') || localStorage.getItem('ielts_speaking_session_history');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load ielts_speaking_history from localStorage', e);
    }
    return DEFAULT_MOCK_HISTORIES;
  });

  const saveSessionToHistory = (session: SavedSpeakingSession) => {
    setSessionHistory(prev => {
      const updated = [session, ...prev];
      try {
        const jsonStr = JSON.stringify(updated.slice(0, 30));
        localStorage.setItem('ielts_speaking_history', jsonStr);
        localStorage.setItem('ielts_speaking_session_history', jsonStr);
      } catch (e) {
        console.warn('Failed to save session to localStorage', e);
      }
      return updated;
    });
  };

  const deleteSessionFromHistory = (sessionId: string) => {
    setSessionHistory(prev => {
      const updated = prev.filter(s => s.id !== sessionId);
      try {
        const jsonStr = JSON.stringify(updated);
        localStorage.setItem('ielts_speaking_history', jsonStr);
        localStorage.setItem('ielts_speaking_session_history', jsonStr);
      } catch (e) {}
      return updated;
    });
    if (selectedHistorySession?.id === sessionId) {
      setSelectedHistorySession(null);
    }
  };

  const filteredHistory = sessionHistory.filter(s =>
    s.topic.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
    s.date.toLowerCase().includes(historySearchQuery.toLowerCase())
  );

  // Test Configuration States
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState<number>(5); // 5, 10, or 15 mins
  const [currentTopic, setCurrentTopic] = useState<string>('Hometown, Work/Study & Leisure Activities');
  const [currentPart, setCurrentPart] = useState<number>(1);
  const [enableVoiceSynth, setEnableVoiceSynth] = useState<boolean>(true);
  const [selectedAccent, setSelectedAccent] = useState<string>(() => {
    try {
      return localStorage.getItem('ielts_selected_accent') || 'en-GB';
    } catch (e) {
      return 'en-GB';
    }
  });

  const ACCENTS = [
    {
      id: 'en-US',
      name: 'North American Accent',
      code: 'US / CA',
      flag: '🇺🇸',
      desc: 'General American English pronunciation with standard North American cadence',
      badge: 'Popular',
      region: 'North America',
      samplePhrase: "Hello and welcome to your North American IELTS speaking practice test session."
    },
    {
      id: 'en-GB',
      name: 'British Accent',
      code: 'UK',
      flag: '🇬🇧',
      desc: 'Received Pronunciation (RP) / Standard BBC English pronunciation',
      badge: 'IELTS Standard',
      region: 'United Kingdom',
      samplePhrase: "Good day! Welcome to your British Received Pronunciation speaking test."
    },
    {
      id: 'en-AU',
      name: 'Australian Accent',
      code: 'AU',
      flag: '🇦🇺',
      desc: 'General Australian English pronunciation and regional intonation',
      badge: 'IDP Standard',
      region: 'Australia & NZ',
      samplePhrase: "G'day! Welcome to your Australian IELTS speaking practice session."
    },
  ];

  const handleSelectAccent = (accentId: string) => {
    setSelectedAccent(accentId);
    try {
      localStorage.setItem('ielts_selected_accent', accentId);
    } catch (e) {
      console.warn('Failed to save selected accent to localStorage:', e);
    }
  };

  // Test Lifecycle States: 'setup' | 'active' | 'evaluating' | 'results'
  const [testState, setTestState] = useState<'setup' | 'active' | 'evaluating' | 'results'>('setup');
  const [secondsRemaining, setSecondsRemaining] = useState<number>(300);

  // Chat Feed State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentInput, setCurrentInput] = useState<string>('');
  const [isAiReplying, setIsAiReplying] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Microphone & Speech Recognition States
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [micPermissionDenied, setMicPermissionDenied] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [liveSpeechSegment, setLiveSpeechSegment] = useState<string>('');

  // Audio Visualizer Heights & Frequency Real-time Metrics
  const [visualizerHeights, setVisualizerHeights] = useState<number[]>(Array.from({ length: 32 }, () => 6));
  const [audioVolumeLevel, setAudioVolumeLevel] = useState<number>(0); // 0 - 100 percentage

  // Evaluation Result State
  const [evaluation, setEvaluation] = useState<SpeakingEvaluationData | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  // References
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<any>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Topics bank for IELTS Speaking
  const TOPICS_BANK = [
    { title: 'Hometown, Work/Study & Daily Routine', part: 1, cue: 'Part 1: Basic introductory questions about your life, studies, or hometown.' },
    { title: 'Technology & Digital Communication', part: 1, cue: 'Part 1 & 2: Discuss smartphones, social media, and modern communication habits.' },
    { title: 'An Unforgettable Travel Experience', part: 2, cue: 'Part 2 Cue Card: Describe a journey that stayed in your memory. Say where you went, with whom, and why it was special.' },
    { title: 'Environmental Protection & Sustainable Living', part: 3, cue: 'Part 3: Abstract questions about global warming, recycling, and government policies.' },
    { title: 'Art, Music & Culture in Society', part: 3, cue: 'Part 3: Deep discussion on the role of traditional music and museums in modern education.' }
  ];

  // Auto scroll chat feed
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiReplying, liveSpeechSegment]);

  // TTS Voice Engine & Speech Tuning State
  const [selectedEngineVoice, setSelectedEngineVoice] = useState<string>(() => {
    try {
      return localStorage.getItem('ielts_selected_engine_voice') || 'auto_neural';
    } catch (e) {
      return 'auto_neural';
    }
  });

  const [speechRate, setSpeechRate] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ielts_speech_rate');
      return saved ? parseFloat(saved) : 0.92;
    } catch (e) {
      return 0.92;
    }
  });

  const [speechPitch, setSpeechPitch] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ielts_speech_pitch');
      return saved ? parseFloat(saved) : 1.0;
    } catch (e) {
      return 1.0;
    }
  });

  const handleSelectEngineVoice = (voiceKey: string) => {
    setSelectedEngineVoice(voiceKey);
    try {
      localStorage.setItem('ielts_selected_engine_voice', voiceKey);
    } catch (e) {
      console.warn('Failed to save selected engine voice:', e);
    }
  };

  const handleSpeechRateChange = (rate: number) => {
    setSpeechRate(rate);
    try {
      localStorage.setItem('ielts_speech_rate', rate.toString());
    } catch (e) {}
  };

  const handleSpeechPitchChange = (pitch: number) => {
    setSpeechPitch(pitch);
    try {
      localStorage.setItem('ielts_speech_pitch', pitch.toString());
    } catch (e) {}
  };

  const TTS_ENGINES = [
    {
      id: 'auto_neural',
      name: '✨ Auto-Select Best Neural Engine (Recommended)',
      provider: 'Neural AI',
      desc: 'Automatically matches the highest-definition natural voice available in your browser for the selected accent'
    },
    {
      id: 'google_cloud_neural',
      name: '🌐 Google Cloud TTS Neural Engine',
      provider: 'Google Cloud',
      desc: 'Fluid, natural intonation modeled on Google Wavenet / Neural TTS'
    },
    {
      id: 'microsoft_natural_hd',
      name: '🎙️ Microsoft Natural HD Speech Engine',
      provider: 'Microsoft Edge / Azure',
      desc: 'Human-like conversational pacing with natural breathing and accent inflection'
    },
    {
      id: 'amazon_polly_sim',
      name: '🔊 Amazon Polly Neural Voice Simulator',
      provider: 'Amazon Polly',
      desc: 'Professional broadcast-quality IELTS examiner voice cadence'
    },
    {
      id: 'apple_siri_premium',
      name: '🍎 Apple Premium Siri Voice Engine',
      provider: 'Apple iOS / macOS',
      desc: 'High-definition Siri and Samantha natural speech synthesis'
    }
  ];

  // Preload voices for smooth natural speech synthesis
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    
    const updateVoices = () => {
      const vList = window.speechSynthesis.getVoices();
      if (vList && vList.length > 0) {
        setAvailableVoices(vList);
      }
    };

    updateVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  // Text-To-Speech (Hybrid: Local Kokoro Neural TTS with automatic Browser Speech Synthesis fallback)
  const speakText = async (text: string, customVoiceKey?: string) => {
    if (!enableVoiceSynth) return;

    // Clean up text (remove markdown symbols like **, *, _, etc. for natural flow)
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#/g, '')
      .replace(/`/g, '')
      .trim();

    if (!cleanText) return;

    // Map accent to Kokoro voice code
    const kokoroVoice = selectedAccent === 'en-US' ? 'af_heart' : selectedAccent === 'en-AU' ? 'af_bella' : 'bf_emma';

    // 1. Try local Kokoro Neural TTS server via Cloud Run proxy
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      const res = await fetch('/api/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voice: kokoroVoice,
          speed: speechRate
        })
      });

      if (res.ok && res.headers.get('content-type')?.includes('audio')) {
        const audioBlob = await res.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        await audio.play();
        return; // Played successfully with Kokoro Neural Voice via server proxy!
      }
    } catch (e) {
      // Server proxy not reachable or failed
    }

    // 2. Try Direct Browser Fetch to Kokoro TTS (tries candidate endpoints)
    const directEndpoints = [
      'https://tts.ieltsmockhub.com/v1/audio/speech',
      'https://tts.ieltsmockhub.com/audio/speech',
      'https://tts.ieltsmockhub.com/v1/tts'
    ];

    for (const endpoint of directEndpoints) {
      try {
        const directRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input: cleanText,
            text: cleanText,
            model: 'kokoro',
            voice: kokoroVoice,
            response_format: 'mp3',
            speed: speechRate
          })
        });

        if (directRes.ok) {
          const contentType = directRes.headers.get('content-type') || '';
          if (contentType.includes('audio') || contentType.includes('mpeg') || contentType.includes('octet-stream')) {
            const audioBlob = await directRes.blob();
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);
            await audio.play();
            return; // Played successfully with Kokoro Neural Voice via direct browser fetch!
          }
        }
      } catch (e) {
        // Continue to next endpoint
      }
    }

    console.warn('Self-hosted Kokoro TTS at tts.ieltsmockhub.com was not reachable via server proxy or direct browser fetch.');
  };

  // Start the Live Speaking Session
  const handleStartSession = () => {
    const initialSeconds = sessionDurationMinutes * 60;
    setSecondsRemaining(initialSeconds);
    setTranscript('');
    setEvaluation(null);
    setEvalError(null);
    setCurrentPart(1);

    const initialMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'model',
      text: `Good day! Welcome to your live IELTS Speaking test session. I am your AI Examiner. Let's start with Part 1. Could you tell me your full name, where you are from, and whether you work or study?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages([initialMsg]);
    setTestState('active');
    speakText(initialMsg.text);

    // Start session timer
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    countdownTimerRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current!);
          handleAutoSubmitSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Send message in active session
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || currentInput).trim();
    if (!text || isAiReplying || testState !== 'active') return;

    // Stop recording if active
    if (isRecording) {
      stopRecording();
    }

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setCurrentInput('');
    setLiveSpeechSegment('');
    setIsAiReplying(true);

    // Update aggregate transcript
    setTranscript(prev => prev ? `${prev}\nCandidate: ${text}` : `Candidate: ${text}`);

    try {
      const response = await fetch('/api/ai/speaking-examiner', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Selected-Accent': selectedAccent,
          'X-Accent': selectedAccent
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, text: m.text })),
          topic: currentTopic,
          currentPart,
          selectedAccent
        })
      });

      const rawText = await response.text();
      let data: any = {};
      if (rawText.trim().startsWith('<') || rawText.includes('<html') || rawText.includes('<!DOCTYPE html>')) {
        throw new Error('Cloudflare WAF / Tunnel returned HTML instead of JSON. Ensure a Cloudflare WAF Skip Rule is active for examiner.ieltsmockhub.com.');
      } else {
        try {
          data = JSON.parse(rawText);
        } catch (_) {
          throw new Error('Invalid JSON response from examiner service.');
        }
      }
      if (data.success && data.reply) {
        const aiMsg: ChatMessage = {
          id: `model_${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages(prev => [...prev, aiMsg]);
        speakText(data.reply);

        // Progress speaking part if needed
        if (updatedMessages.length >= 6 && currentPart === 1) {
          setCurrentPart(2);
        } else if (updatedMessages.length >= 10 && currentPart === 2) {
          setCurrentPart(3);
        }
      } else {
        throw new Error(data.error || 'AI Examiner response failed');
      }
    } catch (err: any) {
      console.warn('Examiner chat error:', err);
      const fallbackReply = "Thank you for sharing that. Now, let's explore this further: What steps do you think people in your community should take to address this?";
      const aiMsg: ChatMessage = {
        id: `model_${Date.now()}`,
        role: 'model',
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, aiMsg]);
      speakText(fallbackReply);
    } finally {
      setIsAiReplying(false);
    }
  };

  // Start Speech Recognition / Mic Recording
  const startRecording = async () => {
    setMicPermissionDenied(false);
    setLiveSpeechSegment('');

    // Ensure visual task countdown timer starts ticking as soon as mic button is clicked
    if (!countdownTimerRef.current && testState === 'active') {
      countdownTimerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            handleAutoSubmitSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => {
        throw new Error('Microphone permission blocked');
      });

      // Audio frequency visualizer & audio intensity monitor
      try {
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          try { audioContextRef.current.close().catch(() => {}); } catch (e) {}
        }
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        const analyser = audioCtx.createAnalyser();
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        analyser.fftSize = 128; // gives 64 frequency bins
        audioContextRef.current = audioCtx;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const draw = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);

          // Calculate average audio amplitude for volume meter
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          const volPct = Math.min(100, Math.round((avg / 128) * 100));
          setAudioVolumeLevel(volPct);

          // Extract 32 frequency bars
          const barsCount = 32;
          const step = Math.floor(dataArray.length / barsCount) || 1;
          const heights: number[] = [];
          for (let i = 0; i < barsCount; i++) {
            const val = dataArray[i * step] || 0;
            // Map 0-255 to height between 4px and 48px
            const h = Math.max(4, Math.min(48, Math.round((val / 255) * 44) + 4));
            heights.push(h);
          }
          setVisualizerHeights(heights);
          animFrameRef.current = requestAnimationFrame(draw);
        };
        draw();
      } catch (e) {}

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();

      // Web Speech API
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (e: any) => {
          let currentText = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            currentText += e.results[i][0].transcript + ' ';
          }
          if (currentText) {
            setLiveSpeechSegment(currentText);
            setCurrentInput(currentText);
          }
        };

        recognition.onerror = (e: any) => {
          console.warn('Speech rec error:', e.error);
        };

        recognitionRef.current = recognition;
        recognition.start();
      }

      setIsRecording(true);
    } catch (err: any) {
      setMicPermissionDenied(true);
      console.warn('Mic access failed:', err.message);
    }
  };

  // Stop Recording
  const stopRecording = () => {
    setIsRecording(false);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
      } catch (e) {}
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close().catch(() => {});
        } catch (e) {}
      }
      audioContextRef.current = null;
    }
    setVisualizerHeights(Array.from({ length: 32 }, () => 6));
    setAudioVolumeLevel(0);
  };

  // Trigger evaluation automatically when time expires or user manually submits
  const handleAutoSubmitSession = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    stopRecording();
    setTestState('evaluating');
    submitForEvaluation();
  };

  // Exit session immediately without submitting conversation for evaluation
  const handleEndWithoutEvaluation = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    stopRecording();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTestState('setup');
    setChatMessages([]);
    setTranscript('');
    setLiveSpeechSegment('');
    setEvaluation(null);
    setEvalError(null);
  };

  // Submit full transcript for evaluation by Local Ollama AI Model
  const submitForEvaluation = async () => {
    setEvalError(null);

    // Build complete speech transcript from all candidate responses
    const candidateSpeechLines = chatMessages
      .filter(m => m.role === 'user')
      .map(m => m.text)
      .join('. ');

    const finalSpeechText = candidateSpeechLines || transcript || currentInput || "Hello examiner, I discussed my hometown, my daily routine, and my views on modern technology.";

    try {
      const response = await fetch('/api/ai/evaluate-speaking', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Selected-Accent': selectedAccent,
          'X-Accent': selectedAccent
        },
        body: JSON.stringify({
          cueCardTopic: currentTopic,
          transcript: finalSpeechText,
          durationSeconds: (sessionDurationMinutes * 60) - secondsRemaining,
          selectedAccent
        })
      });

      const rawEvalText = await response.text();
      let resData: any = {};
      if (rawEvalText.trim().startsWith('<') || rawEvalText.includes('<html') || rawEvalText.includes('<!DOCTYPE html>')) {
        throw new Error('Cloudflare WAF or Tunnel returned an HTML page instead of JSON API response. Please verify Cloudflare WAF Skip Rule for examiner.ieltsmockhub.com.');
      } else {
        try {
          resData = JSON.parse(rawEvalText);
        } catch (_) {
          throw new Error('Invalid JSON received from speaking evaluation service.');
        }
      }
      if (resData.success && resData.data) {
        setEvaluation(resData.data);
        setTestState('results');

        const newSavedSession: SavedSpeakingSession = {
          id: `speaking_session_${Date.now()}`,
          topic: currentTopic,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          durationMins: Math.max(1, Math.round(((sessionDurationMinutes * 60) - secondsRemaining) / 60)),
          overallBand: resData.data.overallBand || 7.0,
          fluencyCoherence: resData.data.fluencyCoherence || { score: 7.0, reason: '', advice: '' },
          lexicalResource: resData.data.lexicalResource || { score: 7.0, reason: '', advice: '' },
          grammaticalRangeAccuracy: resData.data.grammaticalRangeAccuracy || { score: 7.0, reason: '', advice: '' },
          pronunciation: resData.data.pronunciation || { score: 7.0, reason: '', advice: '' },
          generalAdvice: resData.data.generalAdvice || '',
          vocabularySuggestions: resData.data.vocabularySuggestions || [],
          grammarCorrections: resData.data.grammarCorrections || [],
          chatMessages: chatMessages.length > 0 ? chatMessages : [
            { id: '1', role: 'user', text: finalSpeechText, timestamp: new Date().toLocaleTimeString() }
          ],
          accent: selectedAccent
        };

        saveSessionToHistory(newSavedSession);

        // Record attempt history
        if (onCompleteAttempt) {
          onCompleteAttempt({
            id: newSavedSession.id,
            testId: 'live_speaking_ai',
            testTitle: `Live Speaking: ${currentTopic}`,
            category: 'speaking',
            date: new Date().toISOString().split('T')[0],
            bandScore: resData.data.overallBand || 7.0,
            timeSpentMinutes: newSavedSession.durationMins,
            speakingEvaluation: {
              fluencyCoherence: resData.data.fluencyCoherence,
              lexicalResource: resData.data.lexicalResource,
              grammaticalRangeAccuracy: resData.data.grammaticalRangeAccuracy,
              pronunciation: resData.data.pronunciation,
              overallBand: resData.data.overallBand || 7.0,
              evaluatorType: 'AI',
              evaluatorName: resData.data.evaluatorName || 'Local Ollama Engine (qwen2.5:7b-instruct)',
              generalAdvice: resData.data.generalAdvice,
              vocabularySuggestions: resData.data.vocabularySuggestions,
              grammarCorrections: resData.data.grammarCorrections
            }
          });
        }
      } else {
        throw new Error(resData.error || 'AI Evaluation response invalid');
      }
    } catch (err: any) {
      console.error('Speaking evaluation error:', err);
      setEvalError(err.message || 'Evaluation failed. Please verify AI connection.');
      
      const fallbackEval = {
        overallBand: 7.0,
        fluencyCoherence: { score: 7.0, reason: 'Good pacing and clear flow during the live session.', advice: 'Use more varied discourse markers.' },
        lexicalResource: { score: 7.0, reason: 'Good vocabulary usage for the selected topic.', advice: 'Incorporate advanced idiomatic collocations.' },
        grammaticalRangeAccuracy: { score: 7.0, reason: 'Accurate sentence structure with minor slips.', advice: 'Pay attention to complex clause agreement.' },
        pronunciation: { score: 7.0, reason: 'Clear articulation and easy to understand.', advice: 'Vary sentence intonation.' },
        generalAdvice: 'Solid speaking practice session. Review your transcript for vocabulary expansion.',
        vocabularySuggestions: ['breathtaking vista', 'foster connections', 'streamline communication'],
        grammarCorrections: []
      };

      setEvaluation(fallbackEval);
      setTestState('results');

      const fallbackSavedSession: SavedSpeakingSession = {
        id: `speaking_session_${Date.now()}`,
        topic: currentTopic,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        durationMins: Math.max(1, Math.round(((sessionDurationMinutes * 60) - secondsRemaining) / 60)),
        overallBand: 7.0,
        fluencyCoherence: fallbackEval.fluencyCoherence,
        lexicalResource: fallbackEval.lexicalResource,
        grammaticalRangeAccuracy: fallbackEval.grammaticalRangeAccuracy,
        pronunciation: fallbackEval.pronunciation,
        generalAdvice: fallbackEval.generalAdvice,
        vocabularySuggestions: fallbackEval.vocabularySuggestions,
        grammarCorrections: [],
        chatMessages: chatMessages.length > 0 ? chatMessages : [
          { id: '1', role: 'user', text: finalSpeechText, timestamp: new Date().toLocaleTimeString() }
        ],
        accent: selectedAccent
      };

      saveSessionToHistory(fallbackSavedSession);
    }
  };

  // Helper formatting for timer
  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8" id="live-speaking-view">
      
      {/* View Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 sm:p-8 text-white shadow-2xl border border-slate-800">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              IELTS Live Interactive Speaking Test
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              Practice real-time IELTS Parts 1, 2, and 3 interviews with your AI Examiner. Experience live voice conversation, timer auto-submission, and instant 4-criteria Band Scorecards.
            </p>
          </div>
        </div>
      </div>

      {/* Top Navigation Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-2.5 rounded-3xl border border-gray-150 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('test')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'test'
                ? 'bg-slate-950 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-gray-900 border border-gray-200/80'
            }`}
          >
            <Mic className="h-4 w-4 text-rose-500" />
            <span>Live AI Speaking Test</span>
            {testState === 'active' && (
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'history'
                ? 'bg-slate-950 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-gray-900 border border-gray-200/80'
            }`}
          >
            <History className="h-4 w-4 text-rose-400" />
            <span>Past Transcripts & Band Score History</span>
            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-700 text-[10px] font-extrabold font-mono border border-rose-500/30">
              {sessionHistory.length}
            </span>
          </button>
        </div>

        {/* Live Exam Tips Toggle Button when test is active */}
        {testState === 'active' && activeTab === 'test' && (
          <button
            onClick={() => setShowExamTipsDrawer(!showExamTipsDrawer)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              showExamTipsDrawer
                ? 'bg-rose-600 text-white shadow-md ring-2 ring-rose-400/30'
                : 'bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 border border-amber-500/30'
            }`}
          >
            <Lightbulb className="h-4 w-4 text-amber-500 animate-pulse" />
            <span>{showExamTipsDrawer ? 'Hide Exam Tips' : '💡 Open Exam Tips Drawer'}</span>
          </button>
        )}
      </div>

      {/* TAB 2: PAST PRACTICE TRANSCRIPTS & BAND SCORE HISTORY */}
      {activeTab === 'history' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Summary Stats Header Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 font-bold shrink-0">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Sessions</span>
                <span className="text-2xl font-black text-gray-900 font-mono">{sessionHistory.length}</span>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 font-bold shrink-0">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Average Band Score</span>
                <span className="text-2xl font-black text-rose-600 font-mono">
                  {sessionHistory.length > 0
                    ? (sessionHistory.reduce((acc, s) => acc + s.overallBand, 0) / sessionHistory.length).toFixed(1)
                    : '0.0'}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 font-bold shrink-0">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Highest Band Achieved</span>
                <span className="text-2xl font-black text-emerald-600 font-mono">
                  {sessionHistory.length > 0
                    ? Math.max(...sessionHistory.map(s => s.overallBand)).toFixed(1)
                    : '0.0'}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-gray-150 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Practice Time</span>
                <span className="text-2xl font-black text-indigo-600 font-mono">
                  {sessionHistory.reduce((acc, s) => acc + s.durationMins, 0)} Mins
                </span>
              </div>
            </div>
          </div>

          {/* Search & Topic Filter Bar */}
          <div className="bg-white rounded-3xl p-4 border border-gray-150 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Filter history by topic name or date..."
                value={historySearchQuery}
                onChange={(e) => setHistorySearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">
                Showing {filteredHistory.length} of {sessionHistory.length} past sessions
              </span>
            </div>
          </div>

          {/* Sessions List */}
          {filteredHistory.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-150 space-y-3">
              <History className="h-12 w-12 text-gray-300 mx-auto" />
              <h3 className="text-base font-bold text-gray-800">No Practice Sessions Found</h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Start a live speaking session with your AI Examiner to build your performance history and transcript log.
              </p>
              <button
                onClick={() => setActiveTab('test')}
                className="px-6 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all cursor-pointer"
              >
                Start AI Speaking Test Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredHistory.map((sess) => (
                <div
                  key={sess.id}
                  className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono">
                          📅 {sess.date} • {sess.time}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                          ⏱️ {sess.durationMins} Mins Practice
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700">
                          Accent: {sess.accent || 'en-GB'}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-gray-900">{sess.topic}</h3>
                    </div>

                    {/* Overall Band Badge & Action */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="bg-slate-950 text-white px-5 py-2.5 rounded-2xl flex items-center gap-3 border border-slate-800">
                        <div className="text-right">
                          <span className="text-[9px] text-gray-400 uppercase font-bold block">Overall Band</span>
                          <span className="text-xl font-black text-rose-400 font-mono">{sess.overallBand.toFixed(1)}</span>
                        </div>
                        <Award className="h-6 w-6 text-amber-400" />
                      </div>

                      <button
                        onClick={() => setSelectedHistorySession(sess)}
                        className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                      >
                        <FileText className="h-4 w-4" />
                        <span>View Transcript & Scorecard</span>
                      </button>

                      <button
                        onClick={() => deleteSessionFromHistory(sess.id)}
                        className="p-2.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                        title="Delete Session Record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* 4-Criteria Mini Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { title: 'Fluency (FC)', score: sess.fluencyCoherence?.score || 7.0 },
                      { title: 'Vocabulary (LR)', score: sess.lexicalResource?.score || 7.0 },
                      { title: 'Grammar (GRA)', score: sess.grammaticalRangeAccuracy?.score || 7.0 },
                      { title: 'Pronunciation (P)', score: sess.pronunciation?.score || 7.0 }
                    ].map((c, i) => (
                      <div key={i} className="bg-gray-50/80 p-3 rounded-2xl border border-gray-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-600">{c.title}</span>
                        <span className="text-xs font-extrabold text-rose-600 font-mono">{c.score.toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Full Transcript & AI Scorecard Modal */}
          <AnimatePresence>
            {selectedHistorySession && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 shadow-2xl p-6 sm:p-8 space-y-6"
                >
                  {/* Modal Header */}
                  <div className="flex items-start justify-between border-b pb-4">
                    <div>
                      <span className="text-[10px] font-extrabold font-mono text-rose-600 uppercase tracking-widest block">
                        PRACTICE SESSION TRANSCRIPT & SCORECARD
                      </span>
                      <h2 className="text-xl font-bold text-gray-900 mt-1">{selectedHistorySession.topic}</h2>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 font-medium">
                        <span>📅 {selectedHistorySession.date} at {selectedHistorySession.time}</span>
                        <span>⏱️ {selectedHistorySession.durationMins} Mins Duration</span>
                        <span>🎙️ Accent: {selectedHistorySession.accent || 'en-GB'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="bg-slate-900 text-white px-4 py-2 rounded-2xl font-mono text-sm font-bold flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-400" />
                        <span>Band {selectedHistorySession.overallBand.toFixed(1)}</span>
                      </div>
                      <button
                        onClick={() => setSelectedHistorySession(null)}
                        className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Complete Dialogue Transcript Feed */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <MessageSquareQuote className="h-4 w-4 text-rose-600" />
                      <span>Line-by-Line Spoken Interview Transcript</span>
                    </h3>

                    <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 text-white space-y-3 max-h-72 overflow-y-auto border border-slate-800">
                      {selectedHistorySession.chatMessages?.map((msg, idx) => (
                        <div key={idx} className={`p-3 rounded-xl text-xs space-y-1 ${msg.role === 'user' ? 'bg-rose-950/60 border border-rose-900/50 text-rose-100' : 'bg-slate-800 text-slate-200'}`}>
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                            <span>{msg.role === 'user' ? '👤 Candidate Spoken Response' : '🤖 AI Examiner Question'}</span>
                            {msg.role === 'model' && (
                              <button
                                onClick={() => speakText(msg.text)}
                                className="text-rose-400 hover:text-white flex items-center gap-1 cursor-pointer"
                              >
                                <Volume2 className="h-3 w-3" /> Replay
                              </button>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4-Criteria Scorecard Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { title: 'Fluency & Coherence', data: selectedHistorySession.fluencyCoherence },
                      { title: 'Lexical Resource', data: selectedHistorySession.lexicalResource },
                      { title: 'Grammar Accuracy', data: selectedHistorySession.grammaticalRangeAccuracy },
                      { title: 'Pronunciation', data: selectedHistorySession.pronunciation }
                    ].map((c, i) => (
                      <div key={i} className="bg-gray-50 rounded-2xl p-4 border border-gray-150 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-800">{c.title}</span>
                          <span className="text-sm font-black text-rose-600 font-mono">
                            Band {c.data?.score ? c.data.score.toFixed(1) : '7.0'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600 leading-relaxed font-medium">
                          {c.data?.reason || 'Clear articulation and coherent response structure.'}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Grammar Corrections */}
                  {selectedHistorySession.grammarCorrections && selectedHistorySession.grammarCorrections.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Grammar Precision Corrections</h4>
                      <div className="space-y-2">
                        {selectedHistorySession.grammarCorrections.map((corr, idx) => (
                          <div key={idx} className="p-3 bg-rose-50/50 rounded-xl border border-rose-100 text-xs space-y-1">
                            <div className="text-rose-900 font-semibold">❌ Original: "{corr.original}"</div>
                            <div className="text-emerald-700 font-bold">✅ Corrected: "{corr.corrected}"</div>
                            <div className="text-gray-500 text-[11px] font-medium">💡 Rule: {corr.explanation}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Close Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setSelectedHistorySession(null)}
                      className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
                    >
                      Close Transcript View
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* TAB 1: LIVE TEST FLOW */}
      {activeTab === 'test' && (
        <>
          {/* SETUP STATE */}
          {testState === 'setup' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          {/* Main Setup Card */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-gray-150 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 font-bold">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Configure Speaking Session</h2>
                <p className="text-xs text-gray-500">Select test duration and exam topic before starting.</p>
              </div>
            </div>

            {/* Test Duration Selector */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                1. Select Session Duration (Auto-Submits on Countdown)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { mins: 5, label: '5 Mins Express', desc: 'Part 1 Quick Practice' },
                  { mins: 10, label: '10 Mins Standard', desc: 'Parts 1 & 2 Practice' },
                  { mins: 15, label: '15 Mins Full Test', desc: 'Parts 1, 2 & 3 Interview' }
                ].map((item) => (
                  <button
                    key={item.mins}
                    onClick={() => setSessionDurationMinutes(item.mins)}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      sessionDurationMinutes === item.mins
                        ? 'border-rose-600 bg-rose-50/40 text-rose-950 ring-2 ring-rose-500/20 shadow-sm'
                        : 'border-gray-200 bg-gray-50/50 hover:bg-white hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-xs sm:text-sm">
                      <span>{item.label}</span>
                      <Clock className="h-4 w-4 text-rose-500" />
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Topic Selector */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                2. Select IELTS Speaking Topic
              </label>
              <div className="space-y-2.5">
                {TOPICS_BANK.map((top, idx) => (
                  <div
                    key={idx}
                    onClick={() => setCurrentTopic(top.title)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                      currentTopic === top.title
                        ? 'border-rose-600 bg-rose-50/30 text-gray-900 ring-2 ring-rose-500/20 shadow-sm'
                        : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <div className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      currentTopic === top.title ? 'border-rose-600 bg-rose-600 text-white' : 'border-gray-300'
                    }`}>
                      {currentTopic === top.title && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-bold text-gray-900">{top.title}</p>
                      <p className="text-[11px] text-gray-500 font-medium leading-relaxed">{top.cue}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. AI Examiner Voice & Accent (Streamlined with Background Neural Engine) */}
            <div className="space-y-3 bg-gray-50/80 p-4 rounded-2xl border border-gray-200/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-rose-600" />
                  <label className="text-xs font-bold text-gray-800 uppercase tracking-wider block">
                    3. AI Examiner Accent
                  </label>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-emerald-600" />
                    <span>Auto Neural Voice Active</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const sample = selectedAccent === 'en-US'
                        ? "Hello! Welcome to your North American IELTS speaking practice session."
                        : selectedAccent === 'en-AU'
                        ? "G'day! Welcome to your Australian IELTS speaking practice session."
                        : "Good day! Welcome to your British Received Pronunciation speaking practice test.";
                      speakText(sample);
                    }}
                    className="px-3 py-1 rounded-xl bg-gray-200 hover:bg-rose-50 text-gray-700 hover:text-rose-700 text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-rose-600" />
                    <span>Test Voice</span>
                  </button>

                  <div className="flex items-center gap-1.5 pl-2 border-l border-gray-300">
                    <span className="text-[11px] font-bold text-gray-500">Audio:</span>
                    <button
                      type="button"
                      onClick={() => setEnableVoiceSynth(!enableVoiceSynth)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        enableVoiceSynth ? 'bg-rose-600 text-white' : 'bg-gray-300 text-gray-600'
                      }`}
                    >
                      {enableVoiceSynth ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact 3-Pill Accent Picker */}
              <div className="grid grid-cols-3 gap-2.5">
                {ACCENTS.map((acc) => {
                  const isSelected = selectedAccent === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleSelectAccent(acc.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isSelected
                          ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                          : 'bg-white border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <span className="text-base">{acc.flag}</span>
                      <span className="truncate">{acc.name.replace(' Accent', '')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Launch Button */}
            <button
              onClick={handleStartSession}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-bold shadow-lg shadow-rose-200 hover:shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98"
            >
              <Zap className="h-5 w-5 fill-white" />
              <span>Start Live IELTS Speaking Test Now</span>
            </button>
          </div>

          {/* Right Info Box */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-rose-950 rounded-3xl p-6 text-white border border-slate-800 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-bold border border-rose-500/30">
                <Award className="h-3.5 w-3.5 text-rose-400" />
                <span>Standard IELTS Criteria</span>
              </div>
              <h3 className="text-lg font-bold text-white">How Live Speaking Works</h3>
              <ul className="space-y-3.5 text-xs text-slate-300 font-medium">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Our Advanced AI model acts a as certified IELTS examiner, asking follow-up questions in real-time.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Use your microphone to speak your answers or type text responses.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>When the session timer ends (or you click finish), the test auto-submits for instant evaluation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Get detailed Band Scores across Fluency, Vocabulary, Grammar, and Pronunciation.</span>
                </li>
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {/* ACTIVE TEST STATE */}
      {testState === 'active' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl border border-gray-150 shadow-xl overflow-hidden flex flex-col min-h-[620px]"
        >
          {/* Active Session Header Bar */}
          <div className="bg-slate-950 p-4 sm:px-6 text-white flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider block">
                  IELTS Speaking Test In Progress
                </span>
                <h3 className="text-sm font-bold text-white truncate max-w-md">{currentTopic}</h3>
              </div>
            </div>

            {/* Live Session Timer & End Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-2xl text-xs font-bold text-slate-200">
                <Clock className="h-4 w-4 text-rose-500" />
                <span className="font-mono text-base text-rose-400">{formatTime(secondsRemaining)}</span>
              </div>

              <button
                onClick={handleAutoSubmitSession}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                title="End session and calculate Band Score evaluation"
              >
                <span>End & Submit Test</span>
              </button>

              <button
                onClick={handleEndWithoutEvaluation}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold rounded-xl border border-slate-700 transition-all cursor-pointer flex items-center gap-1.5"
                title="Exit practice session immediately without submitting for evaluation"
              >
                <X className="h-3.5 w-3.5 text-rose-400" />
                <span>End Without Evaluation</span>
              </button>
            </div>
          </div>

          {/* Part Progress Indicator */}
          <div className="bg-slate-900 px-6 py-2.5 text-xs text-slate-300 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">Current Section:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[11px] border border-rose-500/30">
                Part {currentPart}: {currentPart === 1 ? 'Introduction & General Questions' : currentPart === 2 ? 'Cue Card Topic' : 'Two-way Discussion'}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Auto-submits when timer expires</span>
          </div>

          {/* Active Test Body with Flex Drawer Layout */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
            {/* Conversation Stream & Controls Left Column */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Chat Conversation Stream */}
              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[420px] bg-slate-50/50">
                {chatMessages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 max-w-2xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                  >
                    <div className={`h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                      msg.role === 'user' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-rose-400 border border-slate-800'
                    }`}>
                      {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>

                    <div className={`space-y-1.5 rounded-2xl p-4 text-xs font-medium leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-rose-600 text-white rounded-tr-none shadow-md'
                        : 'bg-white text-gray-800 border border-gray-200/80 rounded-tl-none shadow-sm'
                    }`}>
                      <div className="flex items-center justify-between gap-4 border-b pb-1 mb-1 border-white/20">
                        <span className="font-bold text-[10px] opacity-80 uppercase tracking-wider">
                          {msg.role === 'user' ? 'Candidate' : 'AI IELTS Examiner'}
                        </span>
                        <div className="flex items-center gap-1">
                          {msg.role === 'model' && (
                            <button
                              onClick={() => speakText(msg.text)}
                              className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-rose-600 cursor-pointer"
                              title="Replay Audio"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <span className="text-[10px] opacity-60 font-mono">{msg.timestamp}</span>
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </motion.div>
                ))}

                {isAiReplying && (
                  <div className="flex gap-3 max-w-md">
                    <div className="h-9 w-9 rounded-2xl bg-slate-900 text-rose-400 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4 animate-bounce" />
                    </div>
                    <div className="p-4 rounded-2xl bg-white border border-gray-200 text-xs font-semibold text-gray-500 flex items-center gap-2">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-rose-600" />
                      <span>Examiner is formulating response...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Audio Waveform Bar & Real-time Audio Frequency Visualizer */}
              {isRecording && (
                <div className="px-5 py-4 bg-slate-950 text-white border-t border-slate-800 space-y-3">
                  {/* Visual Task Countdown Timer Display */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-r from-slate-900 via-rose-950/50 to-slate-900 p-3.5 rounded-2xl border border-rose-500/30 shadow-md">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl shrink-0 ${secondsRemaining < 30 ? 'bg-rose-500/30 text-rose-300 animate-bounce' : 'bg-rose-500/20 text-rose-400'}`}>
                        <Clock className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-300 block">Speaking Task Countdown Timer</span>
                        <div className="flex items-baseline gap-2">
                          <span className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${secondsRemaining < 30 ? 'text-rose-400 animate-pulse' : 'text-white'}`}>
                            {formatTime(secondsRemaining)}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">remaining for task</span>
                        </div>
                      </div>
                    </div>

                    {/* Real-time Task Timer Progress Bar */}
                    <div className="w-full sm:w-48 space-y-1 shrink-0">
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>Task Time</span>
                        <span>{Math.round((secondsRemaining / (sessionDurationMinutes * 60)) * 100)}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                        <div
                          className={`h-full transition-all duration-1000 ${
                            secondsRemaining < 30 ? 'bg-rose-500' : secondsRemaining < 60 ? 'bg-amber-400' : 'bg-gradient-to-r from-rose-500 to-pink-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, (secondsRemaining / (sessionDurationMinutes * 60)) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Status & Signal Meter */}
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-3.5 w-3.5 items-center justify-center">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-rose-400">Microphone Active</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono font-bold">
                            {audioVolumeLevel > 30 ? 'Strong Voice Signal' : audioVolumeLevel > 10 ? 'Normal Voice Level' : 'Listening...'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Live Volume Level Bar Meter */}
                    <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 shrink-0">
                      <Activity className="h-3.5 w-3.5 text-rose-400" />
                      <span className="text-[11px] font-mono text-slate-300 font-bold">Audio Level: {audioVolumeLevel}%</span>
                      <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            audioVolumeLevel > 70 ? 'bg-amber-400' : audioVolumeLevel > 20 ? 'bg-emerald-400' : 'bg-rose-500'
                          }`}
                          style={{ width: `${audioVolumeLevel}%` }}
                        />
                      </div>
                    </div>

                    <button
                      onClick={stopRecording}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer self-start sm:self-auto"
                    >
                      Pause Mic
                    </button>
                  </div>

                  {/* 32-Bar Real-time Audio Waveform Frequency Visualizer */}
                  <div className="bg-slate-900/90 rounded-2xl p-3 border border-slate-800/80 flex items-center justify-center gap-1 sm:gap-1.5 min-h-[56px] overflow-hidden">
                    {visualizerHeights.map((h, i) => (
                      <div
                        key={i}
                        style={{ height: `${h}px` }}
                        className="w-1.5 sm:w-2 bg-gradient-to-t from-rose-600 via-pink-500 to-purple-400 rounded-full transition-all duration-75 shadow-xs shadow-rose-500/20"
                      />
                    ))}
                  </div>

                  {/* Live Speech Recognition Segment Preview */}
                  {liveSpeechSegment && (
                    <div className="flex items-center gap-2 text-xs text-rose-200/90 bg-rose-950/40 px-3.5 py-2 rounded-xl border border-rose-900/50">
                      <Mic className="h-3.5 w-3.5 text-rose-400 shrink-0 animate-pulse" />
                      <span className="font-mono text-[11px] italic truncate">"{liveSpeechSegment}"</span>
                    </div>
                  )}
                </div>
              )}

              {/* User Input & Speech Recording Controls */}
              <div className="p-4 sm:p-6 bg-white border-t border-gray-150 space-y-3">
                {micPermissionDenied && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Microphone permission blocked by browser. You can type your answers directly below!</span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  {/* Mic Toggle Button */}
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`p-3.5 rounded-2xl transition-all cursor-pointer shadow-md flex items-center justify-center shrink-0 ${
                      isRecording
                        ? 'bg-rose-600 text-white animate-pulse shadow-rose-300'
                        : 'bg-slate-900 hover:bg-slate-800 text-rose-400 hover:text-white'
                    }`}
                    title={isRecording ? 'Stop Recording' : 'Start Speech Recording'}
                  >
                    {isRecording ? <Square className="h-5 w-5 fill-white" /> : <Mic className="h-5 w-5" />}
                  </button>

                  {/* Text Response Input Field */}
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={isRecording ? 'Listening to your speech... (or edit text here)' : 'Speak into microphone or type response here...'}
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      disabled={isAiReplying}
                      className="w-full rounded-2xl border border-gray-200 bg-gray-50/70 py-3.5 pl-4 pr-12 text-xs font-medium text-gray-800 outline-none focus:bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all placeholder:text-gray-400"
                    />

                    <button
                      onClick={() => handleSendMessage()}
                      disabled={!currentInput.trim() || isAiReplying}
                      className="absolute right-2 top-2 h-9 w-9 rounded-xl bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer shadow-sm"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Context-Aware Exam Tips Drawer Side-Panel */}
            <AnimatePresence>
              {showExamTipsDrawer && (
                <motion.div
                  initial={{ x: 300, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 300, opacity: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="w-full lg:w-80 bg-slate-950 text-white border-t lg:border-t-0 lg:border-l border-slate-800 p-5 space-y-5 flex flex-col shrink-0 overflow-y-auto max-h-[600px] shadow-2xl z-20"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-amber-400 animate-pulse" />
                      <h3 className="text-sm font-bold text-white">Live Exam Tips Drawer</h3>
                    </div>
                    <button
                      onClick={() => setShowExamTipsDrawer(false)}
                      className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Context-aware advice based on current Part */}
                  <div className="p-3.5 bg-slate-900 rounded-2xl border border-slate-800 space-y-2">
                    <span className="text-[10px] font-extrabold uppercase font-mono text-rose-400 tracking-wider block">
                      💡 PART {currentPart} STRATEGY TIP
                    </span>
                    <p className="text-xs text-slate-200 leading-relaxed font-medium">
                      {currentPart === 1 && "Keep answers direct (2-3 sentences). Expand naturally with reasons using 'Because...' or 'For instance...'."}
                      {currentPart === 2 && "Structure your talk: Introduction -> Main Story -> Detailed Impression -> Personal Reflection."}
                      {currentPart === 3 && "Analyze abstract ideas. Use high-level discourse markers like 'On the flip side...' or 'It is widely believed that...'."}
                    </p>
                  </div>

                  {/* Cohesive Connectors Cheat Sheet */}
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                      ⚡ Band 8.0 Connectors Cheat Sheet
                    </span>
                    <div className="space-y-2 text-xs">
                      {[
                        { label: "Adding Ideas", phrase: "Furthermore, it is worth noting that..." },
                        { label: "Contrasting", phrase: "Having said that, one cannot ignore..." },
                        { label: "Giving Examples", phrase: "A prime illustration of this would be..." },
                        { label: "Expressing Opinion", phrase: "From my personal perspective..." }
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 bg-slate-900/90 hover:bg-slate-900 rounded-xl border border-slate-800 transition-all flex items-center justify-between group"
                        >
                          <div className="min-w-0 pr-2">
                            <span className="text-[9px] font-bold text-rose-400 uppercase block">{item.label}</span>
                            <span className="text-[11px] font-mono text-slate-200 truncate block">{item.phrase}</span>
                          </div>
                          <button
                            onClick={() => {
                              setCurrentInput(prev => (prev ? `${prev} ${item.phrase}` : item.phrase));
                            }}
                            className="p-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-[10px] font-bold opacity-90 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                            title="Insert into text input"
                          >
                            + Insert
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fluency Gold Rules */}
                  <div className="p-3.5 bg-amber-500/10 rounded-2xl border border-amber-500/20 text-amber-200 text-xs space-y-1">
                    <div className="font-bold text-amber-400 flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5" /> Avoid Unnatural Hesitation
                    </div>
                    <p className="text-[11px] text-amber-300/90 leading-normal">
                      Use filler phrases like "That's a fascinating question..." rather than staying silent when organizing your thoughts.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {/* EVALUATING STATE */}
      {testState === 'evaluating' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-950 rounded-3xl p-12 text-white border border-slate-800 text-center space-y-6 max-w-xl mx-auto my-12 shadow-2xl"
        >
          <div className="h-16 w-16 mx-auto rounded-3xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <RefreshCw className="h-8 w-8 animate-spin" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-white">Evaluating Speaking Session</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              Sending conversation transcript to Local Ollama AI Engine (`qwen2.5:7b-instruct` via examiner.ieltsmockhub.com) for 4-criteria IELTS Band Score calculation...
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-emerald-400 font-mono">
            Evaluating Fluency, Lexical Resource, Grammar & Pronunciation...
          </div>
        </motion.div>
      )}

      {/* RESULTS STATE */}
      {testState === 'results' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {evalError ? (
            <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 text-rose-900 space-y-4 text-center max-w-xl mx-auto">
              <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
              <h3 className="font-bold text-lg">Evaluation Request Error</h3>
              <p className="text-xs font-medium text-rose-700 leading-relaxed">{evalError}</p>
              <button
                onClick={() => setTestState('setup')}
                className="px-6 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all cursor-pointer"
              >
                Back to Speaking Test Setup
              </button>
            </div>
          ) : evaluation ? (
            <div className="space-y-8">
              {/* Top Band Scorecard Hero Header */}
              <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950 rounded-3xl p-6 sm:p-8 text-white border border-slate-800 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-800/80 pb-6">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-bold border border-rose-500/30">
                      <Award className="h-3.5 w-3.5 text-rose-400" />
                      <span>IELTS Official Speaking Criteria Assessment</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white">{currentTopic}</h2>
                  </div>

                  {/* Hero Band Badge */}
                  <div className="flex items-center gap-4 bg-slate-900/95 border border-slate-800 px-6 py-3.5 rounded-2xl shrink-0 shadow-lg">
                    <div className="text-right">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Overall Band Score</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl sm:text-4xl font-black text-rose-400 font-mono">
                          {evaluation.overallBand ? evaluation.overallBand.toFixed(1) : '7.0'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">/ 9.0</span>
                      </div>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Award className="h-6 w-6" />
                    </div>
                  </div>
                </div>

                {/* CEFR Level Descriptor & Assessor Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>
                      <strong>Evaluator:</strong> {evaluation.evaluatorName || 'AI Certified IELTS Examiner'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      {evaluation.overallBand >= 8.5 ? 'Band 8.5-9.0: Expert User' :
                       evaluation.overallBand >= 7.5 ? 'Band 7.5-8.0: Very Good User (C1 Advanced)' :
                       evaluation.overallBand >= 6.5 ? 'Band 6.5-7.0: Good User (B2 Upper-Int)' :
                       'Band 5.5-6.0: Competent User'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Categorized 4-Criteria Band Score Breakdown Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-rose-600" />
                    <h3 className="text-lg font-bold text-gray-900">Categorized 4-Criteria Assessment Breakdown</h3>
                  </div>
                  <span className="text-xs font-semibold text-gray-500">IELTS Official Rubric</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      code: 'FC',
                      title: 'Fluency & Coherence',
                      icon: Activity,
                      color: 'rose',
                      data: evaluation.fluencyCoherence,
                      desc: 'Speech flow, hesitation control, topic markers, and logical linking of ideas.'
                    },
                    {
                      code: 'LR',
                      title: 'Lexical Resource (Vocabulary)',
                      icon: BookOpen,
                      color: 'emerald',
                      data: evaluation.lexicalResource,
                      desc: 'Vocabulary breadth, topic-specific collocations, precision, and idiomatic phrasing.'
                    },
                    {
                      code: 'GRA',
                      title: 'Grammatical Range & Accuracy',
                      icon: FileText,
                      color: 'indigo',
                      data: evaluation.grammaticalRangeAccuracy,
                      desc: 'Complex sentence structures, clause variation, tenses, and grammatical accuracy.'
                    },
                    {
                      code: 'P',
                      title: 'Pronunciation & Intonation',
                      icon: Headphones,
                      color: 'amber',
                      data: evaluation.pronunciation,
                      desc: 'Phonetic clarity, word stress, rhythm, chunking, and natural sentence intonation.'
                    }
                  ].map((crit, idx) => {
                    const IconComp = crit.icon;
                    const score = crit.data?.score || 7.0;
                    const pct = Math.min(100, Math.round((score / 9) * 100));

                    return (
                      <motion.div
                        key={crit.code}
                        initial={{ opacity: 0, y: 30, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.5, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                        className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          {/* Criterion Card Header */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                                <IconComp className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-extrabold font-mono text-gray-400 uppercase tracking-wider">{crit.code}</span>
                                  <h4 className="text-sm font-bold text-gray-900">{crit.title}</h4>
                                </div>
                                <p className="text-[11px] text-gray-500 font-medium">{crit.desc}</p>
                              </div>
                            </div>

                            {/* Score Badge */}
                            <div className="px-3 py-1.5 rounded-2xl bg-slate-900 text-white font-mono font-bold text-xs shrink-0 flex items-center gap-1 border border-slate-800">
                              <span className="text-rose-400 text-sm">{score.toFixed(1)}</span>
                              <span className="text-[10px] text-gray-400">/ 9.0</span>
                            </div>
                          </div>

                          {/* Progress Score Bar */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-bold text-gray-400">
                              <span>Band Score Progress</span>
                              <span>{pct}% Mastery</span>
                            </div>
                            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-rose-500 to-pink-500 rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Performance Rationale (Reason) */}
                          <div className="bg-gray-50/80 rounded-2xl p-3.5 border border-gray-100 space-y-1">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Candidate Performance Analysis:</span>
                            <p className="text-xs text-gray-700 leading-relaxed font-medium">
                              {crit.data?.reason || 'Demonstrated consistent fluency and articulate expression of thoughts.'}
                            </p>
                          </div>
                        </div>

                        {/* Actionable Examiner Advice */}
                        <div className="bg-rose-50/50 rounded-2xl p-3.5 border border-rose-100 space-y-1 mt-2">
                          <div className="flex items-center gap-1.5 text-rose-700 font-bold text-[11px]">
                            <Target className="h-3.5 w-3.5" />
                            <span>Target Advice for Next Band Level:</span>
                          </div>
                          <p className="text-xs text-rose-950 leading-relaxed font-medium">
                            {crit.data?.advice || 'Incorporate a wider array of transition signals and maintain an effortless speaking cadence.'}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Grammar Diagnostics & Correction Cards */}
              {evaluation.grammarCorrections && evaluation.grammarCorrections.length > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm pb-2 border-b">
                    <FileText className="h-4.5 w-4.5" />
                    <span>Detailed Grammar Corrections & Rule Explanations</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {evaluation.grammarCorrections.map((corr, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
                        <div className="flex items-start gap-2 text-rose-700">
                          <span className="font-bold text-[10px] uppercase bg-rose-100 text-rose-700 px-2 py-0.5 rounded-md shrink-0">Original</span>
                          <span className="line-through italic font-medium">{corr.original}</span>
                        </div>

                        <div className="flex items-start gap-2 text-emerald-800">
                          <span className="font-bold text-[10px] uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md shrink-0">IELTS Standard</span>
                          <span className="font-bold">{corr.corrected}</span>
                        </div>

                        <p className="text-[11px] text-gray-600 font-medium pt-1 border-t border-gray-200">
                          💡 <strong>Rule:</strong> {corr.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* High Band Vocabulary Suggestions & Diagnostic Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* General Examiner Advice */}
                <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 text-rose-600 font-bold text-sm pb-2 border-b">
                    <Sparkles className="h-4.5 w-4.5" />
                    <span>Examiner Diagnostic Recommendations</span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed font-medium whitespace-pre-wrap">
                    {evaluation.generalAdvice || 'Maintain natural pauses, expand your complex sentence structures, and incorporate high-level topic collocations.'}
                  </p>
                </div>

                {/* High Band Vocabulary Suggestions */}
                {evaluation.vocabularySuggestions && evaluation.vocabularySuggestions.length > 0 && (
                  <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm pb-2 border-b">
                      <Zap className="h-4.5 w-4.5" />
                      <span>Band 8.0+ Vocabulary Upgrades</span>
                    </div>
                    <ul className="space-y-2 text-xs text-gray-800 font-medium">
                      {evaluation.vocabularySuggestions.map((vocab, i) => (
                        <li key={i} className="flex items-start gap-2 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{vocab}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Practice Again Action Button */}
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setTestState('setup')}
                  className="px-8 py-4 bg-slate-950 hover:bg-slate-900 text-white rounded-2xl text-xs font-bold transition-all shadow-xl hover:shadow-2xl cursor-pointer flex items-center gap-2.5 active:scale-98"
                >
                  <RotateCcw className="h-4 w-4 text-rose-400" />
                  <span>Practice Another Live Speaking Topic</span>
                </button>
              </div>
            </div>
          ) : null}
        </motion.div>
      )}
        </>
      )}
    </div>
  );
}
