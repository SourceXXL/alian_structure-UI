import { NextResponse } from 'next/server'
import { getSimulations } from '../../../lib/simulations'

export async function GET() {
  try {
    const sims = await getSimulations()
    return NextResponse.json(sims)
  } catch (err: unknown) {
    console.error('[API /api/simulations] Failed to fetch simulations:', err)
    return NextResponse.json({ error: 'Failed to load simulations' }, { status: 500 })
  }
}
