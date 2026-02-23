import { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const exerciseTools = [
  {
    name: 'search_exercises',
    description: 'Search the exercise library by name or category',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Search term (name or partial name)' },
        category: {
          type: 'string',
          description: 'Filter by category: chest, back, shoulders, arms, legs, core, cardio, full_body, other',
        },
        limit: { type: 'number', description: 'Max results (default 20)' },
      },
    },
    schema: z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      limit: z.number().optional().default(20),
    }),
    async execute(supabase: SupabaseClient, args: { query?: string; category?: string; limit?: number }) {
      let q = supabase.from('exercises').select('*').order('name').limit(args.limit ?? 20)
      if (args.query) q = q.ilike('name', `%${args.query}%`)
      if (args.category) q = q.eq('category', args.category)
      const { data, error } = await q
      if (error) throw error
      return data
    },
  },

  {
    name: 'get_exercise_progress',
    description: 'Get progress history and personal records for an exercise',
    inputSchema: {
      type: 'object' as const,
      properties: {
        exercise_id: { type: 'string', description: 'UUID of the exercise' },
        limit_sessions: { type: 'number', description: 'Number of recent sessions to return (default 20)' },
      },
      required: ['exercise_id'],
    },
    schema: z.object({
      exercise_id: z.string().uuid(),
      limit_sessions: z.number().optional().default(20),
    }),
    async execute(supabase: SupabaseClient, args: { exercise_id: string; limit_sessions?: number }) {
      const [exerciseRes, historyRes] = await Promise.all([
        supabase.from('exercises').select('*').eq('id', args.exercise_id).single(),
        supabase
          .from('workout_exercises')
          .select(`
            id,
            workout:workouts (id, name, date),
            sets (id, set_number, reps, weight_kg, duration_sec)
          `)
          .eq('exercise_id', args.exercise_id)
          .order('workout(date)', { ascending: false })
          .limit(args.limit_sessions ?? 20),
      ])

      if (exerciseRes.error) throw exerciseRes.error

      const sessions = (historyRes.data ?? []).map((we) => {
        const workout = we.workout as unknown as { id: string; name: string; date: string }
        const sets = (we.sets ?? []) as { weight_kg: number | null; reps: number | null }[]
        const maxWeight = sets.reduce<number | null>((max, s) => {
          if (!s.weight_kg) return max
          return max === null || s.weight_kg > max ? s.weight_kg : max
        }, null)
        const totalVolume = sets.reduce((sum, s) => sum + (s.reps ?? 0) * (s.weight_kg ?? 0), 0)

        return {
          workout_id: workout?.id,
          workout_name: workout?.name,
          date: workout?.date,
          sets: we.sets,
          max_weight_kg: maxWeight,
          total_volume: totalVolume,
        }
      })

      // Find PR
      let pr: { weight_kg: number; reps: number; date: string } | null = null
      for (const session of sessions) {
        for (const set of (session.sets ?? []) as { weight_kg: number | null; reps: number | null }[]) {
          if (set.weight_kg && (!pr || set.weight_kg > pr.weight_kg)) {
            pr = { weight_kg: set.weight_kg, reps: set.reps ?? 0, date: session.date ?? '' }
          }
        }
      }

      return {
        exercise: exerciseRes.data,
        sessions,
        personal_record: pr,
        total_sessions: sessions.length,
      }
    },
  },
]
