import { StudentLead, PaymentRequest } from '../types';
import { INITIAL_PAYMENT_REQUESTS } from '../data/mockUserData';

/**
  Checks whether a student has an active subscription.
  A subscription is active if:
  1. subscriptionStatus === 'active'
  2. subscriptionExpiry date is in the future
 */
export function isSubscriptionActive(student: StudentLead | null): boolean {
  if (!student || !student.verified) return false;
  if (student.subscriptionStatus !== 'active') return false;
  if (!student.subscriptionExpiry) return false;

  const expiryTime = new Date(student.subscriptionExpiry).getTime();
  return !isNaN(expiryTime) && expiryTime > Date.now();
}

/**
 * Gets remaining active subscription days for a student.
 */
export function getSubscriptionRemainingDays(student: StudentLead | null): number {
  if (!student || !student.subscriptionExpiry || student.subscriptionStatus !== 'active') return 0;
  
  const expiryTime = new Date(student.subscriptionExpiry).getTime();
  if (isNaN(expiryTime) || expiryTime <= Date.now()) return 0;

  const diffMs = expiryTime - Date.now();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Gets payment requests stored in localStorage or default mock data.
 */
export function getStoredPaymentRequests(): PaymentRequest[] {
  const saved = localStorage.getItem('ielts_payment_requests');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.error('Failed to parse saved payment requests', e);
    }
  }
  localStorage.setItem('ielts_payment_requests', JSON.stringify(INITIAL_PAYMENT_REQUESTS));
  return INITIAL_PAYMENT_REQUESTS;
}

/**
 * Saves payment requests list to localStorage.
 */
export function saveStoredPaymentRequests(requests: PaymentRequest[]): void {
  localStorage.setItem('ielts_payment_requests', JSON.stringify(requests));
}
