import { NextResponse } from 'next/server'
import { reloadSimulation } from '../../../../../lib/simulations'

export async function POST(_req: Request, ctx: any) {
  const id: string = ctx?.params?.id
  try {
    const sim = await reloadSimulation(id)
    return NextResponse.json(sim)
  } catch (err: unknown) {
    console.error('[API /api/simulations/reload] Failed to reload simulation:', err)
    return NextResponse.json({ error: 'Failed to reload simulation' }, { status: 500 })
  }
}
