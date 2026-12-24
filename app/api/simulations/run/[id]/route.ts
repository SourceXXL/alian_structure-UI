import { NextResponse } from 'next/server'
import { runSimulation } from '../../../../../lib/simulations'

export async function POST(_req: Request, ctx: any) {
  const id: string = ctx?.params?.id
  try {
    const run = await runSimulation(id)
    return NextResponse.json(run)
  } catch (err: unknown) {
    console.error('[API /api/simulations/run] Failed to run simulation:', err)
    return NextResponse.json({ error: 'Failed to run simulation' }, { status: 500 })
  }
}
