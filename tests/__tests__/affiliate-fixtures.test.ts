import { isValidStellarAddress } from '@/lib/stellar';
import {
  MOCK_AFFILIATE_WALLET_ADDRESS,
  MOCK_EARNINGS_HISTORY,
  MOCK_PAYOUT_REQUESTS,
  MOCK_PAYOUT_TRANSACTION_HASHES,
  MOCK_REFERRALS,
  MOCK_REFERRAL_ADDRESSES,
  MOCK_STATS,
  createMockEarningsHistory,
  createMockPayoutRequests,
  createMockProgram,
  createMockReferrals,
} from '@/features/affiliate-dashboard/fixtures';

describe('affiliate dashboard shared fixtures', () => {
  it('uses valid 56-character Stellar addresses that pass isValidStellarAddress', () => {
    const addresses = [
      MOCK_AFFILIATE_WALLET_ADDRESS,
      ...MOCK_REFERRAL_ADDRESSES,
      ...MOCK_REFERRALS.map((r) => r.referredUserAddress),
      ...MOCK_PAYOUT_REQUESTS.map((p) => p.walletAddress),
    ];

    for (const address of addresses) {
      expect(address).toHaveLength(56);
      expect(isValidStellarAddress(address)).toBe(true);
    }
  });

  it('uses 64-character hexadecimal transaction hashes', () => {
    const hashes = [
      ...MOCK_PAYOUT_TRANSACTION_HASHES,
      ...MOCK_PAYOUT_REQUESTS.flatMap((p) => (p.transactionHash ? [p.transactionHash] : [])),
    ];

    expect(hashes.length).toBeGreaterThan(0);
    for (const hash of hashes) {
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('keeps deterministic values across repeated factory calls', () => {
    const fixedNow = Date.UTC(2026, 11, 27, 0, 0, 0);
    const fixedDate = new Date(fixedNow);

    expect(createMockEarningsHistory(10, fixedDate)).toEqual(
      createMockEarningsHistory(10, fixedDate)
    );
    expect(createMockEarningsHistory(10, fixedDate)).toHaveLength(10);
    expect(createMockReferrals(fixedNow).slice(0, 2)).toEqual(MOCK_REFERRALS.slice(0, 2).map((r, i) => ({
      ...r,
      createdAt: createMockReferrals(fixedNow)[i].createdAt,
      ...(r.convertedAt ? { convertedAt: createMockReferrals(fixedNow)[i].convertedAt } : {}),
    })));
    expect(createMockPayoutRequests(MOCK_REFERRAL_ADDRESSES[0], fixedNow).map((p) => p.walletAddress)).toEqual([
      MOCK_REFERRAL_ADDRESSES[0],
      MOCK_REFERRAL_ADDRESSES[0],
      MOCK_REFERRAL_ADDRESSES[0],
    ]);
    expect(createMockProgram(fixedNow).id).toBe('prog-001');
    expect(MOCK_STATS.totalReferrals).toBe(42);
    expect(MOCK_EARNINGS_HISTORY).toHaveLength(7);
  });
});
