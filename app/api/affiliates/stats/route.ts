import { NextRequest, NextResponse } from 'next/server';
import { MOCK_STATS } from '@/features/affiliate-dashboard/fixtures';

/**
 * GET /api/affiliates/stats?wallet=<address>
 * Fetch affiliate statistics for a wallet address
 */
export async function GET(request: NextRequest) {
  try {
    const wallet = request.nextUrl.searchParams.get('wallet');

    if (!wallet) {
      return NextResponse.json(
        { error: 'Wallet address required' },
        { status: 400 }
      );
    }

    // Validate Stellar address format (56 characters, starts with G)
    if (!/^G[A-Z2-7]{55}$/.test(wallet)) {
      return NextResponse.json(
        { error: 'Invalid Stellar address format' },
        { status: 400 }
      );
    }

    return NextResponse.json(MOCK_STATS);
  } catch (error) {
    console.error('Error fetching affiliate stats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
