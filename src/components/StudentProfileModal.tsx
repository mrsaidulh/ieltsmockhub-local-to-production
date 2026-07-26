import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, ShieldCheck, Trophy, BookOpen, Clock, Flame, 
  CheckCircle2, LogOut, GraduationCap, Search, Eye, 
  Target, RotateCcw, Headphones, FileText, PenTool, 
  MessageSquare, Calendar, Check, Sparkles, CreditCard,
  AlertCircle
} from 'lucide-react';
import { StudentLead, UserProgress, AttemptHistory, TestCategory, IELTSTest, VocabularyWord, PaymentRequest } from '../types';
import { isSubscriptionActive, getSubscriptionRemainingDays } from '../utils/subscriptionUtils';

interface StudentProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: StudentLead | null;
  progress: UserProgress;
  recentAttempts: AttemptHistory[];
  streakIncremented: boolean;
  onClaimStreak: () => void;
  onLogout: () => void;
  allTests?: IELTSTest[];
  onSelectTest?: (test: IELTSTest) => void;
  onUpdateTargetBand?: (newTarget: number) => void;
  vocabularyList?: VocabularyWord[];
  onOpenSubscription?: () => void;
  paymentRequests?: PaymentRequest[];
}

export default function StudentProfileModal({
  isOpen,
  onClose,
  currentUser,
  progress,
  recentAttempts,
  streakIncremented,
  onClaimStreak,
  onLogout,
  allTests = [],
  onSelectTest,
  onUpdateTargetBand,
  onOpenSubscription,
  paymentRequests = [],
}: StudentProfileModalProps) {
  // Category filter state for test history
  const [selectedCategory, setSelectedCategory] = useState<TestCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selected attempt for viewing detailed result modal
  const [inspectingAttempt, setInspectingAttempt] = useState<AttemptHistory | null>(null);

  if (!isOpen || !currentUser) return null;

  // Average Band Calculation
  const averageBand = useMemo(() => {
    if (recentAttempts.length > 0) {
      return parseFloat(
        (recentAttempts.reduce((sum, att) => sum + att.bandScore, 0) / recentAttempts.length).toFixed(2)
      );
    }
    return 6.8;
  }, [recentAttempts]);

  // Module Band Scores
  const moduleAverages = useMemo(() => {
    const categories: TestCategory[] = ['listening', 'reading', 'writing', 'speaking'];
    const averages: Record<string, number> = {
      listening: 7.0,
      reading: 7.5,
      writing: 6.5,
      speaking: 6.5,
    };

    categories.forEach((cat) => {
      const attempts = recentAttempts.filter((a) => a.category === cat);
      if (attempts.length > 0) {
        const sum = attempts.reduce((s, a) => s + a.bandScore, 0);
        averages[cat] = parseFloat((sum / attempts.length).toFixed(1));
      }
    });

    return averages;
  }, [recentAttempts]);

  // Filtered Attempts
  const filteredAttempts = useMemo(() => {
    return recentAttempts.filter((att) => {
      const matchesCategory = selectedCategory === 'all' || att.category === selectedCategory;
      const matchesSearch = att.testTitle.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [recentAttempts, selectedCategory, searchQuery]);

  const getCategoryIcon = (category: TestCategory) => {
    switch (category) {
      case 'listening': return <Headphones className="h-4 w-4 text-blue-600" />;
      case 'reading': return <FileText className="h-4 w-4 text-rose-600" />;
      case 'writing': return <PenTool className="h-4 w-4 text-amber-600" />;
      case 'speaking': return <MessageSquare className="h-4 w-4 text-emerald-600" />;
      default: return <BookOpen className="h-4 w-4 text-rose-600" />;
    }
  };

  const getCategoryBadgeClass = (category: TestCategory) => {
    switch (category) {
      case 'listening': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'reading': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'writing': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'speaking': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex flex-col overflow-hidden animate-in fade-in duration-150">
        
        {/* Fullscreen Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            
            {/* Student Info */}
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 leading-none">
                    {currentUser.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 uppercase">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Verified Student
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mobile: {currentUser.phone} • Email: {currentUser.email}
                </p>
              </div>
            </div>

            {/* Top Bar Right Controls */}
            <div className="flex items-center gap-3">
              
              {/* Target Band Selector */}
              <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700">
                <Target className="h-4 w-4 text-rose-600" />
                <span>Target:</span>
                {onUpdateTargetBand ? (
                  <select
                    value={progress.targetBand}
                    onChange={(e) => onUpdateTargetBand(parseFloat(e.target.value))}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-xs font-bold text-rose-600 focus:outline-none cursor-pointer"
                  >
                    {[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map(val => (
                      <option key={val} value={val}>Band {val}</option>
                    ))}
                  </select>
                ) : (
                  <span className="text-rose-600">Band {progress.targetBand}</span>
                )}
              </div>

              {/* Daily Streak Button */}
              <button
                onClick={onClaimStreak}
                disabled={streakIncremented}
                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                  streakIncremented
                    ? 'bg-slate-100 text-slate-500 border border-slate-200'
                    : 'bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100'
                }`}
              >
                <Flame className={`h-4 w-4 ${streakIncremented ? 'text-slate-400' : 'text-orange-500'}`} />
                <span>{streakIncremented ? 'Streak Claimed' : 'Claim Streak'}</span>
              </button>

              {/* Logout Button */}
              <button
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-slate-200 flex items-center gap-1.5"
                title="Logout Account"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                title="Close Dashboard"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

          </div>
        </header>

        {/* Dashboard Main Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 max-w-6xl w-full mx-auto space-y-6">

          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm text-left space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Average Band</span>
                <Trophy className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {averageBand.toFixed(2)}
              </div>
              <p className="text-[11px] font-semibold text-slate-400">Target Band {progress.targetBand}</p>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm text-left space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Mock Tests</span>
                <BookOpen className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {recentAttempts.length}
              </div>
              <p className="text-[11px] font-semibold text-slate-400">Completed assessments</p>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm text-left space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Practice Time</span>
                <Clock className="h-4 w-4 text-blue-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {progress.practiceTimeHours || 18.5} <span className="text-sm font-bold">hrs</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-400">Total study duration</p>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm text-left space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Streak</span>
                <Flame className="h-4 w-4 text-orange-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {progress.streakDays || 5} <span className="text-sm font-bold">Days</span>
              </div>
              <p className="text-[11px] font-semibold text-emerald-600 font-bold">Active habit streak</p>
            </div>

          </div>

          {/* Subscription & Payment Status Card */}
          {(() => {
            const active = isSubscriptionActive(currentUser);
            const daysLeft = getSubscriptionRemainingDays(currentUser);
            const userPayments = paymentRequests.filter(r => r.studentEmail === currentUser.email);

            return (
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 sm:p-6 rounded-2xl border border-slate-700 shadow-md text-left space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">
                          Monthly Subscription Status
                        </h3>
                        {active ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                            Active
                          </span>
                        ) : currentUser.subscriptionStatus === 'pending' ? (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                            Verification Pending
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/30">
                            Inactive / Expired
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        {active
                          ? `Full Access to Mock Tests active until ${currentUser.subscriptionExpiry ? new Date(currentUser.subscriptionExpiry).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Next Month'} (${daysLeft} days remaining).`
                          : currentUser.subscriptionStatus === 'pending'
                          ? 'Payment submitted. Admin is verifying your Transaction ID.'
                          : 'Subscribe for BDT 199/month to unlock all Listening, Reading, Writing & Speaking tests.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenSubscription) onOpenSubscription();
                    }}
                    className="px-4 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>{active ? 'Renew Subscription (BDT 199)' : 'Subscribe Now — BDT 199'}</span>
                  </button>
                </div>

                {/* User Payment History Table */}
                {userPayments.length > 0 && (
                  <div className="pt-3 border-t border-slate-700/80 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Your Payment History</h4>
                    <div className="overflow-x-auto rounded-xl border border-slate-700/60 bg-slate-900/50">
                      <table className="w-full text-left text-xs text-slate-300">
                        <thead className="bg-slate-800/80 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-700">
                          <tr>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Method</th>
                            <th className="px-3 py-2">Trx ID</th>
                            <th className="px-3 py-2">Amount</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {userPayments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-800/40">
                              <td className="px-3 py-2 font-mono text-[11px]">
                                {new Date(p.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </td>
                              <td className="px-3 py-2 font-medium">{p.method}</td>
                              <td className="px-3 py-2 font-mono font-bold text-white">{p.transactionId}</td>
                              <td className="px-3 py-2 font-bold text-rose-400">BDT {p.amountBDT}</td>
                              <td className="px-3 py-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  p.status === 'approved' 
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                                    : p.status === 'pending'
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                }`}>
                                  {p.status.toUpperCase()}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Module Score Summary */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm text-left space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Module Performance Averages
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 text-left space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800">
                  <Headphones className="h-4 w-4 text-blue-600" />
                  <span>Listening</span>
                </div>
                <div className="text-2xl font-black text-blue-900 font-mono">
                  Band {moduleAverages.listening.toFixed(1)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-100 text-left space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <FileText className="h-4 w-4 text-rose-600" />
                  <span>Reading</span>
                </div>
                <div className="text-2xl font-black text-rose-900 font-mono">
                  Band {moduleAverages.reading.toFixed(1)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100 text-left space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <PenTool className="h-4 w-4 text-amber-600" />
                  <span>Writing</span>
                </div>
                <div className="text-2xl font-black text-amber-900 font-mono">
                  Band {moduleAverages.writing.toFixed(1)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 text-left space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <MessageSquare className="h-4 w-4 text-emerald-600" />
                  <span>Speaking</span>
                </div>
                <div className="text-2xl font-black text-emerald-900 font-mono">
                  Band {moduleAverages.speaking.toFixed(1)}
                </div>
              </div>
            </div>
          </div>

          {/* Test History Section */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm text-left space-y-4">
            
            {/* Section Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Recent Test Results & History
                </h3>
                <p className="text-xs text-slate-500">
                  Review past test attempts and detailed score reports
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search test history..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-slate-100">
              {(['all', 'listening', 'reading', 'writing', 'speaking'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat !== 'all' && getCategoryIcon(cat)}
                  <span>{cat}</span>
                </button>
              ))}
            </div>

            {/* Attempt List */}
            {filteredAttempts.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold">No test attempts recorded for this filter.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredAttempts.map((attempt) => {
                  const matchingTest = allTests.find(t => t.id === attempt.testId);

                  return (
                    <div
                      key={attempt.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 px-2 rounded-xl transition-colors"
                    >
                      {/* Left side details */}
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase flex items-center gap-1 ${getCategoryBadgeClass(attempt.category)}`}>
                            {getCategoryIcon(attempt.category)}
                            <span>{attempt.category}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {attempt.date}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            • {attempt.timeSpentMinutes} mins
                          </span>
                        </div>

                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {attempt.testTitle}
                        </h4>
                      </div>

                      {/* Right side band & actions */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-base font-black text-slate-900 font-mono">
                            Band {attempt.bandScore.toFixed(1)}
                          </span>
                          {attempt.correctAnswers !== undefined && (
                            <p className="text-[10px] text-slate-400">
                              {attempt.correctAnswers}/{attempt.totalQuestions || 40} Correct
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setInspectingAttempt(attempt)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </button>

                          {onSelectTest && matchingTest && (
                            <button
                              onClick={() => {
                                onSelectTest(matchingTest);
                                onClose();
                              }}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Retake</span>
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>

        </main>

        {/* DETAILED RESULT MODAL */}
        <AnimatePresence>
          {inspectingAttempt && (
            <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-xl space-y-5 text-left border border-slate-100 relative"
              >
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase inline-flex items-center gap-1 ${getCategoryBadgeClass(inspectingAttempt.category)}`}>
                      {getCategoryIcon(inspectingAttempt.category)}
                      <span>{inspectingAttempt.category}</span>
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {inspectingAttempt.testTitle}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Completed on {inspectingAttempt.date} • {inspectingAttempt.timeSpentMinutes} mins
                    </p>
                  </div>

                  <button
                    onClick={() => setInspectingAttempt(null)}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Score Box */}
                <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Score Result</span>
                    <h4 className="text-2xl font-black text-rose-400 font-mono">
                      Band {inspectingAttempt.bandScore.toFixed(1)}
                    </h4>
                  </div>
                  {inspectingAttempt.correctAnswers !== undefined && (
                    <div className="text-right">
                      <span className="text-xs text-slate-300 font-bold">Accuracy</span>
                      <p className="text-lg font-black text-white font-mono">
                        {inspectingAttempt.correctAnswers} / {inspectingAttempt.totalQuestions || 40}
                      </p>
                    </div>
                  )}
                </div>

                {/* Examiner Feedback */}
                {inspectingAttempt.examinerFeedback && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-slate-800">Examiner Feedback & Guidance</h4>
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed italic">
                      "{inspectingAttempt.examinerFeedback}"
                    </p>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setInspectingAttempt(null)}
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
                  >
                    Close Report
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </AnimatePresence>
  );
}
