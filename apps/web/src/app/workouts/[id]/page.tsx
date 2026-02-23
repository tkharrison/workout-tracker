export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { formatDate, formatWeight } from '@/lib/utils'

async function getWorkout(id: string) {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      workout_exercises (
        *,
        exercise:exercises (*),
        sets (*)
      )
    `)
    .eq('id', id)
    .single()

  if (error || !data) return null
  return data
}

export default async function WorkoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const workout = await getWorkout(id)

  if (!workout) notFound()

  const sortedExercises = [...(workout.workout_exercises ?? [])].sort(
    (a, b) => a.order_index - b.order_index
  )

  return (
    <div className="py-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/workouts" className="text-zinc-500 hover:text-zinc-300 p-1 -ml-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-zinc-100 truncate">{workout.name}</h1>
          <p className="text-sm text-zinc-500">{formatDate(workout.date)}</p>
        </div>
        {workout.completed_at ? (
          <Badge variant="success">Done</Badge>
        ) : (
          <Badge variant="warning">In progress</Badge>
        )}
      </div>

      {workout.notes && (
        <p className="text-sm text-zinc-400 bg-zinc-900 rounded-xl px-4 py-3">{workout.notes}</p>
      )}

      <div className="space-y-4">
        {sortedExercises.map((we) => {
          const sets = [...(we.sets ?? [])].sort((a, b) => a.set_number - b.set_number)
          return (
            <Card key={we.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Link href={`/exercises/${we.exercise?.id}`} className="font-semibold text-zinc-100 hover:text-indigo-400 transition-colors">
                    {we.exercise?.name}
                  </Link>
                  <span className="text-xs text-zinc-500 capitalize">{we.exercise?.category?.replace('_', ' ')}</span>
                </div>
              </CardHeader>
              <CardContent>
                {sets.length === 0 ? (
                  <p className="text-sm text-zinc-600">No sets logged</p>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 text-xs text-zinc-500 pb-1 border-b border-zinc-800">
                      <span>Set</span>
                      <span className="text-center">Weight</span>
                      <span className="text-right">Reps</span>
                    </div>
                    {sets.map((set) => (
                      <div key={set.id} className="grid grid-cols-3 text-sm">
                        <span className="text-zinc-500">{set.set_number}</span>
                        <span className="text-center text-zinc-200">{formatWeight(set.weight_kg)}</span>
                        <span className="text-right text-zinc-200">{set.reps ?? '—'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
