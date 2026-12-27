import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createMockPayoutRequests } from '@/features/affiliate-dashboard/fixtures';

/**
 * GET /api/affiliates/payouts?wallet=<address>
 * Fetch payout history and pending requests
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

    const payouts = createMockPayoutRequests(wallet);

    return NextResponse.json(payouts);
  } catch (error) {
    console.error('Error fetching payouts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/affiliates/payouts/request
 * Request a payout
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { walletAddress, amount, destinationAddress } = body;

    // Validation
    if (!walletAddress || !amount || !destinationAddress) {
      return NextResponse.json(
        { error: 'Missing required fields: walletAddress, amount, destinationAddress' },
        { status: 400 }
      );
    }

    // Validate Stellar addresses
    if (!/^G[A-Z2-7]{55}$/.test(walletAddress) || !/^G[A-Z2-7]{55}$/.test(destinationAddress)) {
      return NextResponse.json(
        { error: 'Invalid Stellar address format' },
        { status: 400 }
      );
    }

    // Validate amount
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    // Check minimum payout (100 XLM)
    if (amountNum < 100) {
      return NextResponse.json(
        { error: 'Minimum payout is 100 XLM' },
        { status: 400 }
      );
    }

    // TODO: Validate pending earnings and create payout request in database
    // TODO: Initiate Stellar transaction

    const payoutRequest = {
      id: randomBytes(5).toString('hex').slice(0, 9),
      amount,
      status: 'pending',
      requestedAt: new Date().toISOString(),
      walletAddress,
      destinationAddress,
    };

    return NextResponse.json(payoutRequest, { status: 201 });
  } catch (error) {
    console.error('Error requesting payout:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
