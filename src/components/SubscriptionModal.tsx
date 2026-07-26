import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Check, Copy, Sparkles, ShieldCheck, Clock, 
  CreditCard, PhoneCall, AlertCircle, CheckCircle2, ArrowRight,
  Shield, ExternalLink
} from 'lucide-react';
import { StudentLead, PaymentMethod, PaymentRequest } from '../types';
import { isSubscriptionActive, getSubscriptionRemainingDays } from '../utils/subscriptionUtils';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: StudentLead | null;
  onSubmitPayment: (newRequest: PaymentRequest) => void;
  existingRequests?: PaymentRequest[];
  onOpenAuth?: () => void;
}

export default function SubscriptionModal({
  isOpen,
  onClose,
  currentUser,
  onSubmitPayment,
  existingRequests = [],
  onOpenAuth,
}: SubscriptionModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('bKash');
  const [senderNumber, setSenderNumber] = useState(currentUser?.phone || '');
  const [transactionId, setTransactionId] = useState('');
  const [note, setNote] = useState('');
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Account numbers for Bangladeshi mobile banking
  const ACCOUNTS = {
    bKash: { number: '01711223344', type: 'Personal (Send Money / Cash In)' },
    Nagad: { number: '01819876543', type: 'Personal (Send Money)' },
    Rocket: { number: '01912345678', type: 'Personal (Send Money)' },
    'Bank Transfer': { number: '1501203948123001', type: 'Brac Bank Ltd. (A/C: IELTS Mock Hub)' },
    Card: { number: 'Contact Admin', type: 'Direct Payment Gateway' },
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(label);
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  const active = isSubscriptionActive(currentUser);
  const daysLeft = getSubscriptionRemainingDays(currentUser);

  // Check if student has a pending payment request
  const userPendingRequest = existingRequests.find(
    (r) => currentUser && r.studentEmail === currentUser.email && r.status === 'pending'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    if (!senderNumber.trim()) {
      setErrorMsg('Please enter your sender mobile or account number.');
      return;
    }
    if (!transactionId.trim() || transactionId.trim().length < 5) {
      setErrorMsg('Please enter a valid Transaction ID (TrxID) provided by your payment app.');
      return;
    }

    setErrorMsg(null);

    const newRequest: PaymentRequest = {
      id: `pay_${Date.now()}`,
      studentEmail: currentUser.email,
      studentName: currentUser.name,
      studentPhone: currentUser.phone || senderNumber,
      method: selectedMethod,
      transactionId: transactionId.trim().toUpperCase(),
      senderNumber: senderNumber.trim(),
      amountBDT: 199,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      note: note.trim() || undefined,
      planDurationDays: 30,
    };

    onSubmitPayment(newRequest);
    setIsSubmittedSuccess(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
        >
          {/* Top Banner Header */}
          <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 text-white p-5 sm:p-6 relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-white/20">
                Official Student Pass
              </span>
              <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Unlock Mock Tests Access
            </h2>
            <p className="text-rose-100 text-xs sm:text-sm mt-1 max-w-md font-medium">
              Subscribe for <strong className="text-white underline decoration-amber-300 font-black">BDT 199/- Only</strong> for 30 Days of Unlimited Practice & Band Evaluations.
            </p>

            <div className="mt-4 flex items-baseline gap-2 bg-white/10 border border-white/20 p-3 rounded-xl backdrop-blur-sm">
              <span className="text-3xl font-black text-white">BDT 199</span>
              <span className="text-xs text-rose-100 font-semibold">/ 30 Days Full Access</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            
            {/* If user not logged in */}
            {!currentUser ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-center space-y-3">
                <AlertCircle className="h-8 w-8 text-amber-600 mx-auto" />
                <div>
                  <h3 className="font-bold text-amber-900 text-base">Account Required</h3>
                  <p className="text-xs text-amber-700 mt-1">
                    Please log in or create a student account first to activate your BDT 199 monthly subscription pass.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenAuth) onOpenAuth();
                  }}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Log In or Register Account
                </button>
              </div>
            ) : isSubmittedSuccess ? (
              /* Success Confirmation Screen */
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
                <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-4 ring-emerald-200/50">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-emerald-950">Payment Request Submitted!</h3>
                  <p className="text-xs text-emerald-700 mt-1.5 max-w-sm mx-auto leading-relaxed">
                    Thank you, <strong>{currentUser.name}</strong>! We received your payment request with Transaction ID <strong className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-900">{transactionId.toUpperCase()}</strong>.
                  </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-emerald-200 text-left text-xs space-y-2">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Plan:</span>
                    <span className="font-bold text-slate-800">Monthly Test Pass (BDT 199)</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Method:</span>
                    <span className="font-bold text-slate-800">{selectedMethod}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Sender Number:</span>
                    <span className="font-mono font-bold text-slate-800">{senderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status:</span>
                    <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Pending Admin Verification</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Our admin team will verify your TrxID and activate your 30-day subscription pass within 10-30 minutes. You can check your status anytime in your Profile Payment History.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsSubmittedSuccess(false);
                    onClose();
                  }}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                {/* Active or Pending Banner if applicable */}
                {active ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Active Subscription</h4>
                        <p className="text-xs text-emerald-700 font-medium">
                          You have {daysLeft} days remaining on your BDT 199 pass.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 shadow-2xs">
                      {daysLeft} Days Left
                    </span>
                  </div>
                ) : userPendingRequest ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-600 animate-spin" />
                      <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">Payment Verification Pending</h4>
                    </div>
                    <p className="text-xs text-amber-800">
                      You submitted a payment request (TrxID: <strong className="font-mono">{userPendingRequest.transactionId}</strong> via {userPendingRequest.method}). Our admin team is verifying it right now.
                    </p>
                  </div>
                ) : null}

                {/* Benefits Included */}
                <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Included in BDT 199 Package:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>30 Days Unlimited Mock Tests</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Full Listening & Reading Audio</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Writing Band 9 Sample Answers</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Speaking Audio & Prompts</span>
                    </div>
                  </div>
                </div>

                {/* Step 1: Mobile Banking Payment Numbers */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span className="h-5 w-5 rounded-full bg-rose-600 text-white text-[11px] flex items-center justify-center font-black">1</span>
                      Send BDT 199 via Mobile Banking
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">Send Money / Cash In</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(['bKash', 'Nagad', 'Rocket'] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          selectedMethod === method
                            ? 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-500/20 text-rose-900 font-bold'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold'
                        }`}
                      >
                        <span className="text-xs">{method}</span>
                        <span className="text-[10px] text-slate-400 font-mono">199 BDT</span>
                      </button>
                    ))}
                  </div>

                  {/* Account Number Box */}
                  <div className="p-3.5 bg-rose-50/80 rounded-xl border border-rose-200 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                        {selectedMethod} {ACCOUNTS[selectedMethod]?.type}
                      </div>
                      <div className="text-base font-black font-mono text-rose-950 mt-0.5">
                        {ACCOUNTS[selectedMethod]?.number}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(ACCOUNTS[selectedMethod]?.number || '', selectedMethod)}
                      className="px-3 py-1.5 bg-white border border-rose-300 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      {copiedAccount === selectedMethod ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Number</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Step 2: Verification Form */}
                <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-slate-200">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full bg-rose-600 text-white text-[11px] flex items-center justify-center font-black">2</span>
                    Submit Payment Details
                  </h3>

                  {errorMsg && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2 font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Your Mobile Number / Sender
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 01712345678"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Transaction ID (TrxID)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. BK928371X01"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase font-bold focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Note / Reference (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. BDT 199 paid from bKash app"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-1/3 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-bold text-xs shadow-md shadow-rose-200 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Submit Payment for Verification</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </>
            )}

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
