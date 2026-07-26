import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  CreditCard, CheckCircle2, XCircle, Clock, Search, 
  Sparkles, AlertCircle, ShieldCheck, UserCheck, Check, X,
  DollarSign, Filter, RefreshCw
} from 'lucide-react';
import { PaymentRequest, StudentLead, PaymentStatus } from '../types';
import { isSubscriptionActive, getSubscriptionRemainingDays } from '../utils/subscriptionUtils';

interface AdminPaymentRequestsProps {
  paymentRequests: PaymentRequest[];
  onApprovePayment: (requestId: string) => void;
  onRejectPayment: (requestId: string, reason?: string) => void;
  students: StudentLead[];
  onUpdateStudents: (updatedStudents: StudentLead[]) => void;
  onTriggerToast?: (msg: string) => void;
}

export default function AdminPaymentRequests({
  paymentRequests,
  onApprovePayment,
  onRejectPayment,
  students,
  onUpdateStudents,
  onTriggerToast,
}: AdminPaymentRequestsProps) {
  const [filterStatus, setFilterStatus] = useState<PaymentStatus | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Manual Subscription Grant State
  const [selectedStudentEmail, setSelectedStudentEmail] = useState('');
  const [grantDays, setGrantDays] = useState(30);

  // Statistics
  const pendingCount = useMemo(() => paymentRequests.filter(p => p.status === 'pending').length, [paymentRequests]);
  const approvedCount = useMemo(() => paymentRequests.filter(p => p.status === 'approved').length, [paymentRequests]);
  const rejectedCount = useMemo(() => paymentRequests.filter(p => p.status === 'rejected').length, [paymentRequests]);
  const totalRevenueBDT = useMemo(() => approvedCount * 199, [approvedCount]);

  // Filtered payment list
  const filteredRequests = useMemo(() => {
    return paymentRequests.filter((p) => {
      const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
      const matchesSearch = 
        p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.studentEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.transactionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.senderNumber.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [paymentRequests, filterStatus, searchQuery]);

  const handleManualGrantSubscription = (email: string, days: number = 30) => {
    if (!email) return;

    const targetStudent = students.find(s => s.email === email);
    if (!targetStudent) return;

    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);

    const updatedStudents = students.map(s => {
      if (s.email === email) {
        return {
          ...s,
          subscriptionStatus: 'active' as const,
          subscriptionExpiry: expiry.toISOString(),
          subscriptionPlan: 'Monthly IELTS Test Pass - BDT 199',
          subscriptionActivatedAt: new Date().toISOString(),
        };
      }
      return s;
    });

    onUpdateStudents(updatedStudents);
    if (onTriggerToast) {
      onTriggerToast(`Granted ${days}-day subscription to ${targetStudent.name}!`);
    }
  };

  const handleManualRevokeSubscription = (email: string) => {
    const targetStudent = students.find(s => s.email === email);
    if (!targetStudent) return;

    const updatedStudents = students.map(s => {
      if (s.email === email) {
        return {
          ...s,
          subscriptionStatus: 'expired' as const,
          subscriptionExpiry: new Date().toISOString(),
        };
      }
      return s;
    });

    onUpdateStudents(updatedStudents);
    if (onTriggerToast) {
      onTriggerToast(`Revoked subscription for ${targetStudent.name}.`);
    }
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* Top Title & Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
              <CreditCard className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Student Subscription Payments (BDT 199/Month)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review bKash, Nagad, Rocket & Bank TrxIDs submitted by students to unlock 30-day mock test access.
          </p>
        </div>

        {/* Quick Manual Grant Widget */}
        <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
          <select
            value={selectedStudentEmail}
            onChange={(e) => setSelectedStudentEmail(e.target.value)}
            className="text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none"
          >
            <option value="">Select Student Account...</option>
            {students.map(s => (
              <option key={s.email} value={s.email}>
                {s.name} ({s.subscriptionStatus || 'none'})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedStudentEmail}
            onClick={() => handleManualGrantSubscription(selectedStudentEmail, 30)}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            + 30 Days Pass
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pending Requests</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {pendingCount}
          </div>
          <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-bold border border-amber-200">
            Awaiting Approval
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Approved Payments</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {approvedCount}
          </div>
          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold border border-emerald-200">
            Active Subscriptions
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rejected / Failed</span>
            <XCircle className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {rejectedCount}
          </div>
          <span className="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded font-bold border border-rose-200">
            TrxID Mismatch
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-indigo-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total BDT Collected</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            BDT {totalRevenueBDT}
          </div>
          <span className="text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded font-bold border border-indigo-200">
            Revenue Generated
          </span>
        </div>

      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer flex items-center gap-1.5 ${
                filterStatus === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              <span>{st}</span>
              {st === 'pending' && pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by TrxID, Email, Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Payment Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <CreditCard className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold">No payment requests found for this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Student Info</th>
                  <th className="px-4 py-3">Method & TrxID</th>
                  <th className="px-4 py-3">Sender Mobile</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Submitted At</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req) => {
                  const student = students.find(s => s.email === req.studentEmail);
                  const active = isSubscriptionActive(student || null);

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Student Info */}
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{req.studentName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{req.studentEmail}</div>
                      </td>

                      {/* Method & TrxID */}
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-800">{req.method}</span>
                        <div className="font-mono text-xs font-extrabold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 inline-block mt-0.5">
                          {req.transactionId}
                        </div>
                      </td>

                      {/* Sender Mobile */}
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">
                        {req.senderNumber}
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-3 font-bold text-slate-900">
                        BDT {req.amountBDT}
                      </td>

                      {/* Date */}
                      <td className="px-4 py-3 text-[11px] font-mono text-slate-500">
                        {new Date(req.submittedAt).toLocaleString('en-US', {
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : req.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {req.status.toUpperCase()}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-4 py-3 text-right">
                        {req.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onApprovePayment(req.id)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                              title="Approve & Activate 30-Day Subscription"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Approve (30d)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingId(req.id);
                                setRejectReason('');
                              }}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                              title="Reject Request"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : req.status === 'approved' ? (
                          <div className="flex items-center justify-end gap-2 text-[11px] font-bold text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Approved & Active</span>
                          </div>
                        ) : (
                          <div className="text-[11px] font-bold text-rose-500">
                            Rejected
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              <span>Reject Payment Request</span>
            </h3>
            <p className="text-xs text-slate-500">
              Provide an optional note explaining why this transaction was rejected (e.g. Invalid TrxID or Amount mismatch).
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Transaction ID not found in bkash statement"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-rose-500"
              rows={3}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="flex-1 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRejectPayment(rejectingId, rejectReason);
                  setRejectingId(null);
                }}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
