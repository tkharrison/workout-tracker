export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { WorkoutCard } from '@/components/workouts/WorkoutCard'
import { createServiceClient } from '@/lib/supabase'
import { Workout } from '@workout-tracker/types'

async function getRecentWorkouts(): Promise<(Workout & { exercise_count: number })[]> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('workouts')
    .select('*, workout_exercises(count)')
    .order('date', { ascending: false })
    .limit(5)

  if (error) return []

  return (data ?? []).map((w) => ({
    ...w,
    exercise_count: w.workout_exercises?.[0]?.count ?? 0,
  }))
}

export default async function DashboardPage() {
  const workouts = await getRecentWorkouts()

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Workout Tracker</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Stay consistent. See progress.</p>
        </div>
      </div>

      <Link href="/workouts/new" className="block">
        <Button size="lg" className="w-full">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Start Workout
        </Button>
      </Link>

      <section>
        <h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">Recent</h2>
        {workouts.length === 0 ? (
          <div className="text-center py-12 text-zinc-600">
            <p className="text-lg">No workouts yet</p>
            <p className="text-sm mt-1">Start your first workout above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {workouts.map((w) => (
              <WorkoutCard key={w.id} workout={w} />
            ))}
          </div>
        )}
      </section>

      {workouts.length > 0 && (
        <Link href="/workouts" className="block text-center text-sm text-indigo-400 hover:text-indigo-300 py-2">
          View all workouts
        </Link>
      )}
    </div>
  )
}
