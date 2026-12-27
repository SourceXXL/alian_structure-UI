import { NextRequest, NextResponse } from 'next/server';
import { createMockProgram } from '@/features/affiliate-dashboard/fixtures';

/**
 * GET /api/affiliates/program
 * Fetch affiliate program details and guidelines
 */
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json(createMockProgram());
  } catch (error) {
    console.error('Error fetching program details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
