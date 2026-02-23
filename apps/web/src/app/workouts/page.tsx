export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { WorkoutCard } from '@/components/workouts/WorkoutCard'
import { createServiceClient } from '@/lib/supabase'
import { Workout } from '@workout-tracker/types'

async function getWorkouts(): Promise<(Workout & { exercise_count: number })[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('workouts')
    .select('*, workout_exercises(count)')
    .order('date', { ascending: false })
    .limit(50)

  if (error) return []

  return (data ?? []).map((w) => ({
    ...w,
    exercise_count: w.workout_exercises?.[0]?.count ?? 0,
  }))
}

export default async function WorkoutsPage() {
  const workouts = await getWorkouts()

  return (
    <div className="py-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-100">Workouts</h1>
        <Link href="/workouts/new">
          <Button size="sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New
          </Button>
        </Link>
      </div>

      {workouts.length === 0 ? (
        <div className="text-center py-16 text-zinc-600">
          <svg className="w-12 h-12 mx-auto mb-4 text-zinc-800" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p>No workouts yet</p>
          <p className="text-sm mt-1">Tap &quot;New&quot; to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {workouts.map((w) => (
            <WorkoutCard key={w.id} workout={w} />
          ))}
        </div>
      )}
    </div>
  )
}
