import { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const workoutTools = [
  {
    name: 'list_workouts',
    description: 'List recent workouts, optionally filtered by date range',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results (default 10)', default: 10 },
        from_date: { type: 'string', description: 'Start date ISO string (inclusive)' },
        to_date: { type: 'string', description: 'End date ISO string (inclusive)' },
      },
    },
    schema: z.object({
      limit: z.number().optional().default(10),
      from_date: z.string().optional(),
      to_date: z.string().optional(),
    }),
    async execute(supabase: SupabaseClient, args: { limit?: number; from_date?: string; to_date?: string }) {
      let query = supabase
        .from('workouts')
        .select('*, workout_exercises(count)')
        .order('date', { ascending: false })
        .limit(args.limit ?? 10)

      if (args.from_date) query = query.gte('date', args.from_date)
      if (args.to_date) query = query.lte('date', args.to_date)

      const { data, error } = await query
      if (error) throw error
      return data
    },
  },

  {
    name: 'get_workout',
    description: 'Get full details of a workout including exercises and sets',
    inputSchema: {
      type: 'object' as const,
      properties: {
        workout_id: { type: 'string', description: 'UUID of the workout' },
      },
      required: ['workout_id'],
    },
    schema: z.object({ workout_id: z.string().uuid() }),
    async execute(supabase: SupabaseClient, args: { workout_id: string }) {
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
        .eq('id', args.workout_id)
        .single()
      if (error) throw error
      return data
    },
  },

  {
    name: 'create_workout',
    description: 'Create a new workout session',
    inputSchema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Workout name' },
        date: { type: 'string', description: 'ISO date string (defaults to now)' },
        notes: { type: 'string', description: 'Optional notes' },
      },
      required: ['name'],
    },
    schema: z.object({
      name: z.string(),
      date: z.string().optional(),
      notes: z.string().optional(),
    }),
    async execute(supabase: SupabaseClient, args: { name: string; date?: string; notes?: string }) {
      const { data, error } = await supabase
        .from('workouts')
        .insert({
          name: args.name,
          date: args.date ?? new Date().toISOString(),
          notes: args.notes ?? null,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
  },

  {
    name: 'add_exercise_to_workout',
    description: 'Add an exercise to an existing workout',
    inputSchema: {
      type: 'object' as const,
      properties: {
        workout_id: { type: 'string', description: 'UUID of the workout' },
        exercise_id: { type: 'string', description: 'UUID of the exercise' },
        notes: { type: 'string', description: 'Optional notes for this exercise' },
      },
      required: ['workout_id', 'exercise_id'],
    },
    schema: z.object({
      workout_id: z.string().uuid(),
      exercise_id: z.string().uuid(),
      notes: z.string().optional(),
    }),
    async execute(supabase: SupabaseClient, args: { workout_id: string; exercise_id: string; notes?: string }) {
      // Get current max order index
      const { data: existing } = await supabase
        .from('workout_exercises')
        .select('order_index')
        .eq('workout_id', args.workout_id)
        .order('order_index', { ascending: false })
        .limit(1)

      const nextOrder = existing?.[0]?.order_index != null ? existing[0].order_index + 1 : 0

      const { data, error } = await supabase
        .from('workout_exercises')
        .insert({
          workout_id: args.workout_id,
          exercise_id: args.exercise_id,
          order_index: nextOrder,
          notes: args.notes ?? null,
        })
        .select('*, exercise:exercises (*)')
        .single()
      if (error) throw error
      return data
    },
  },

  {
    name: 'log_set',
    description: 'Log a set for an exercise in a workout',
    inputSchema: {
      type: 'object' as const,
      properties: {
        workout_exercise_id: { type: 'string', description: 'UUID of the workout_exercise entry' },
        reps: { type: 'number', description: 'Number of reps' },
        weight_kg: { type: 'number', description: 'Weight in kilograms' },
        duration_sec: { type: 'number', description: 'Duration in seconds (for timed exercises)' },
      },
      required: ['workout_exercise_id'],
    },
    schema: z.object({
      workout_exercise_id: z.string().uuid(),
      reps: z.number().optional(),
      weight_kg: z.number().optional(),
      duration_sec: z.number().optional(),
    }),
    async execute(supabase: SupabaseClient, args: { workout_exercise_id: string; reps?: number; weight_kg?: number; duration_sec?: number }) {
      // Get next set number
      const { data: existing } = await supabase
        .from('sets')
        .select('set_number')
        .eq('workout_exercise_id', args.workout_exercise_id)
        .order('set_number', { ascending: false })
        .limit(1)

      const nextSetNumber = existing?.[0]?.set_number != null ? existing[0].set_number + 1 : 1

      const { data, error } = await supabase
        .from('sets')
        .insert({
          workout_exercise_id: args.workout_exercise_id,
          set_number: nextSetNumber,
          reps: args.reps ?? null,
          weight_kg: args.weight_kg ?? null,
          duration_sec: args.duration_sec ?? null,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
  },

  {
    name: 'complete_workout',
    description: 'Mark a workout as completed',
    inputSchema: {
      type: 'object' as const,
      properties: {
        workout_id: { type: 'string', description: 'UUID of the workout' },
      },
      required: ['workout_id'],
    },
    schema: z.object({ workout_id: z.string().uuid() }),
    async execute(supabase: SupabaseClient, args: { workout_id: string }) {
      const { data, error } = await supabase
        .from('workouts')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', args.workout_id)
        .select()
        .single()
      if (error) throw error
      return data
    },
  },
]
