import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const limit = parseInt(searchParams.get('limit') ?? '20')
  const page = parseInt(searchParams.get('page') ?? '1')
  const offset = (page - 1) * limit

  const supabase = createServiceClient()

  const { data, error, count } = await supabase
    .from('workouts')
    .select('*, workout_exercises(count)', { count: 'exact' })
    .order('date', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    data: data?.map((w) => ({
      ...w,
      exercise_count: w.workout_exercises?.[0]?.count ?? 0,
    })),
    count,
    page,
    per_page: limit,
  })
}

export async function POST(request: Request) {
  const body = await request.json()
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('workouts')
    .insert({
      name: body.name,
      date: body.date ?? new Date().toISOString(),
      notes: body.notes ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
