import React, { useState } from 'react';
import { 
  CheckCircle2, Sparkles, Award, MessageSquare, Lightbulb, 
  ChevronDown, ChevronUp, FileText, Mic, PenTool, BookOpen, RefreshCw, UserCheck, Sliders, Check, X, AlertTriangle
} from 'lucide-react';
import { WritingEvaluation, SpeakingEvaluation, ReadingEvaluation, CriterionDetail } from '../types';

interface AssessmentScorecardProps {
  module: 'writing' | 'speaking' | 'reading';
  writingEval?: WritingEvaluation;
  speakingEval?: SpeakingEvaluation;
  readingEval?: ReadingEvaluation;
  editable?: boolean;
  onSaveEvaluation?: (evalData: WritingEvaluation | SpeakingEvaluation | ReadingEvaluation) => void;
  studentSubmissionText?: string;
  questionsExplanationKey?: Array<{
    questionNum: number;
    questionText: string;
    type: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export default function AssessmentScorecard({
  module,
  writingEval,
  speakingEval,
  readingEval,
  editable = false,
  onSaveEvaluation,
  studentSubmissionText,
  questionsExplanationKey
}: AssessmentScorecardProps) {
  const isWriting = module === 'writing';
  const isReading = module === 'reading';

  // State for editable inputs
  const [wEval, setWEval] = useState<WritingEvaluation>(
    writingEval || {
      taskAchievement: {
        score: 6.5,
        reason: 'Addresses all parts of the prompt with a clear overview of main ideas.',
        advice: 'Support key statements with more specific data points and relevant details.'
      },
      coherenceCohesion: {
        score: 6.5,
        reason: 'Organizes information logically with clear paragraphing throughout.',
        advice: 'Vary transition phrases to avoid overusing repetitive linkers.'
      },
      lexicalResource: {
        score: 6.5,
        reason: 'Uses an adequate range of vocabulary for the topic with clear word choice.',
        advice: 'Incorporate less common academic vocabulary and collocations.'
      },
      grammaticalRangeAccuracy: {
        score: 6.5,
        reason: 'Uses a mix of simple and complex sentence forms with good punctuation.',
        advice: 'Focus on complex clause structures and avoid minor subject-verb agreement slips.'
      },
      overallBand: 6.5,
      evaluatorType: 'AI',
      evaluatorName: 'IELTS Official Assessment Engine',
      generalAdvice: 'Solid attempt overall. Enhancing lexical variety and data support will raise your score to Band 7.5.'
    }
  );

  const [sEval, setSEval] = useState<SpeakingEvaluation>(
    speakingEval || {
      fluencyCoherence: {
        score: 6.5,
        reason: 'Speaks at length with good momentum and clear topic cohesion.',
        advice: 'Reduce self-correction and hesitation when answering complex Part 3 questions.'
      },
      lexicalResource: {
        score: 6.5,
        reason: 'Displays a good range of vocabulary to express personal opinions and experiences.',
        advice: 'Introduce idiomatic expressions and precise topic-specific words.'
      },
      grammaticalRangeAccuracy: {
        score: 6.5,
        reason: 'Produces frequent error-free complex sentences with clear tense usage.',
        advice: 'Watch out for past tense consistency when narrating past experiences in Part 2.'
      },
      pronunciation: {
        score: 6.5,
        reason: 'Pronunciation is generally clear and intelligible throughout the responses.',
        advice: 'Work on sentence stress and intonation to convey subtle shades of meaning.'
      },
      overallBand: 6.5,
      evaluatorType: 'AI',
      evaluatorName: 'IELTS Official Assessment Engine',
      generalAdvice: 'Confident spoken response. Focus on intonation and complex tense accuracy to hit Band 7.5.'
    }
  );

  const [rEval, setREval] = useState<ReadingEvaluation>(
    readingEval || {
      skimmingMainIdea: {
        score: 7.0,
        reason: 'Accurately matched section headings and identified core paragraph arguments.',
        advice: 'Focus on first and last sentences of dense paragraphs to boost reading speed.'
      },
      scanningDetails: {
        score: 7.5,
        reason: 'Rapidly located dates, proper names, and technical terms across passages.',
        advice: 'Double check singular vs plural word forms during answer transfer.'
      },
      vocabularyParaphrasing: {
        score: 7.0,
        reason: 'Recognized academic synonyms and contextual paraphrasing effectively.',
        advice: 'Watch out for qualifying adjectives like "unlikely" vs "impossible".'
      },
      logicalInference: {
        score: 7.0,
        reason: 'Strong performance on True/False/Not Given questions with minimal trap errors.',
        advice: 'Remember: Not Given means the author did not mention it, not that it is false.'
      },
      overallBand: 7.0,
      correctCount: 30,
      totalQuestions: 40,
      accuracyPercentage: 75,
      evaluatorType: 'AI',
      evaluatorName: 'IELTS Official Reading Engine',
      generalAdvice: 'Excellent Reading test completion! Pay attention to paraphrasing traps to transition into Band 8.5.'
    }
  );

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [showKeyDetails, setShowKeyDetails] = useState(true);
  const [keyFilter, setKeyFilter] = useState<'all' | 'incorrect' | 'correct'>('all');

  // Helper to calculate overall band rounded to nearest 0.5
  const calculateOverall = (scores: number[]): number => {
    const sum = scores.reduce((a, b) => a + b, 0);
    const avg = sum / 4;
    return Math.round(avg * 2) / 2;
  };

  const handleWritingChange = (
    key: keyof Omit<WritingEvaluation, 'overallBand' | 'evaluatorType' | 'evaluatorName' | 'evaluatedAt' | 'generalAdvice'>,
    field: keyof CriterionDetail,
    val: string | number
  ) => {
    const updated = { ...wEval };
    updated[key] = {
      ...updated[key],
      [field]: field === 'score' ? Number(val) : val
    };
    const overall = calculateOverall([
      updated.taskAchievement.score,
      updated.coherenceCohesion.score,
      updated.lexicalResource.score,
      updated.grammaticalRangeAccuracy.score
    ]);
    updated.overallBand = overall;
    setWEval(updated);
    if (onSaveEvaluation) onSaveEvaluation(updated);
  };

  const handleSpeakingChange = (
    key: keyof Omit<SpeakingEvaluation, 'overallBand' | 'evaluatorType' | 'evaluatorName' | 'evaluatedAt' | 'generalAdvice'>,
    field: keyof CriterionDetail,
    val: string | number
  ) => {
    const updated = { ...sEval };
    updated[key] = {
      ...updated[key],
      [field]: field === 'score' ? Number(val) : val
    };
    const overall = calculateOverall([
      updated.fluencyCoherence.score,
      updated.lexicalResource.score,
      updated.grammaticalRangeAccuracy.score,
      updated.pronunciation.score
    ]);
    updated.overallBand = overall;
    setSEval(updated);
    if (onSaveEvaluation) onSaveEvaluation(updated);
  };

  const handleReadingChange = (
    key: keyof Omit<ReadingEvaluation, 'overallBand' | 'correctCount' | 'totalQuestions' | 'accuracyPercentage' | 'evaluatorType' | 'evaluatorName' | 'evaluatedAt' | 'generalAdvice'>,
    field: keyof CriterionDetail,
    val: string | number
  ) => {
    const updated = { ...rEval };
    updated[key] = {
      ...updated[key],
      [field]: field === 'score' ? Number(val) : val
    };
    const overall = calculateOverall([
      updated.skimmingMainIdea.score,
      updated.scanningDetails.score,
      updated.vocabularyParaphrasing.score,
      updated.logicalInference.score
    ]);
    updated.overallBand = overall;
    setREval(updated);
    if (onSaveEvaluation) onSaveEvaluation(updated);
  };

  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalSuccessMsg, setEvalSuccessMsg] = useState<string | null>(null);

  // Real AI evaluation generator via Gemini or Local Ollama API
  const triggerAIEvaluation = async () => {
    setIsGeneratingAI(true);
    setEvalError(null);
    setEvalSuccessMsg(null);
    try {
      if (isWriting) {
        const textToEvaluate = studentSubmissionText?.trim() || '';
        if (!textToEvaluate) {
          throw new Error('Please type or paste an essay draft before requesting AI Band Score Evaluation.');
        }
        const response = await fetch('/api/ai/evaluate-writing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Official IELTS Writing Assessment',
            essay: textToEvaluate,
            taskType: 'Task 2 Essay',
          }),
        });
        const rawText = await response.text();
        let data: any = {};
        if (rawText.trim().startsWith('<') || rawText.includes('<html') || rawText.includes('<!DOCTYPE html>')) {
          throw new Error('Cloudflare WAF / Tunnel returned an HTML page instead of JSON API response. Ensure Cloudflare WAF Skip Rule is active for examiner.ieltsmockhub.com.');
        } else {
          try { data = JSON.parse(rawText); } catch (_) { throw new Error('Invalid JSON response from writing evaluation service.'); }
        }
        if (data.success && data.data) {
          const newWEval: WritingEvaluation = data.data;
          setWEval(newWEval);
          setEvalSuccessMsg(`AI Writing Evaluation completed successfully via ${newWEval.evaluatorName || 'AI Engine'}!`);
          if (onSaveEvaluation) onSaveEvaluation(newWEval);
        } else {
          throw new Error(data.error || 'AI Writing Evaluation failed. Ensure your server or Ollama tunnel is connected.');
        }
      } else if (module === 'speaking') {
        const speechToEvaluate = studentSubmissionText?.trim() || '';
        if (!speechToEvaluate) {
          throw new Error('Please record or type your speaking transcript before requesting AI Band Score Evaluation.');
        }
        const response = await fetch('/api/ai/evaluate-speaking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cueCardTopic: 'IELTS Speaking Candidate Response',
            transcript: speechToEvaluate,
          }),
        });
        const rawText = await response.text();
        let data: any = {};
        if (rawText.trim().startsWith('<') || rawText.includes('<html') || rawText.includes('<!DOCTYPE html>')) {
          throw new Error('Cloudflare WAF / Tunnel returned an HTML page instead of JSON API response. Ensure Cloudflare WAF Skip Rule is active for examiner.ieltsmockhub.com.');
        } else {
          try { data = JSON.parse(rawText); } catch (_) { throw new Error('Invalid JSON response from speaking evaluation service.'); }
        }
        if (data.success && data.data) {
          const newSEval: SpeakingEvaluation = data.data;
          setSEval(newSEval);
          setEvalSuccessMsg(`AI Speaking Evaluation completed successfully via ${newSEval.evaluatorName || 'AI Engine'}!`);
          if (onSaveEvaluation) onSaveEvaluation(newSEval);
        } else {
          throw new Error(data.error || 'AI Speaking Evaluation failed. Ensure your server or Ollama tunnel is connected.');
        }
      }
    } catch (err: any) {
      console.warn('AI evaluation failed:', err);
      setEvalError(err.message || 'AI Evaluation connection failed. Please check network or Ollama connection at examiner.ieltsmockhub.com.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const activeEval = isWriting ? wEval : isReading ? rEval : sEval;

  const criteriaList = isWriting
    ? [
        {
          key: 'taskAchievement' as const,
          code: 'TA/TR',
          title: 'Task Achievement / Response',
          weight: '25%',
          desc: 'Addresses all requirements of the prompt with clear main ideas and supporting detail.',
          data: wEval.taskAchievement
        },
        {
          key: 'coherenceCohesion' as const,
          code: 'CC',
          title: 'Coherence & Cohesion',
          weight: '25%',
          desc: 'Logical structure, paragraphing, and effective use of cohesive devices.',
          data: wEval.coherenceCohesion
        },
        {
          key: 'lexicalResource' as const,
          code: 'LR',
          title: 'Lexical Resource',
          weight: '25%',
          desc: 'Range of vocabulary, word choice precision, spelling, and collocations.',
          data: wEval.lexicalResource
        },
        {
          key: 'grammaticalRangeAccuracy' as const,
          code: 'GRA',
          title: 'Grammatical Range & Accuracy',
          weight: '25%',
          desc: 'Flexibility of grammar, complex sentence structures, and punctuation accuracy.',
          data: wEval.grammaticalRangeAccuracy
        }
      ]
    : isReading
    ? [
        {
          key: 'skimmingMainIdea' as const,
          code: 'SMI',
          title: 'Skimming & Main Idea Gist',
          weight: '25%',
          desc: 'Identifying central themes, matching paragraph headings, and overall text flow.',
          data: rEval.skimmingMainIdea
        },
        {
          key: 'scanningDetails' as const,
          code: 'SD',
          title: 'Scanning for Specific Details',
          weight: '25%',
          desc: 'Locating exact names, dates, technical terms, and factual data rapidly.',
          data: rEval.scanningDetails
        },
        {
          key: 'vocabularyParaphrasing' as const,
          code: 'VP',
          title: 'Vocabulary & Paraphrasing',
          weight: '25%',
          desc: 'Recognizing synonym substitutions, antonyms, and sentence rephrasing.',
          data: rEval.vocabularyParaphrasing
        },
        {
          key: 'logicalInference' as const,
          code: 'LI',
          title: 'Logical Inference & T/F/NG',
          weight: '25%',
          desc: 'Distinguishing explicitly stated claims from missing/contradictory info.',
          data: rEval.logicalInference
        }
      ]
    : [
        {
          key: 'fluencyCoherence' as const,
          code: 'FC',
          title: 'Fluency & Coherence',
          weight: '25%',
          desc: 'Ability to talk continuously without hesitation or self-correction, logical ordering.',
          data: sEval.fluencyCoherence
        },
        {
          key: 'lexicalResource' as const,
          code: 'LR',
          title: 'Lexical Resource',
          weight: '25%',
          desc: 'Flexible and precise use of vocabulary, idioms, and paraphrasing.',
          data: sEval.lexicalResource
        },
        {
          key: 'grammaticalRangeAccuracy' as const,
          code: 'GRA',
          title: 'Grammatical Range & Accuracy',
          weight: '25%',
          desc: 'Range and accuracy of sentence structures and complex clauses.',
          data: sEval.grammaticalRangeAccuracy
        },
        {
          key: 'pronunciation' as const,
          code: 'P',
          title: 'Pronunciation',
          weight: '25%',
          desc: 'Clarity, word/sentence stress, intonation, and intelligibility.',
          data: sEval.pronunciation
        }
      ];

  const currentOverallBand = isWriting ? wEval.overallBand : isReading ? rEval.overallBand : sEval.overallBand;

  // Filter explanations key
  const filteredKey = questionsExplanationKey?.filter(item => {
    if (keyFilter === 'correct') return item.isCorrect;
    if (keyFilter === 'incorrect') return !item.isCorrect;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden space-y-6">
      {/* 1. Scorecard Banner Header */}
      <div className={`p-5 text-white ${
        isWriting 
          ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700' 
          : isReading
          ? 'bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700'
          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-xs">
              {isWriting ? <PenTool className="h-6 w-6 text-white" /> : isReading ? <BookOpen className="h-6 w-6 text-white" /> : <Mic className="h-6 w-6 text-white" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded text-white">
                  {isWriting ? 'Writing Module' : isReading ? 'Reading Module' : 'Speaking Module'}
                </span>
                <span className="text-xs text-white/80">4 Criteria</span>
                <span className="text-[10px] font-semibold bg-black/30 border border-white/20 px-2 py-0.5 rounded-full text-white/90 flex items-center gap-1 font-mono">
                  Engine: {isWriting ? (wEval.evaluatorName || 'Local Ollama') : isReading ? (readingEval?.evaluatorName || 'IELTS Reading Engine') : (sEval.evaluatorName || 'Local Ollama')}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {isWriting ? 'Official Writing Criteria Assessment' : isReading ? 'Official Reading Skills Assessment' : 'Official Speaking Criteria Assessment'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-black/20 p-3 rounded-xl border border-white/10 backdrop-blur-xs shrink-0">
            <div>
              <p className="text-[9px] font-bold text-white/70 uppercase tracking-widest">Overall Band</p>
              <p className="text-2xl font-black text-white">
                Band {currentOverallBand.toFixed(1)}
              </p>
            </div>
            {editable && !isReading && (
              <button
                onClick={triggerAIEvaluation}
                disabled={isGeneratingAI}
                className="bg-white text-gray-900 font-bold text-xs px-3 py-2 rounded-lg shadow hover:bg-gray-100 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`h-3.5 w-3.5 text-amber-500 ${isGeneratingAI ? 'animate-spin' : ''}`} />
                <span>{isGeneratingAI ? 'Analyzing...' : 'Auto-Assess AI'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* AI Evaluation Alert Notice Banners */}
      {evalError && (
        <div className="mx-5 my-3 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 shadow-xs">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs leading-relaxed">
            <div className="font-bold text-amber-950 text-sm mb-1 flex items-center justify-between">
              <span>AI Evaluation Alert Notice</span>
              <button 
                onClick={() => setEvalError(null)} 
                className="text-amber-700 hover:text-amber-950 font-bold text-xs cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p>{evalError}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                onClick={triggerAIEvaluation}
                disabled={isGeneratingAI}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isGeneratingAI ? 'animate-spin' : ''}`} />
                <span>{isGeneratingAI ? 'Retrying AI Evaluation...' : 'Retry AI Evaluation'}</span>
              </button>
              <span className="text-[11px] text-amber-800">
                You can test and verify your connection in Admin Panel &rarr; Server Monitor &rarr; Test Local Ollama.
              </span>
            </div>
          </div>
        </div>
      )}

      {evalSuccessMsg && (
        <div className="mx-5 my-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-900 shadow-xs">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>{evalSuccessMsg}</span>
          </div>
          <button 
            onClick={() => setEvalSuccessMsg(null)} 
            className="text-emerald-700 hover:text-emerald-950 text-xs font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Reading Specific Raw Score Overview Banner */}
      {isReading && (
        <div className="mx-5 p-4 rounded-2xl bg-rose-50/60 border border-rose-100 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold font-mono text-base shadow-xs">
              {rEval.correctCount}
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-rose-800 uppercase tracking-wider block">Raw Score Result</span>
              <span className="font-bold text-gray-900 text-sm">
                {rEval.correctCount} out of {rEval.totalQuestions} Questions Correct
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="bg-white px-3 py-1.5 rounded-xl border border-rose-100 text-center">
              <span className="text-[9px] font-bold text-gray-400 uppercase block">Accuracy Rate</span>
              <span className="font-extrabold text-emerald-600 text-sm">{rEval.accuracyPercentage}%</span>
            </div>

            <div className="bg-white px-3 py-1.5 rounded-xl border border-rose-100 text-center">
              <span className="text-[9px] font-bold text-gray-400 uppercase block">IELTS Band Scale</span>
              <span className="font-extrabold text-rose-600 text-sm">Band {rEval.overallBand.toFixed(1)}</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Criteria Breakdown List */}
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-indigo-600" />
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Four Core Criteria Breakdown (25% Weightage Each)
            </h4>
          </div>
          <span className="text-[11px] text-gray-400 font-medium">
            Evaluator: <strong className="text-gray-700">{activeEval.evaluatorName || 'IELTS Certified Assessor'}</strong>
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {criteriaList.map((crit) => {
            const score = crit.data.score;
            const percentage = Math.min((score / 9.0) * 100, 100);

            return (
              <div 
                key={crit.key} 
                className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3 relative hover:border-indigo-200 transition-all shadow-xs text-left"
              >
                {/* Header line for criterion */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-black text-[10px] tracking-wider">
                      {crit.code}
                    </span>
                    <h5 className="text-xs font-bold text-gray-900">{crit.title}</h5>
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                    {crit.weight}
                  </span>
                </div>

                <p className="text-[11px] text-gray-500 leading-snug">{crit.desc}</p>

                {/* Score bar & Input */}
                <div className="space-y-1.5 bg-white p-2.5 rounded-lg border border-gray-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700">Awarded Score:</span>
                    {editable ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="range"
                          min="0"
                          max="9"
                          step="0.5"
                          value={score}
                          onChange={(e) => {
                            if (isWriting) handleWritingChange(crit.key as any, 'score', e.target.value);
                            else if (isReading) handleReadingChange(crit.key as any, 'score', e.target.value);
                            else handleSpeakingChange(crit.key as any, 'score', e.target.value);
                          }}
                          className="w-24 accent-indigo-600 cursor-pointer"
                        />
                        <select
                          value={score}
                          onChange={(e) => {
                            if (isWriting) handleWritingChange(crit.key as any, 'score', e.target.value);
                            else if (isReading) handleReadingChange(crit.key as any, 'score', e.target.value);
                            else handleSpeakingChange(crit.key as any, 'score', e.target.value);
                          }}
                          className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5 cursor-pointer"
                        >
                          {[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map(num => (
                            <option key={num} value={num}>Band {num.toFixed(1)}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                        Band {score.toFixed(1)} / 9.0
                      </span>
                    )}
                  </div>

                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        score >= 7.0 ? 'bg-emerald-500' : score >= 6.0 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                {/* Reason & Advice Blocks */}
                <div className="space-y-2 text-xs pt-1">
                  {/* Reason Block */}
                  <div className="bg-amber-50/60 rounded-lg p-2.5 border border-amber-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px]">
                      <MessageSquare className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>Reason / Justification:</span>
                    </div>
                    {editable ? (
                      <textarea
                        rows={2}
                        value={crit.data.reason}
                        onChange={(e) => {
                          if (isWriting) handleWritingChange(crit.key as any, 'reason', e.target.value);
                          else if (isReading) handleReadingChange(crit.key as any, 'reason', e.target.value);
                          else handleSpeakingChange(crit.key as any, 'reason', e.target.value);
                        }}
                        className="w-full text-xs p-2 bg-white border border-amber-200 rounded-md focus:ring-1 focus:ring-amber-500 outline-hidden"
                        placeholder="Explain why this band score was awarded..."
                      />
                    ) : (
                      <p className="text-[11px] text-amber-950 leading-relaxed font-normal">
                        {crit.data.reason || 'Sufficient performance shown for this level.'}
                      </p>
                    )}
                  </div>

                  {/* Advice Block */}
                  <div className="bg-emerald-50/60 rounded-lg p-2.5 border border-emerald-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-900 font-bold text-[11px]">
                      <Lightbulb className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Actionable Advice to Next Band:</span>
                    </div>
                    {editable ? (
                      <textarea
                        rows={2}
                        value={crit.data.advice}
                        onChange={(e) => {
                          if (isWriting) handleWritingChange(crit.key as any, 'advice', e.target.value);
                          else if (isReading) handleReadingChange(crit.key as any, 'advice', e.target.value);
                          else handleSpeakingChange(crit.key as any, 'advice', e.target.value);
                        }}
                        className="w-full text-xs p-2 bg-white border border-emerald-200 rounded-md focus:ring-1 focus:ring-emerald-500 outline-hidden"
                        placeholder="Provide specific coaching tips to reach the higher band..."
                      />
                    ) : (
                      <p className="text-[11px] text-emerald-950 leading-relaxed font-normal">
                        {crit.data.advice || 'Continue practicing complex structures and precise vocabulary.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Overall General Feedback Summary */}
        <div className="bg-indigo-50/50 rounded-xl p-4 border border-indigo-100 space-y-2 text-left">
          <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs">
            <CheckCircle2 className="h-4 w-4 text-indigo-600" />
            <span>Overall Examiner / AI Summary:</span>
          </div>
          {editable ? (
            <textarea
              rows={2}
              value={activeEval.generalAdvice || ''}
              onChange={(e) => {
                if (isWriting) {
                  const updated = { ...wEval, generalAdvice: e.target.value };
                  setWEval(updated);
                  if (onSaveEvaluation) onSaveEvaluation(updated);
                } else if (isReading) {
                  const updated = { ...rEval, generalAdvice: e.target.value };
                  setREval(updated);
                  if (onSaveEvaluation) onSaveEvaluation(updated);
                } else {
                  const updated = { ...sEval, generalAdvice: e.target.value };
                  setSEval(updated);
                  if (onSaveEvaluation) onSaveEvaluation(updated);
                }
              }}
              className="w-full text-xs p-2.5 bg-white border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
              placeholder="Provide overall coaching summary..."
            />
          ) : (
            <p className="text-xs text-indigo-950 leading-relaxed">
              {activeEval.generalAdvice || 'General diagnostic completed. Keep reviewing the detailed advice above to achieve your target IELTS score.'}
            </p>
          )}
        </div>

        {/* Reading Question Explanations Key Accordion */}
        {isReading && questionsExplanationKey && questionsExplanationKey.length > 0 && (
          <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-200 space-y-4 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-rose-600" />
                <h4 className="text-xs font-bold text-gray-900">Detailed Answer Key & Rationale</h4>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="flex bg-white rounded-lg p-0.5 border border-gray-200 text-[10px] font-bold">
                  <button
                    onClick={() => setKeyFilter('all')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${keyFilter === 'all' ? 'bg-rose-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    All ({questionsExplanationKey.length})
                  </button>
                  <button
                    onClick={() => setKeyFilter('incorrect')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${keyFilter === 'incorrect' ? 'bg-rose-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    Wrong ({questionsExplanationKey.filter(q => !q.isCorrect).length})
                  </button>
                  <button
                    onClick={() => setKeyFilter('correct')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${keyFilter === 'correct' ? 'bg-rose-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    Correct ({questionsExplanationKey.filter(q => q.isCorrect).length})
                  </button>
                </div>

                <button
                  onClick={() => setShowKeyDetails(!showKeyDetails)}
                  className="p-1 rounded bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 cursor-pointer"
                >
                  {showKeyDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {showKeyDetails && (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {filteredKey && filteredKey.length > 0 ? (
                  filteredKey.map((item) => (
                    <div key={item.questionNum} className="p-3 bg-white rounded-xl border border-gray-200 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Question {item.questionNum} • {item.type}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold flex items-center gap-1 uppercase ${
                          item.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {item.isCorrect ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                          {item.isCorrect ? 'Correct' : 'Incorrect'}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-gray-800">{item.questionText}</p>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 p-2 rounded-lg border border-gray-100 font-mono">
                        <div>
                          <span className="text-[9px] font-bold text-gray-400 uppercase block font-sans">Your Choice:</span>
                          <span className={item.isCorrect ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold line-through'}>{item.userAnswer || 'Not Answered'}</span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-gray-400 uppercase block font-sans">Correct Answer:</span>
                          <span className="text-emerald-600 font-bold">{item.correctAnswer}</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-gray-600 bg-emerald-50/20 p-2.5 rounded-lg border border-emerald-100/60 leading-relaxed">
                        <strong className="text-emerald-800 font-sans">Academic Rationale:</strong> {item.explanation}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-400 italic text-center py-4">No questions matched the selected filter.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Writing: AI Band 8.5+ Model Rewrite */}
        {isWriting && wEval.improvedVersion && (
          <div className="bg-amber-50/60 rounded-xl p-4 border border-amber-200/80 space-y-2 text-left">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>AI Band 8.5+ Model Rewritten Version:</span>
            </div>
            <p className="text-xs text-amber-950 leading-relaxed bg-white p-3 rounded-lg border border-amber-100 font-mono whitespace-pre-wrap">
              {wEval.improvedVersion}
            </p>
          </div>
        )}

        {/* Speaking: AI Grammar Corrections & Band 8.0 Vocabulary Suggestions */}
        {!isWriting && !isReading && sEval.grammarCorrections && sEval.grammarCorrections.length > 0 && (
          <div className="bg-rose-50/60 rounded-xl p-4 border border-rose-200/80 space-y-2 text-left">
            <div className="flex items-center gap-2 text-rose-900 font-bold text-xs">
              <Sparkles className="h-4 w-4 text-rose-600" />
              <span>AI Grammar & Structural Corrections:</span>
            </div>
            <div className="space-y-2">
              {sEval.grammarCorrections.map((corr, i) => (
                <div key={i} className="p-2.5 bg-white rounded-lg border border-rose-100 text-xs space-y-1">
                  <p className="text-rose-700 line-through">Original: "{corr.original}"</p>
                  <p className="text-emerald-700 font-semibold">Corrected: "{corr.corrected}"</p>
                  <p className="text-gray-500 text-[11px]">{corr.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isWriting && !isReading && sEval.vocabularySuggestions && sEval.vocabularySuggestions.length > 0 && (
          <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-200/80 space-y-2 text-left">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
              <Lightbulb className="h-4 w-4 text-emerald-600" />
              <span>AI Advanced Band 8.0+ Topic Vocabulary Boosters:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {sEval.vocabularySuggestions.map((vocab, i) => (
                <span key={i} className="px-2.5 py-1 bg-white text-emerald-800 text-xs font-medium rounded-md border border-emerald-200 shadow-2xs">
                  {vocab}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
