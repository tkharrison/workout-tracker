import { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const statsTools = [
  {
    name: 'get_stats',
    description: 'Get overall workout statistics and summary',
    inputSchema: {
      type: 'object' as const,
      properties: {
        from_date: { type: 'string', description: 'Start date for stats window (ISO string)' },
      },
    },
    schema: z.object({
      from_date: z.string().optional(),
    }),
    async execute(supabase: SupabaseClient, args: { from_date?: string }) {
      let workoutQuery = supabase
        .from('workouts')
        .select('id, date, completed_at')
        .not('completed_at', 'is', null)

      if (args.from_date) workoutQuery = workoutQuery.gte('date', args.from_date)

      const { data: workouts, error: workoutError } = await workoutQuery
      if (workoutError) throw workoutError

      const workoutIds = (workouts ?? []).map((w) => w.id)

      if (workoutIds.length === 0) {
        return {
          total_workouts: 0,
          total_sets: 0,
          total_volume_kg: 0,
          most_frequent_exercises: [],
          personal_records: [],
        }
      }

      const { data: weData } = await supabase
        .from('workout_exercises')
        .select('exercise_id, exercise:exercises(name), sets(reps, weight_kg)')
        .in('workout_id', workoutIds)

      let totalSets = 0
      let totalVolume = 0
      const exerciseCount = new Map<string, { name: string; count: number }>()

      for (const we of weData ?? []) {
        const sets = (we.sets ?? []) as { reps: number | null; weight_kg: number | null }[]
        totalSets += sets.length
        for (const s of sets) {
          totalVolume += (s.reps ?? 0) * (s.weight_kg ?? 0)
        }
        const exName = (we.exercise as unknown as { name: string })?.name ?? 'Unknown'
        const existing = exerciseCount.get(we.exercise_id as string)
        exerciseCount.set(we.exercise_id as string, {
          name: exName,
          count: (existing?.count ?? 0) + 1,
        })
      }

      const mostFrequent = Array.from(exerciseCount.entries())
        .map(([id, { name, count }]) => ({ exercise_id: id, name, sessions: count }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 5)

      return {
        total_workouts: workouts?.length ?? 0,
        total_sets: totalSets,
        total_volume_kg: Math.round(totalVolume),
        most_frequent_exercises: mostFrequent,
      }
    },
  },
]
