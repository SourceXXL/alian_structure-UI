import { create } from 'zustand';
import {
  AffiliateStats,
  ReferralRecord,
  CommissionBreakdown,
  PayoutRequest,
  AffiliateProgram,
  EarningsHistory,
} from '../types';
import {
  MOCK_COMMISSION_BREAKDOWN,
  MOCK_EARNINGS_HISTORY,
  MOCK_PAYOUT_REQUESTS,
  MOCK_PROGRAM,
  MOCK_REFERRALS,
  MOCK_STATS,
} from '../fixtures';

interface AffiliateStore {
  // State
  stats: AffiliateStats | null;
  referrals: ReferralRecord[];
  commissionBreakdown: CommissionBreakdown[];
  payoutRequests: PayoutRequest[];
  program: AffiliateProgram | null;
  earningsHistory: EarningsHistory[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchAffiliateData: (walletAddress: string) => Promise<void>;
  requestPayout: (amount: string, walletAddress: string) => Promise<void>;
  generateReferralCode: () => Promise<string>;
  clearError: () => void;
}

export const useAffiliateStore = create<AffiliateStore>((set) => ({
  stats: null,
  referrals: [],
  commissionBreakdown: [],
  payoutRequests: [],
  program: null,
  earningsHistory: [],
  isLoading: false,
  error: null,

  fetchAffiliateData: async (walletAddress: string) => {
    set({ isLoading: true, error: null });
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      if (!walletAddress) {
        throw new Error('Wallet address required');
      }

      set({
        stats: MOCK_STATS,
        referrals: MOCK_REFERRALS,
        commissionBreakdown: MOCK_COMMISSION_BREAKDOWN,
        payoutRequests: MOCK_PAYOUT_REQUESTS,
        program: MOCK_PROGRAM,
        earningsHistory: MOCK_EARNINGS_HISTORY,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch affiliate data',
        isLoading: false,
      });
    }
  },

  requestPayout: async (amount: string, walletAddress: string) => {
    set({ isLoading: true, error: null });
    try {
      // Validate amount
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        throw new Error('Invalid payout amount');
      }

      if (!walletAddress) {
        throw new Error('Wallet address required');
      }

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const newRequest: PayoutRequest = {
        id: Math.random().toString(36).substr(2, 9),
        amount,
        status: 'pending',
        requestedAt: new Date().toISOString(),
        walletAddress,
      };

      set((state) => ({
        payoutRequests: [newRequest, ...state.payoutRequests],
        stats: state.stats
          ? {
              ...state.stats,
              pendingEarnings: (
                parseFloat(state.stats.pendingEarnings) - amountNum
              ).toFixed(2),
            }
          : null,
        isLoading: false,
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to request payout',
        isLoading: false,
      });
    }
  },

  generateReferralCode: async () => {
    set({ isLoading: true, error: null });
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 800));

      const code = `ASTR${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      set({ isLoading: false });
      return code;
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to generate referral code',
        isLoading: false,
      });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
