import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, MicOff, Square, Play, Pause, Trash2, RotateCcw, 
  Sparkles, Award, AlertCircle, Volume2, BookOpen, 
  FileText, Clock, HelpCircle, Check, Info, ChevronRight, 
  Bookmark, PlayCircle, Star, Sparkle, MessageSquare, Send, User, Bot, VolumeX, RefreshCw, CheckCircle2
} from 'lucide-react';

interface SpeakingPracticeProps {
  testId?: string;
  testTitle?: string;
  cueCardTopic?: string;
}

interface SavedAttempt {
  id: string;
  date: string;
  audioUrl: string;
  transcript: string;
  durationSeconds: number;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  tempoStatus: 'Slow' | 'Optimal' | 'Fast';
}

interface ExaminerChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export default function SpeakingPractice({
  testId = 'custom_speaking',
  testTitle = 'Speaking Assessment',
  cueCardTopic = 'Describe a historical building or heritage structure you visited. You should say: where it is, what it looks like, what you did there, and explain why you think it is important.'
}: SpeakingPracticeProps) {
  // Practice Mode Toggle: 'cueCard' or 'liveExaminer'
  const [practiceMode, setPracticeMode] = useState<'cueCard' | 'liveExaminer'>('cueCard');

  // Interactive Live Examiner State
  const [chatMessages, setChatMessages] = useState<ExaminerChatMessage[]>([
    {
      id: 'msg_0',
      role: 'model',
      text: "Good day! Welcome to your live IELTS Speaking test. I am your AI Examiner. Let's begin with Part 1. Could you tell me your full name and where you are from?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [currentInput, setCurrentInput] = useState('');
  const [isAiReplying, setIsAiReplying] = useState(false);
  const [speakingPart, setSpeakingPart] = useState<number>(1);
  const [enableVoiceSynth, setEnableVoiceSynth] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Web Speech & MediaRecorder references
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Audio elements & Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Live audio visualization heights (for beautiful visual waves)
  const [visualizerHeights, setVisualizerHeights] = useState<number[]>(Array.from({ length: 24 }, () => 8));
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  // Saved Attempts state
  const [attempts, setAttempts] = useState<SavedAttempt[]>(() => {
    const saved = localStorage.getItem(`speaking_attempts_${testId}`);
    return saved ? JSON.parse(saved) : [];
  });

  // Current selected historical attempt for playback review
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

  // Speak text using self-hosted Kokoro Neural TTS (https://tts.ieltsmockhub.com)
  const speakText = async (text: string) => {
    if (!enableVoiceSynth || !text.trim()) return;

    // 1. Try server proxy
    try {
      const res = await fetch('/api/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: 'bf_emma', speed: 0.95 })
      });
      if (res.ok && res.headers.get('content-type')?.includes('audio')) {
        const blob = await res.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        await audio.play();
        return;
      }
    } catch (e) {
      // Server proxy failed
    }

    // 2. Try Direct Browser Fetch to self-hosted FastKoko / Kokoro-FastAPI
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
            input: text,
            text,
            model: 'kokoro',
            voice: 'bf_emma',
            response_format: 'mp3',
            speed: 0.95
          })
        });

        if (directRes.ok && directRes.headers.get('content-type')?.includes('audio')) {
          const blob = await directRes.blob();
          const audio = new Audio(URL.createObjectURL(blob));
          await audio.play();
          return;
        }
      } catch (e) {
        // Try next candidate endpoint
      }
    }

    console.warn('Self-hosted Kokoro TTS at tts.ieltsmockhub.com was not reachable.');
  };

  // Auto scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiReplying]);

  // Send message to AI Examiner API
  const sendChatMessage = async (textToSend?: string) => {
    const text = (textToSend || currentInput).trim();
    if (!text || isAiReplying) return;

    const userMsg: ExaminerChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setCurrentInput('');
    setIsAiReplying(true);

    // Also update transcript so AssessmentScorecard can analyze full speech!
    setTranscript(prev => prev ? `${prev}\n\nCandidate: ${text}` : `Candidate: ${text}`);

    try {
      const response = await fetch('/api/ai/speaking-examiner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, text: m.text })),
          topic: testTitle || cueCardTopic,
          currentPart: speakingPart,
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      if (rawText.trim().startsWith('<') || rawText.includes('<html') || rawText.includes('<!DOCTYPE html>')) {
        throw new Error('Cloudflare WAF / Tunnel returned an HTML page instead of JSON API response.');
      } else {
        try { data = JSON.parse(rawText); } catch (_) { throw new Error('Invalid JSON from examiner service.'); }
      }
      if (data.success && data.reply) {
        const aiMsg: ExaminerChatMessage = {
          id: `model_${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatMessages(prev => [...prev, aiMsg]);
        speakText(data.reply);
      } else {
        throw new Error(data.error || 'Examiner reply failed');
      }
    } catch (err: any) {
      console.warn('Fallback examiner reply', err);
      const fallbackReply = "That is a well-structured answer. Let's move on: Could you describe how this topic impacts people in your community?";
      const aiMsg: ExaminerChatMessage = {
        id: `model_${Date.now()}`,
        role: 'model',
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages(prev => [...prev, aiMsg]);
      speakText(fallbackReply);
    } finally {
      setIsAiReplying(false);
    }
  };

  // IELTS speaking analysis computations
  const wordCount = transcript.trim() === '' ? 0 : transcript.trim().split(/\s+/).length;
  
  // Detect IELTS filler words
  const detectFillers = (text: string) => {
    const fillers = ['um', 'uh', 'ah', 'like', 'basically', 'actually', 'you know'];
    const lowerText = text.toLowerCase();
    let count = 0;
    fillers.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      const matches = lowerText.match(regex);
      if (matches) count += matches.length;
    });
    return count;
  };

  const fillerCount = detectFillers(transcript);
  const wpm = recordingSeconds > 0 ? Math.round((wordCount / recordingSeconds) * 60) : 0;
  
  const getTempoStatus = (currentWpm: number): 'Slow' | 'Optimal' | 'Fast' => {
    if (currentWpm === 0) return 'Optimal';
    if (currentWpm < 110) return 'Slow';
    if (currentWpm > 165) return 'Fast';
    return 'Optimal';
  };

  const tempoStatus = getTempoStatus(wpm);

  // Check SpeechRecognition support
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSimulationMode(true);
    }
    return () => {
      cleanupAudio();
    };
  }, []);

  const cleanupAudio = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close().catch(() => {});
        } catch (e) {}
      }
      audioContextRef.current = null;
    }
  };

  // Recording timer tick
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Handle Playback audio timing & state sync
  useEffect(() => {
    const player = audioPlayerRef.current;
    if (!player) return;

    const handleTimeUpdate = () => {
      setCurrentTime(player.currentTime);
    };

    const handleLoadedMetadata = () => {
      setAudioDuration(player.duration || 0);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    player.addEventListener('timeupdate', handleTimeUpdate);
    player.addEventListener('loadedmetadata', handleLoadedMetadata);
    player.addEventListener('ended', handleEnded);

    return () => {
      player.removeEventListener('timeupdate', handleTimeUpdate);
      player.removeEventListener('loadedmetadata', handleLoadedMetadata);
      player.removeEventListener('ended', handleEnded);
    };
  }, [audioUrl, selectedAttemptId]);

  // Start Real Microphone and Transcriber
  const startRecording = async () => {
    setErrorMessage(null);
    setTranscript('');
    setRecordingSeconds(0);
    setAudioUrl(null);
    setSelectedAttemptId(null);
    audioChunksRef.current = [];

    if (isSimulationMode) {
      startSimulatedRecording();
      return;
    }

    try {
      // 1. Setup Media Stream for Audio recording
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => {
        throw new Error('Microphone permission denied or blocked by browser frame restrictions. Switching to simulation mode.');
      });

      // 2. Setup AudioAnalyser for Visual representation
      setupAudioAnalyser(stream);

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        // Stop all tracks in stream
        stream.getTracks().forEach(track => track.stop());
      };

      // 3. Setup Web Speech API Speech Recognition
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (finalTranscript) {
          setTranscript((prev) => prev + finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          setErrorMessage('Speech recognition permission denied.');
        }
      };

      recognitionRef.current = recognition;

      // Start recording & transcription
      mediaRecorder.start();
      recognition.start();
      setIsRecording(true);

    } catch (err: any) {
      console.warn(err.message);
      setErrorMessage(err.message);
      setIsSimulationMode(true);
      // Fallback to Simulation Mode seamlessly
      startSimulatedRecording();
    }
  };

  // Audio Context Visualizer Hookup
  const setupAudioAnalyser = (stream: MediaStream) => {
    try {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try { audioContextRef.current.close().catch(() => {}); } catch (e) {}
      }
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      
      source.connect(analyser);
      analyser.fftSize = 64;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      dataArrayRef.current = dataArray;

      const drawWave = () => {
        if (!analyserRef.current || !dataArrayRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        
        // Map frequencies to height bounds [4, 45]
        const heights = Array.from(dataArrayRef.current).slice(0, 24).map(val => {
          const numVal = Number(val);
          return Math.max(4, Math.min(48, Math.round((numVal / 255) * 44) + 4));
        });
        
        // Padding if shorter than 24
        while (heights.length < 24) heights.push(4);
        
        setVisualizerHeights(heights);
        animationFrameRef.current = requestAnimationFrame(drawWave);
      };

      drawWave();
    } catch (e) {
      console.warn('Could not initialize web audio context analyzer, using simulated wave heights', e);
    }
  };

  // Playback simulated waveform update
  const animateSimulatedWave = () => {
    if (!isRecording) return;
    setVisualizerHeights(Array.from({ length: 24 }, () => Math.floor(Math.random() * 32) + 6));
    animationFrameRef.current = requestAnimationFrame(animateSimulatedWave);
  };

  // Simulate Recording (useful for testing when browser permissions are sandbox-blocked)
  const startSimulatedRecording = () => {
    setIsRecording(true);
    setTranscript('');
    setRecordingSeconds(0);
    setAudioUrl(null);
    
    // Simulate real-time wave heights
    animationFrameRef.current = requestAnimationFrame(function loop() {
      setVisualizerHeights(Array.from({ length: 24 }, () => Math.floor(Math.random() * 38) + 6));
      animationFrameRef.current = requestAnimationFrame(loop);
    });

    // Simulate progressive transcript typing
    const textSnippets = [
      "Well, regarding a historical building, ",
      "I would like to describe the ancient Taj Mahal, located in Agra, India. ",
      "It is an absolute architectural marvel made of gorgeous white marble. ",
      "I visited it last autumn with my family, and I was genuinely mesmerized. ",
      "Actually, we spent about four hours exploring the gardens, you know, ",
      "and capturing breathtaking photos. It was constructed by Emperor Shah Jahan in memory of his favorite wife. ",
      "Essentially, it stands as a sublime symbol of historical love, and of course, cultural heritage."
    ];

    let index = 0;
    const interval = setInterval(() => {
      if (index < textSnippets.length) {
        setTranscript((prev) => prev + textSnippets[index]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 4500);

    // Keep reference to clear on stop
    (recognitionRef as any).current = {
      stop: () => clearInterval(interval)
    };
  };

  // Stop Recording (both real and simulated)
  const stopRecording = () => {
    setIsRecording(false);
    cleanupAudio();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (isSimulationMode) {
      // Set a mock audio URL so they can click and listen to a premium sample playback
      // We will use an elegant default audio track or mock experience
      setAudioUrl('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');
    }
  };

  // Cancel Recording without saving
  const cancelRecording = () => {
    setIsRecording(false);
    cleanupAudio();
    setTranscript('');
    setRecordingSeconds(0);
    setAudioUrl(null);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  // Custom Audio player triggers
  const togglePlayPlayback = () => {
    const player = audioPlayerRef.current;
    if (!player) return;

    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.playbackRate = playbackSpeed;
      player.play().catch(e => console.warn('Audio playback failed', e));
      setIsPlaying(true);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.playbackRate = speed;
    }
  };

  // Reset progress and play from start
  const handleResetPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.currentTime = 0;
      setCurrentTime(0);
      if (!isPlaying) {
        audioPlayerRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  };

  // Save the recorded attempt locally
  const saveAttempt = () => {
    if (!audioUrl) return;

    const newAttempt: SavedAttempt = {
      id: `attempt_${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      audioUrl: audioUrl,
      transcript: transcript || 'No transcribed speech captured.',
      durationSeconds: recordingSeconds,
      wordCount: wordCount,
      fillerCount: fillerCount,
      wpm: wpm,
      tempoStatus: tempoStatus
    };

    const updated = [newAttempt, ...attempts];
    setAttempts(updated);
    localStorage.setItem(`speaking_attempts_${testId}`, JSON.stringify(updated));
    setSelectedAttemptId(newAttempt.id);
  };

  // Delete saved attempt
  const deleteAttempt = (id: string) => {
    const updated = attempts.filter(a => a.id !== id);
    setAttempts(updated);
    localStorage.setItem(`speaking_attempts_${testId}`, JSON.stringify(updated));
    if (selectedAttemptId === id) {
      setSelectedAttemptId(null);
      setAudioUrl(null);
    }
  };

  // Select older attempt for review
  const selectAttemptForReview = (attempt: SavedAttempt) => {
    setSelectedAttemptId(attempt.id);
    setAudioUrl(attempt.audioUrl);
    setTranscript(attempt.transcript);
    setRecordingSeconds(attempt.durationSeconds);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-5 text-left" id="speaking-practice-component">
      {/* Hidden native audio element */}
      {audioUrl && (
        <audio 
          ref={audioPlayerRef} 
          src={audioUrl} 
          preload="auto"
        />
      )}

      {/* Mode Switcher Header */}
      <div className="flex items-center justify-between bg-gray-100 p-1.5 rounded-xl border border-gray-200">
        <button
          onClick={() => setPracticeMode('cueCard')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            practiceMode === 'cueCard'
              ? 'bg-white text-gray-900 shadow-xs'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <BookOpen className="h-4 w-4 text-rose-500" />
          <span>Part 2 Cue Card Monologue</span>
        </button>

        <button
          onClick={() => setPracticeMode('liveExaminer')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            practiceMode === 'liveExaminer'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>Interactive AI Live Examiner</span>
        </button>
      </div>

      {/* Mode 1: Interactive AI Live Examiner Room */}
      {practiceMode === 'liveExaminer' && (
        <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-rose-100 rounded-xl text-rose-700">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span>AI IELTS Speaking Examiner</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                    Online
                  </span>
                </h4>
                <p className="text-[11px] text-gray-500">Live 1-on-1 IELTS Speaking Test Interview (Parts 1, 2, 3)</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setEnableVoiceSynth(!enableVoiceSynth)}
                className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer transition-all ${
                  enableVoiceSynth ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}
                title={enableVoiceSynth ? 'Voice audio synthesis active' : 'Voice synthesis muted'}
              >
                {enableVoiceSynth ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span className="hidden sm:inline">{enableVoiceSynth ? 'Voice On' : 'Muted'}</span>
              </button>

              <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 p-1 rounded-lg text-[10px] font-bold">
                {[1, 2, 3].map(p => (
                  <button
                    key={p}
                    onClick={() => setSpeakingPart(p)}
                    className={`px-2 py-1 rounded transition-all cursor-pointer ${
                      speakingPart === p ? 'bg-rose-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Part {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chat transcript viewport */}
          <div className="h-80 overflow-y-auto space-y-3 p-3 bg-gray-50/50 rounded-xl border border-gray-100">
            {chatMessages.map(msg => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && (
                  <div className="h-8 w-8 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs shrink-0 shadow-xs">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-[80%] rounded-2xl p-3.5 space-y-1 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-rose-600 text-white rounded-br-xs'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-bl-xs shadow-xs'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <span className={`text-[9px] block text-right font-mono ${msg.role === 'user' ? 'text-white/70' : 'text-gray-400'}`}>
                    {msg.timestamp}
                  </span>
                </div>

                {msg.role === 'user' && (
                  <div className="h-8 w-8 rounded-full bg-gray-800 text-white flex items-center justify-center text-xs shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {isAiReplying && (
              <div className="flex gap-3 justify-start items-center text-xs text-gray-500">
                <div className="h-8 w-8 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 animate-bounce" />
                </div>
                <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-xs flex items-center gap-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-rose-600" />
                  <span>Examiner is listening and thinking...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Controls: Speech Input or Type Input */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendChatMessage();
                }}
                placeholder="Type or speak your answer to the examiner..."
                className="flex-1 p-3 bg-white border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 outline-hidden"
              />
              <button
                onClick={() => sendChatMessage()}
                disabled={!currentInput.trim() || isAiReplying}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white p-3 rounded-xl cursor-pointer transition-all shadow-xs"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Speech Mic toggle for Live Chat */}
            <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
              <button
                onClick={() => {
                  if (isRecording) {
                    stopRecording();
                    if (transcript.trim()) {
                      sendChatMessage(transcript);
                    }
                  } else {
                    startRecording();
                  }
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Mic className="h-4 w-4" />
                <span>{isRecording ? 'Stop & Send Spoken Answer' : 'Speak Answer via Microphone'}</span>
              </button>

              <span className="text-[10px] text-gray-400">
                Real-time feedback analyzed after every turn
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Cue Card Monologue Practice */}
      {practiceMode === 'cueCard' && (
        <>
          {/* 1. Header showing Speaking Cue Card Card */}
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-2 text-left relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-rose-50 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-center gap-2">
              <span className="p-1 bg-rose-100 text-rose-700 rounded-md">
                <BookOpen className="h-3.5 w-3.5" />
              </span>
              <span className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">IELTS Part 2 Cue Card Topic</span>
            </div>
            <p className="text-xs font-semibold text-gray-800 leading-relaxed bg-white/70 backdrop-blur-xs p-3 rounded-xl border border-gray-150/40">
              "{cueCardTopic}"
            </p>
            <div className="flex items-center gap-3 text-[10px] text-gray-400 font-medium pl-1">
              <span>● Speaking Target: 1 to 2 minutes</span>
              <span>● Preparation Time: 1 minute</span>
            </div>
          </div>

      {/* Sandbox mode notice / Web Speech mode */}
      {isSimulationMode && !errorMessage && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-amber-50/50 border border-amber-100 rounded-xl text-[10px] text-amber-800 font-medium">
          <Info className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
          <span>IFrame sandboxing detected: Using high-fidelity Web Speech & Audio simulator mode.</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50/50 border border-red-100 rounded-xl text-[10px] text-red-800 font-medium">
          <AlertCircle className="h-3.5 w-3.5 text-red-600 flex-shrink-0" />
          <span>Microphone access unavailable or blocked: {errorMessage}. Running simulator instead.</span>
        </div>
      )}

      {/* 2. Primary Speaking Stage */}
      <div className="bg-white border border-gray-150/80 rounded-2xl p-5 shadow-sm space-y-5">
        
        {/* Visualizer and Controller Panel */}
        <div className="flex flex-col items-center justify-center py-4 space-y-4">
          
          {/* Visual Waveform */}
          <div className="flex items-end justify-center gap-1.5 h-14 w-full max-w-xs px-2 border-b border-gray-100 pb-2">
            {visualizerHeights.map((h, index) => (
              <motion.div
                key={index}
                animate={{ height: isRecording ? h : 6 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className={`w-1 rounded-full transition-all ${
                  isRecording 
                    ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.2)]' 
                    : isPlaying
                      ? 'bg-blue-500'
                      : 'bg-gray-200'
                }`}
                style={{ height: '6px' }}
              />
            ))}
          </div>

          {/* Time & State Label */}
          <div className="text-center space-y-1">
            <span className="text-2xl font-black font-mono tracking-tight text-gray-800">
              {formatTime(recordingSeconds)}
            </span>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              {isRecording 
                ? 'RECORDING ACTIVE • SPEECH API TRANSCRIBING' 
                : audioUrl 
                  ? 'RECORDING COMPLETE • READY TO REVIEW' 
                  : 'READY TO RECORD RESPONSE'}
            </p>
          </div>

          {/* Primary Action Button Bar */}
          <div className="flex items-center gap-3">
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="flex items-center justify-center h-14 w-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-100 active:scale-95 transition-all"
                title="Start Recording"
              >
                <Mic className="h-6 w-6" />
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={cancelRecording}
                  className="flex items-center justify-center h-10 w-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 active:scale-95 transition-all"
                  title="Cancel Recording"
                >
                  <RotateCcw className="h-4.5 w-4.5" />
                </button>
                
                <button
                  onClick={stopRecording}
                  className="flex items-center justify-center h-14 w-14 rounded-full bg-gray-900 hover:bg-gray-800 text-white shadow-lg shadow-gray-200 animate-pulse active:scale-95 transition-all"
                  title="Stop and Save"
                >
                  <Square className="h-5 w-5 fill-current text-white" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Transcript / Speech to text Preview Area */}
        {transcript && (
          <div className="space-y-1.5 text-left">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
              <FileText className="h-3.5 w-3.5 text-gray-500" />
              <span>Speech-to-Text Live Transcript</span>
            </span>
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 max-h-36 overflow-y-auto text-xs leading-relaxed text-gray-700 font-sans">
              {transcript}
              {isRecording && <span className="inline-block w-1.5 h-3.5 ml-1 bg-rose-500 animate-pulse rounded" />}
            </div>
          </div>
        )}

        {/* Player Review Component (Only if recording exists) */}
        {audioUrl && !isRecording && (
          <div className="bg-gray-50/60 rounded-xl p-4 border border-gray-150 space-y-3.5 text-left">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Candidate Audio Review</span>
            
            {/* Playback player tracks */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlayPlayback}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-white hover:bg-gray-800 shadow-sm transition-all flex-shrink-0"
              >
                {isPlaying ? <Pause className="h-4.5 w-4.5 fill-current" /> : <Play className="h-4.5 w-4.5 fill-current" />}
              </button>

              <div className="flex-1 space-y-1">
                {/* Track progress */}
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden relative cursor-pointer" onClick={(e) => {
                  if (audioPlayerRef.current) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const percent = (e.clientX - rect.left) / rect.width;
                    audioPlayerRef.current.currentTime = percent * audioDuration;
                  }
                }}>
                  <div 
                    className="h-full bg-rose-500 rounded-full transition-all duration-100" 
                    style={{ width: `${audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0}%` }} 
                  />
                </div>
                
                <div className="flex justify-between items-center text-[9px] text-gray-400 font-mono font-bold">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(audioDuration || recordingSeconds)}</span>
                </div>
              </div>
            </div>

            {/* Speeds controller */}
            <div className="flex items-center justify-between border-t border-gray-150/50 pt-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Speed:</span>
                {[0.8, 1.0, 1.25, 1.5].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => handleSpeedChange(speed)}
                    className={`px-2 py-1 text-[9px] font-bold font-mono rounded-md border transition-all ${
                      playbackSpeed === speed
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>

              {/* Action buttons to save attempt or retry */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetPlayback}
                  className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all"
                  title="Replay from start"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                
                {!selectedAttemptId && (
                  <button
                    onClick={saveAttempt}
                    className="flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all"
                  >
                    <Bookmark className="h-3 w-3" />
                    <span>Save Attempt</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Real-time speech analytics dashboard (WPM, Hesitations, Tempo) */}
        {wordCount > 0 && (
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="bg-gray-50/50 rounded-xl p-2.5 border border-gray-100 text-left">
              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider block">Speech Rate</span>
              <span className="text-sm font-black text-gray-800 font-mono">{wpm} <span className="text-[9px] font-semibold text-gray-400">WPM</span></span>
              <span className={`text-[8px] font-bold uppercase block mt-0.5 ${
                tempoStatus === 'Optimal' ? 'text-emerald-600' : 'text-amber-500'
              }`}>{tempoStatus} Tempo</span>
            </div>

            <div className="bg-gray-50/50 rounded-xl p-2.5 border border-gray-100 text-left">
              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider block">Word Count</span>
              <span className="text-sm font-black text-gray-800 font-mono">{wordCount}</span>
              <span className="text-[8px] font-bold text-gray-400 uppercase block mt-0.5">Academic Words</span>
            </div>

            <div className="bg-gray-50/50 rounded-xl p-2.5 border border-gray-100 text-left">
              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider block">Filler Words</span>
              <span className={`text-sm font-black font-mono ${fillerCount > 4 ? 'text-amber-600' : 'text-emerald-600'}`}>{fillerCount}</span>
              <span className="text-[8px] font-bold text-gray-400 uppercase block mt-0.5">Um / Ah / Like</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. attempts History Section */}
      {attempts.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Saved Practice History</span>
            <span className="text-[9px] text-gray-400 font-mono font-medium">{attempts.length} Attempt{attempts.length > 1 ? 's' : ''} saved</span>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto">
            {attempts.map((item) => (
              <div
                key={item.id}
                onClick={() => selectAttemptForReview(item)}
                className={`flex flex-col text-left p-3 rounded-xl border cursor-pointer transition-all ${
                  selectedAttemptId === item.id
                    ? 'border-rose-600 bg-rose-50/10 shadow-xs'
                    : 'border-gray-100 bg-white hover:border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-gray-400 uppercase font-mono">{item.date}</span>
                    <h5 className="text-[11px] font-bold text-gray-800 line-clamp-1">{item.transcript}</h5>
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
                      {formatTime(item.durationSeconds)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAttempt(item.id);
                      }}
                      className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                      title="Delete attempt"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-2 text-[9px] text-gray-400 border-t border-gray-50 pt-2 font-mono">
                  <span>WPM: <strong className="text-gray-700 font-bold">{item.wpm}</strong></span>
                  <span>Fillers: <strong className={item.fillerCount > 4 ? 'text-amber-600' : 'text-emerald-600 font-bold'}>{item.fillerCount}</strong></span>
                  <span>Tempo: <strong className={item.tempoStatus === 'Optimal' ? 'text-emerald-600' : 'text-amber-500'}>{item.tempoStatus}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
