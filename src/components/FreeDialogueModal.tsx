import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Mic, MicOff, Send, Volume2, Sparkles, RefreshCw, 
  Bot, User, MessageSquare, VolumeX, Shuffle, CheckCircle2, AlertCircle, Play, Pause, Globe, ArrowRight, Lightbulb
} from 'lucide-react';

interface FreeDialogueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DialogueMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isSynthesizing?: boolean;
}

const SAMPLE_TOPICS = [
  "If you could travel anywhere in the world right now, where would you go?",
  "What is your opinion on artificial intelligence in daily life?",
  "Describe your ideal weekend routine for relaxing.",
  "What is a movie or book that left a deep impression on you?",
  "How do you stay motivated when learning a new skill?",
  "If you had $1,000,000 to spend in 24 hours, what would you buy?",
  "What is your favorite dish and what makes it special?",
  "Do you prefer living in a bustling city or a quiet countryside?",
  "What simple habit has improved your life the most?",
  "How can people better protect the environment in their daily lives?"
];

const KOKORO_VOICES = [
  { id: 'af_heart', name: 'Heart (US Female - Warm & Natural)', accent: 'American' },
  { id: 'bf_emma', name: 'Emma (UK Female - British Accent)', accent: 'British' },
  { id: 'af_bella', name: 'Bella (US Female - Soft)', accent: 'American' },
  { id: 'am_adam', name: 'Adam (US Male - Clear)', accent: 'American' },
  { id: 'bm_george', name: 'George (UK Male - British Accent)', accent: 'British' },
  { id: 'af_alloy', name: 'Alloy (US Female - Dynamic)', accent: 'American' }
];

export default function FreeDialogueModal({ isOpen, onClose }: FreeDialogueModalProps) {
  // Topic selection states
  const [selectedTopic, setSelectedTopic] = useState<string>(SAMPLE_TOPICS[0]);
  const [customTopicInput, setCustomTopicInput] = useState<string>('');
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);

  // Chat conversation states
  const [messages, setMessages] = useState<DialogueMessage[]>([]);
  const [inputQuery, setInputQuery] = useState<string>('');
  const [isProcessingAI, setIsProcessingAI] = useState<boolean>(false);

  // Voice recording & TTS states
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [transcriptText, setTranscriptText] = useState<string>('');
  const [selectedVoice, setSelectedVoice] = useState<string>('bf_emma');
  const [speechRate, setSpeechRate] = useState<number>(0.95);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Speech recognition ref
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll chat to bottom when messages update
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessingAI]);

  // Clean up speech synthesis / audio on unmount or modal close
  useEffect(() => {
    if (!isOpen) {
      stopRecording();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setCurrentlyPlayingId(null);
    }
  }, [isOpen]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscriptText(currentTranscript);
        setInputQuery(currentTranscript);
      };

      rec.onerror = (e: any) => {
        console.warn('Speech recognition error:', e);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Pick a random topic
  const handlePickRandomTopic = () => {
    const remaining = SAMPLE_TOPICS.filter(t => t !== selectedTopic);
    const randomIndex = Math.floor(Math.random() * remaining.length);
    setSelectedTopic(remaining[randomIndex]);
  };

  // Start the dialogue session
  const handleStartDialogue = async () => {
    const topicToUse = customTopicInput.trim() ? customTopicInput.trim() : selectedTopic;
    setIsSessionActive(true);
    setMessages([]);
    setIsProcessingAI(true);
    setAudioError(null);

    // AI greeting turn
    try {
      const res = await fetch('/api/ai/free-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicToUse,
          messages: []
        })
      });

      const data = await res.json();
      const initialGreeting = data.reply || `Hello! I am excited to talk about "${topicToUse}". What are your initial thoughts on this?`;

      const aiMsg: DialogueMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: initialGreeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages([aiMsg]);
      setIsProcessingAI(false);

      // Speak initial greeting with Kokoro Neural TTS
      speakWithKokoro(initialGreeting, aiMsg.id);
    } catch (err: any) {
      console.error('Failed to start dialogue:', err);
      setIsProcessingAI(false);
      const fallbackMsg: DialogueMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: `Hello! Let's discuss "${topicToUse}". Please share what you think about it!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages([fallbackMsg]);
    }
  };

  // Toggle voice recording
  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    if (recognitionRef.current) {
      try {
        setTranscriptText('');
        setInputQuery('');
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (e) {
        console.error('Error starting recording:', e);
      }
    } else {
      alert('Speech recognition is not supported in this browser. You can type your response instead!');
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      setIsRecording(false);
    }
  };

  // Send user message turn to AI model
  const handleSendMessage = async (textToSend?: string) => {
    const userText = (textToSend || inputQuery).trim();
    if (!userText || isProcessingAI) return;

    stopRecording();
    setInputQuery('');
    setTranscriptText('');

    const userMsg: DialogueMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setIsProcessingAI(true);
    setAudioError(null);

    const topicToUse = customTopicInput.trim() || selectedTopic;

    try {
      const res = await fetch('/api/ai/free-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicToUse,
          messages: updatedHistory.map(m => ({ role: m.role, text: m.text }))
        })
      });

      const data = await res.json();
      const aiReply = data.reply || "That is a very interesting point! Could you elaborate a bit more on why you feel that way?";

      const aiMsg: DialogueMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
      setIsProcessingAI(false);

      // Synthesize and auto-play Kokoro Neural TTS
      speakWithKokoro(aiReply, aiMsg.id);
    } catch (err: any) {
      console.error('Dialogue error:', err);
      setIsProcessingAI(false);
      const fallbackReply: DialogueMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: "I agree with your perspective. What else comes to mind when you think about this topic?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, fallbackReply]);
    }
  };

  // Speak text using Kokoro Neural TTS (https://tts.ieltsmockhub.com)
  const speakWithKokoro = async (textToSpeak: string, msgId: string) => {
    if (!textToSpeak) return;

    // Stop currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setCurrentlyPlayingId(msgId);

    // Clean text of markdown
    const cleanText = textToSpeak.replace(/[\*\#\_\`]/g, '').trim();

    // 1. Try server proxy `/api/tts/speak`
    try {
      const res = await fetch('/api/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voice: selectedVoice,
          speed: speechRate
        })
      });

      if (res.ok && res.headers.get('content-type')?.includes('audio')) {
        const audioBlob = await res.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.onended = () => {
          setCurrentlyPlayingId(null);
        };
        audio.onerror = () => {
          setCurrentlyPlayingId(null);
        };

        await audio.play();
        return;
      }
    } catch (e) {
      // Server proxy failed, attempt direct browser fetch
    }

    // 2. Direct browser fetch fallback to tts.ieltsmockhub.com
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
            voice: selectedVoice,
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
            audioRef.current = audio;

            audio.onended = () => {
              setCurrentlyPlayingId(null);
            };
            audio.onerror = () => {
              setCurrentlyPlayingId(null);
            };

            await audio.play();
            return;
          }
        }
      } catch (e) {
        // try next endpoint
      }
    }

    // If TTS failed on all routes
    setCurrentlyPlayingId(null);
    setAudioError('Unable to stream Neural TTS. Please check https://tts.ieltsmockhub.com connection.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-gray-950/70 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[92vh]"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-gray-900 via-indigo-950 to-rose-950 text-white border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30 shadow-inner">
              <MessageSquare className="h-6 w-6 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Open to All
                </h3>
              </div>
              <p className="text-xs text-gray-300 flex items-center gap-1.5 mt-0.5">
                <span>Speak on any topic with AI model</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            title="Close Dialogue Session"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Main Content */}
        {!isSessionActive ? (
          /* TOPIC SELECTION & CONFIGURATION SCREEN */
          <div className="p-6 md:p-8 space-y-6 overflow-y-auto">
            
            {/* Intro Hero Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-pink-50 to-amber-50/60 p-5 border border-rose-100/80">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-rose-500 text-white flex items-center justify-center font-bold flex-shrink-0 shadow-md shadow-rose-200">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-gray-900">
                    Interactive Spoken Conversation Practice
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Pick a random topic or type your own subject of interest! Speak naturally using your microphone, and hear response turns read aloud live with realistic <strong>Neural Voice Synthesis</strong>.
                  </p>
                </div>
              </div>
            </div>

            {/* Random Topic Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-rose-500" /> Choose or Pick a Random Topic:
                </label>
                <button
                  type="button"
                  onClick={handlePickRandomTopic}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all cursor-pointer border border-rose-200 shadow-2xs"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Surprise Me (Random Topic)</span>
                </button>
              </div>

              {/* Sample Topic Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SAMPLE_TOPICS.map((topic, idx) => {
                  const isSelected = selectedTopic === topic && !customTopicInput.trim();
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedTopic(topic);
                        setCustomTopicInput('');
                      }}
                      className={`p-3.5 rounded-2xl text-left text-xs font-medium transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-200 font-semibold scale-[1.01]'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100/80 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className={`h-2 w-2 rounded-full mt-1.5 flex-shrink-0 ${isSelected ? 'bg-white' : 'bg-rose-400'}`} />
                        <span className="leading-snug">{topic}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Topic Input */}
              <div className="pt-2">
                <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                  Or Type Your Own Custom Topic:
                </label>
                <input
                  type="text"
                  placeholder="e.g. My passion for photography, Space exploration, Favorite childhood memories..."
                  value={customTopicInput}
                  onChange={(e) => setCustomTopicInput(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 p-3 text-xs font-medium text-gray-800 outline-none focus:bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all"
                />
              </div>
            </div>

            {/* Voice Configuration Settings */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-3">
              <label className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-rose-500" /> AI Voice Settings:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-gray-600 block mb-1">Neural Voice Model:</span>
                  <select
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs font-semibold text-gray-800 outline-none focus:border-rose-500"
                  >
                    {KOKORO_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-gray-600 block mb-1">Speech Speed: ({speechRate}x)</span>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[10px] text-gray-400 font-bold">0.8x</span>
                    <input
                      type="range"
                      min="0.8"
                      max="1.2"
                      step="0.05"
                      value={speechRate}
                      onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                      className="w-full accent-rose-600 cursor-pointer"
                    />
                    <span className="text-[10px] text-gray-400 font-bold">1.2x</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Launch Session Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleStartDialogue}
                className="w-full py-4 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 hover:from-rose-500 hover:to-pink-600 text-white font-bold text-sm rounded-2xl shadow-lg shadow-rose-200 transition-all transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Start Spoken Session</span>
              </button>
            </div>

          </div>
        ) : (
          /* ACTIVE DIALOGUE CHAT & VOICE INTERFACE */
          <div className="flex flex-col flex-1 overflow-hidden h-[600px]">
            
            {/* Active Topic Banner Bar */}
            <div className="px-6 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-xs font-medium">
              <div className="flex items-center gap-2 truncate pr-4">
                <span className="font-bold text-gray-500 uppercase text-[10px] tracking-wider">Topic:</span>
                <span className="font-bold text-gray-900 truncate">{customTopicInput.trim() || selectedTopic}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSessionActive(false)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 font-semibold text-[11px] transition-all cursor-pointer"
                >
                  Change Topic
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopRecording();
                    if (audioRef.current) {
                      audioRef.current.pause();
                      audioRef.current = null;
                    }
                    setCurrentlyPlayingId(null);
                    setIsSessionActive(false);
                    setMessages([]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1"
                  title="End dialogue practice session immediately without submitting"
                >
                  <X className="h-3 w-3" />
                  <span>End Session</span>
                </button>
              </div>
            </div>

            {/* Audio Error Alert Banner */}
            {audioError && (
              <div className="px-6 py-2 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs font-medium flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span>{audioError}</span>
                </div>
                <button
                  onClick={() => setAudioError(null)}
                  className="text-amber-700 hover:text-amber-900 font-bold underline text-[10px]"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Conversation Messages View */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/50">
              {messages.map((msg) => {
                const isAI = msg.role === 'model';
                const isPlayingThis = currentlyPlayingId === msg.id;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 max-w-[85%] ${isAI ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                  >
                    {/* Avatar Icon */}
                    <div className={`h-9 w-9 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                      isAI 
                        ? 'bg-gradient-to-tr from-rose-500 to-pink-600 text-white' 
                        : 'bg-gray-900 text-white'
                    }`}>
                      {isAI ? <Bot className="h-5 w-5" /> : <User className="h-5 w-5" />}
                    </div>

                    {/* Message Card */}
                    <div className="space-y-1">
                      <div className={`p-4 rounded-2xl shadow-sm border text-xs leading-relaxed ${
                        isAI 
                          ? 'bg-white border-gray-200 text-gray-900 rounded-tl-sm' 
                          : 'bg-rose-600 border-rose-600 text-white font-medium rounded-tr-sm'
                      }`}>
                        <p>{msg.text}</p>
                      </div>

                      {/* Footer Actions & Audio Control */}
                      <div className={`flex items-center gap-2 text-[10px] text-gray-400 font-medium px-1 ${
                        isAI ? 'justify-start' : 'justify-end'
                      }`}>
                        <span>{msg.timestamp}</span>
                        {isAI && (
                          <button
                            type="button"
                            onClick={() => speakWithKokoro(msg.text, msg.id)}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                              isPlayingThis
                                ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-300'
                                : 'bg-gray-100 text-gray-600 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>{isPlayingThis ? 'Speaking...' : 'Replay Audio'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {/* AI Processing Typing Indicator */}
              {isProcessingAI && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-3 max-w-[80%] mr-auto"
                >
                  <div className="h-9 w-9 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Bot className="h-5 w-5 animate-spin" />
                  </div>
                  <div className="p-3.5 bg-white rounded-2xl rounded-tl-sm border border-gray-200 text-xs text-gray-500 flex items-center gap-2 shadow-sm">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce" />
                    </div>
                    <span className="font-semibold text-gray-700">AI model thinking & generating audio...</span>
                  </div>
                </motion.div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Bottom Controls Bar */}
            <div className="p-4 bg-white border-t border-gray-200 space-y-3">
              
              {/* Recording / Real-time Transcript Indicator */}
              {isRecording && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-rose-600 animate-ping" />
                  <span className="text-xs font-bold text-rose-700">Listening to your voice... Speak now!</span>
                  <span className="text-xs text-gray-600 truncate italic">
                    "{transcriptText || 'Listening...'}"
                  </span>
                </div>
              )}

              {/* Input Form */}
              <div className="flex items-center gap-2">
                {/* Mic Record Button */}
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer flex-shrink-0 shadow-sm ${
                    isRecording 
                      ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-300' 
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                  }`}
                  title={isRecording ? 'Stop Recording' : 'Start Voice Recording'}
                >
                  {isRecording ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>

                {/* Text Input */}
                <input
                  type="text"
                  placeholder={isRecording ? "Listening to your voice..." : "Type your message or use the microphone to speak..."}
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendMessage();
                  }}
                  disabled={isProcessingAI}
                  className="flex-1 h-12 rounded-2xl border border-gray-200 bg-gray-50 px-4 text-xs font-medium text-gray-900 outline-none focus:bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all disabled:opacity-50"
                />

                {/* Send Button */}
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={!inputQuery.trim() || isProcessingAI}
                  className="h-12 px-5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs rounded-2xl transition-all cursor-pointer flex items-center gap-2 shadow-md shadow-rose-200"
                >
                  <span>Send</span>
                  <Send className="h-4 w-4" />
                </button>
              </div>

              {/* Status Info */}
              <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 px-1">
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5 inline" /> Neural Voice Engine Active
                </span>
                <span>Click microphone or press Enter to respond</span>
              </div>

            </div>

          </div>
        )}

      </motion.div>
    </div>
  );
}
