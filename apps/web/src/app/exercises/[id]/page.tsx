export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { ProgressChart } from '@/components/exercises/ProgressChart'
import { formatDate, formatWeight } from '@/lib/utils'
import { ExerciseSession } from '@workout-tracker/types'

async function getExerciseWithProgress(id: string) {
  const supabase = createServiceClient()

  const [exerciseRes, historyRes] = await Promise.all([
    supabase.from('exercises').select('*').eq('id', id).single(),
    supabase
      .from('workout_exercises')
      .select(`
        id,
        workout:workouts (id, name, date),
        sets (id, set_number, reps, weight_kg, duration_sec, completed_at)
      `)
      .eq('exercise_id', id)
      .order('workout(date)', { ascending: true }),
  ])

  if (exerciseRes.error || !exerciseRes.data) return null

  const sessions: ExerciseSession[] = (historyRes.data ?? []).map((we) => {
    const workout = we.workout as unknown as { id: string; name: string; date: string }
    const sets = (we.sets ?? []) as {
      id: string
      set_number: number
      reps: number | null
      weight_kg: number | null
      duration_sec: number | null
      completed_at: string | null
      workout_exercise_id?: string
    }[]

    const maxWeight = sets.reduce<number | null>((max, s) => {
      if (!s.weight_kg) return max
      return max === null || s.weight_kg > max ? s.weight_kg : max
    }, null)

    const totalVolume = sets.reduce((sum, s) => {
      return sum + (s.reps ?? 0) * (s.weight_kg ?? 0)
    }, 0)

    return {
      workout_id: workout?.id ?? '',
      workout_name: workout?.name ?? '',
      date: workout?.date ?? '',
      sets: sets.map((s) => ({
        ...s,
        workout_exercise_id: we.id,
      })),
      max_weight_kg: maxWeight,
      total_volume: totalVolume,
    }
  })

  // Personal record: heaviest single set
  let pr: { weight_kg: number; reps: number; date: string } | null = null
  for (const session of sessions) {
    for (const set of session.sets) {
      if (set.weight_kg && (!pr || set.weight_kg > pr.weight_kg)) {
        pr = { weight_kg: set.weight_kg, reps: set.reps ?? 0, date: session.date }
      }
    }
  }

  return {
    exercise: exerciseRes.data,
    sessions: sessions.reverse(), // most recent first for history
    sessionsChronological: sessions,
    pr,
  }
}

export default async function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getExerciseWithProgress(id)

  if (!data) notFound()

  const { exercise, sessions, sessionsChronological, pr } = data

  return (
    <div className="py-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/exercises" className="text-zinc-500 hover:text-zinc-300 p-1 -ml-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-zinc-100">{exercise.name}</h1>
          <p className="text-sm text-zinc-500 capitalize mt-0.5">
            {exercise.category.replace('_', ' ')}
            {exercise.muscle_groups?.length > 0 && ` · ${exercise.muscle_groups.join(', ')}`}
          </p>
        </div>
      </div>

      {pr && (
        <Card className="border-indigo-800/50">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Personal Record</p>
                <p className="text-2xl font-bold text-zinc-100">{formatWeight(pr.weight_kg)}</p>
                <p className="text-sm text-zinc-400 mt-0.5">{pr.reps} reps · {formatDate(pr.date)}</p>
              </div>
              <Badge variant="pr" className="text-sm px-3 py-1">PR</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {sessionsChronological.length >= 2 && (
        <Card>
          <CardHeader>
            <p className="text-sm font-medium text-zinc-400">Max Weight Progress</p>
          </CardHeader>
          <CardContent>
            <ProgressChart sessions={sessionsChronological} metric="weight" />
          </CardContent>
        </Card>
      )}

      {sessionsChronological.length >= 2 && (
        <Card>
          <CardHeader>
            <p className="text-sm font-medium text-zinc-400">Volume Progress</p>
          </CardHeader>
          <CardContent>
            <ProgressChart sessions={sessionsChronological} metric="volume" />
          </CardContent>
        </Card>
      )}

      <section>
        <h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">
          History ({sessions.length} {sessions.length === 1 ? 'session' : 'sessions'})
        </h2>
        {sessions.length === 0 ? (
          <p className="text-zinc-600 text-sm text-center py-8">No sessions logged yet</p>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <Card key={session.workout_id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Link href={`/workouts/${session.workout_id}`} className="font-medium text-zinc-200 hover:text-indigo-400 transition-colors text-sm">
                      {session.workout_name}
                    </Link>
                    <span className="text-xs text-zinc-500">{formatDate(session.date)}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-3 text-xs text-zinc-500 pb-1 border-b border-zinc-800">
                      <span>Set</span>
                      <span className="text-center">Weight</span>
                      <span className="text-right">Reps</span>
                    </div>
                    {[...session.sets]
                      .sort((a, b) => a.set_number - b.set_number)
                      .map((set) => (
                        <div key={set.id} className="grid grid-cols-3 text-sm">
                          <span className="text-zinc-500">{set.set_number}</span>
                          <span className="text-center text-zinc-200">{formatWeight(set.weight_kg)}</span>
                          <span className="text-right text-zinc-200">{set.reps ?? '—'}</span>
                        </div>
                      ))}
                  </div>
                  {session.max_weight_kg && (
                    <p className="text-xs text-zinc-600 mt-2">
                      Max {formatWeight(session.max_weight_kg)} · Volume {Math.round(session.total_volume)} kg
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
