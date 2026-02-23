import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? ''
  const limit = parseInt(searchParams.get('limit') ?? '50')

  const supabase = createServiceClient()

  let q = supabase.from('exercises').select('*').order('name').limit(limit)
  if (query) q = q.ilike('name', `%${query}%`)
  if (category) q = q.eq('category', category)

  const { data, error } = await q

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
