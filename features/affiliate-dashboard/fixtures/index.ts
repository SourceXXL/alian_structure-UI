import {
  AffiliateProgram,
  AffiliateStats,
  CommissionBreakdown,
  EarningsHistory,
  PayoutRequest,
  ReferralRecord,
} from '../types';

const DAY_MS = 86400000;

/**
 * Valid deterministic 56-character Stellar Ed25519 public keys derived via
 * `StellarSdk.StrKey.encodeEd25519PublicKey(Buffer.alloc(32, n))` for n = 0..3.
 * Used as shape-correct placeholder addresses for mock fixtures.
 */
// MOCK DATA — replace with a real repository call (see: persistence issue)
export const MOCK_AFFILIATE_WALLET_ADDRESS =
  'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
export const MOCK_REFERRAL_ADDRESSES = [
  'GAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQDZ7H',
  'GABAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEJXA',
  'GABQGAYDAMBQGAYDAMBQGAYDAMBQGAYDAMBQGAYDAMBQGAYDAMBQHGPC',
] as const;

/**
 * Shape-correct 64-character hexadecimal mock Stellar transaction hashes.
 */
// MOCK DATA — replace with a real repository call (see: persistence issue)
export const MOCK_PAYOUT_TRANSACTION_HASHES = [
  '1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
  'fedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321',
] as const;

// MOCK DATA — replace with a real repository call (see: persistence issue)
export const MOCK_STATS: AffiliateStats = {
  totalReferrals: 42,
  activeReferrals: 38,
  totalEarnings: '2450.75',
  pendingEarnings: '325.50',
  totalPayouts: '2125.25',
  conversionRate: 90.5,
};

// MOCK DATA — replace with a real repository call (see: persistence issue)
export function createMockReferrals(now = Date.now()): ReferralRecord[] {
  return [
    {
      id: '1',
      referralCode: 'ASTR001',
      referredUserAddress: MOCK_REFERRAL_ADDRESSES[0],
      referredUserName: 'User Alpha',
      status: 'converted',
      commissionRate: 10,
      commissionAmount: '150.00',
      createdAt: new Date(now - DAY_MS * 30).toISOString(),
      convertedAt: new Date(now - DAY_MS * 25).toISOString(),
    },
    {
      id: '2',
      referralCode: 'ASTR002',
      referredUserAddress: MOCK_REFERRAL_ADDRESSES[1],
      referredUserName: 'User Beta',
      status: 'active',
      commissionRate: 10,
      commissionAmount: '0.00',
      createdAt: new Date(now - DAY_MS * 7).toISOString(),
    },
    {
      id: '3',
      referralCode: 'ASTR003',
      referredUserAddress: MOCK_REFERRAL_ADDRESSES[2],
      status: 'inactive',
      commissionRate: 10,
      commissionAmount: '0.00',
      createdAt: new Date(now - DAY_MS * 60).toISOString(),
    },
  ];
}

export const MOCK_REFERRALS: ReferralRecord[] = createMockReferrals();

// MOCK DATA — replace with a real repository call (see: persistence issue)
export const MOCK_COMMISSION_BREAKDOWN: CommissionBreakdown[] = [
  {
    type: 'direct',
    amount: '2100.50',
    percentage: 85.7,
    count: 35,
  },
  {
    type: 'tier2',
    amount: '300.25',
    percentage: 12.2,
    count: 5,
  },
  {
    type: 'tier3',
    amount: '50.00',
    percentage: 2.1,
    count: 2,
  },
];

// MOCK DATA — replace with a real repository call (see: persistence issue)
export function createMockPayoutRequests(
  walletAddress: string = MOCK_AFFILIATE_WALLET_ADDRESS,
  now = Date.now()
): PayoutRequest[] {
  return [
    {
      id: '1',
      amount: '500.00',
      status: 'completed',
      requestedAt: new Date(now - DAY_MS * 30).toISOString(),
      processedAt: new Date(now - DAY_MS * 29).toISOString(),
      walletAddress,
      transactionHash: MOCK_PAYOUT_TRANSACTION_HASHES[0],
    },
    {
      id: '2',
      amount: '750.00',
      status: 'completed',
      requestedAt: new Date(now - DAY_MS * 15).toISOString(),
      processedAt: new Date(now - DAY_MS * 14).toISOString(),
      walletAddress,
      transactionHash: MOCK_PAYOUT_TRANSACTION_HASHES[1],
    },
    {
      id: '3',
      amount: '325.50',
      status: 'pending',
      requestedAt: new Date(now - DAY_MS * 2).toISOString(),
      walletAddress,
    },
  ];
}

export const MOCK_PAYOUT_REQUESTS: PayoutRequest[] = createMockPayoutRequests();

// MOCK DATA — replace with a real repository call (see: persistence issue)
export function createMockProgram(now = Date.now()): AffiliateProgram {
  return {
    id: 'prog-001',
    name: 'Alian-Structure Affiliate Program',
    status: 'active',
    commissionStructure: {
      direct: 10,
      tier2: 5,
      tier3: 2,
    },
    minimumPayout: '100.00',
    payoutFrequency: 'weekly',
    guidelines: [
      'No misleading marketing claims',
      'Respect user privacy and data',
      'Follow all applicable regulations',
      'Maintain professional communication',
      'Report accurate referral data',
    ],
    joinedAt: new Date(now - DAY_MS * 180).toISOString(),
  };
}

export const MOCK_PROGRAM: AffiliateProgram = createMockProgram();

// MOCK DATA — replace with a real repository call (see: persistence issue)
export const MOCK_EARNINGS_HISTORY: EarningsHistory[] = [
  { date: '2024-04-18', amount: 45, source: 'direct' },
  { date: '2024-04-19', amount: 52, source: 'direct' },
  { date: '2024-04-20', amount: 48, source: 'tier2' },
  { date: '2024-04-21', amount: 70, source: 'direct' },
  { date: '2024-04-22', amount: 65, source: 'direct' },
  { date: '2024-04-23', amount: 90, source: 'direct' },
  { date: '2024-04-24', amount: 85, source: 'tier2' },
];

// MOCK DATA — replace with a real repository call (see: persistence issue)
export function createMockEarningsHistory(
  days: number,
  referenceDate: Date = new Date()
): EarningsHistory[] {
  const history: EarningsHistory[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(referenceDate.getTime());
    date.setUTCDate(date.getUTCDate() - i);
    const sample = MOCK_EARNINGS_HISTORY[(days - 1 - i) % MOCK_EARNINGS_HISTORY.length];

    history.push({
      date: date.toISOString().split('T')[0],
      amount: sample.amount,
      source: sample.source,
    });
  }
  return history;
}
