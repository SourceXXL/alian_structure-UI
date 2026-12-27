import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createMockReferrals } from '@/features/affiliate-dashboard/fixtures';

/**
 * GET /api/affiliates/referrals?wallet=<address>
 * Fetch all referral records for an affiliate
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

    // Validate Stellar address format
    if (!/^G[A-Z2-7]{55}$/.test(wallet)) {
      return NextResponse.json(
        { error: 'Invalid Stellar address format' },
        { status: 400 }
      );
    }

    const referrals = createMockReferrals().slice(0, 2);

    return NextResponse.json(referrals);
  } catch (error) {
    console.error('Error fetching referrals:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/affiliates/referrals/generate
 * Generate a new referral code
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { walletAddress } = body;

    if (!walletAddress) {
      return NextResponse.json(
        { error: 'Wallet address required' },
        { status: 400 }
      );
    }

    // Validate Stellar address format
    if (!/^G[A-Z2-7]{55}$/.test(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid Stellar address format' },
        { status: 400 }
      );
    }

    // TODO: Generate and store in database
    const code = `ASTR${randomBytes(5).toString('hex').toUpperCase().slice(0, 9)}`;

    return NextResponse.json(
      { code, createdAt: new Date().toISOString() },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error generating referral code:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
