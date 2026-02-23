export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'core'
  | 'cardio'
  | 'full_body'
  | 'other'

export interface Exercise {
  id: string
  name: string
  category: ExerciseCategory
  muscle_groups: string[]
  created_at: string
}

export interface Set {
  id: string
  workout_exercise_id: string
  set_number: number
  reps: number | null
  weight_kg: number | null
  duration_sec: number | null
  completed_at: string | null
}

export interface WorkoutExercise {
  id: string
  workout_id: string
  exercise_id: string
  order_index: number
  notes: string | null
  exercise?: Exercise
  sets?: Set[]
}

export interface Workout {
  id: string
  name: string
  date: string
  notes: string | null
  completed_at: string | null
  created_at: string
  workout_exercises?: WorkoutExercise[]
}

// Progress tracking types
export interface ExerciseSession {
  workout_id: string
  workout_name: string
  date: string
  sets: Set[]
  max_weight_kg: number | null
  total_volume: number // sets × reps × weight
}

export interface ExerciseProgress {
  exercise: Exercise
  sessions: ExerciseSession[]
  personal_record: {
    weight_kg: number
    reps: number
    date: string
  } | null
}

// API response types
export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  per_page: number
}
