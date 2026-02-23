'use client'

import { useState, useEffect, useCallback } from 'react'
import { ExerciseCard } from '@/components/exercises/ExerciseCard'
import { SearchBar } from '@/components/ui/SearchBar'
import { supabase } from '@/lib/supabase'
import { Exercise } from '@workout-tracker/types'

interface ExerciseWithHistory extends Exercise {
  lastPerformed?: string | null
  lastWeight?: number | null
  lastReps?: number | null
}

type Tab = 'mine' | 'all'

export default function ExercisesPage() {
  const [tab, setTab] = useState<Tab>('mine')
  const [search, setSearch] = useState('')
  const [myExercises, setMyExercises] = useState<ExerciseWithHistory[]>([])
  const [allExercises, setAllExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)

  const fetchMyExercises = useCallback(async (query: string) => {
    // Exercises that appear in at least one workout, with last set data
    const { data } = await supabase
      .from('workout_exercises')
      .select(`
        exercise:exercises (id, name, category, muscle_groups, created_at),
        sets (weight_kg, reps, completed_at),
        workout:workouts (date)
      `)
      .order('workout(date)', { ascending: false })

    if (!data) return

    // Deduplicate by exercise id, keep most recent data
    const seen = new Map<string, ExerciseWithHistory>()
    for (const we of data) {
      const ex = we.exercise as unknown as Exercise
      if (!ex || seen.has(ex.id)) continue

      const sets = (we.sets ?? []) as { weight_kg: number | null; reps: number | null; completed_at: string | null }[]
      const lastSet = sets.sort((a, b) =>
        (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
      )[0]

      seen.set(ex.id, {
        ...ex,
        lastPerformed: (we.workout as unknown as { date: string })?.date ?? null,
        lastWeight: lastSet?.weight_kg ?? null,
        lastReps: lastSet?.reps ?? null,
      })
    }

    let exercises = Array.from(seen.values())
    if (query) {
      exercises = exercises.filter((e) =>
        e.name.toLowerCase().includes(query.toLowerCase())
      )
    }
    setMyExercises(exercises)
  }, [])

  const fetchAllExercises = useCallback(async (query: string) => {
    let q = supabase.from('exercises').select('*').order('name')
    if (query) q = q.ilike('name', `%${query}%`)
    const { data } = await q.limit(100)
    setAllExercises(data ?? [])
  }, [])

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchMyExercises(search), fetchAllExercises(search)]).finally(() =>
      setLoading(false)
    )
  }, [search, fetchMyExercises, fetchAllExercises])

  const displayedExercises = tab === 'mine' ? myExercises : allExercises

  return (
    <div className="py-6 space-y-5">
      <h1 className="text-xl font-bold text-zinc-100">Exercises</h1>

      <SearchBar
        placeholder="Search exercises..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
      />

      <div className="flex rounded-xl bg-zinc-900 p-1 gap-1">
        {(['mine', 'all'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t
                ? 'bg-zinc-700 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t === 'mine' ? 'My Exercises' : 'All Exercises'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-zinc-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : displayedExercises.length === 0 ? (
        <div className="text-center py-12 text-zinc-600">
          {tab === 'mine' ? (
            <>
              <p>No exercises logged yet</p>
              <p className="text-sm mt-1">Start a workout to track exercises</p>
            </>
          ) : (
            <p>No exercises found{search ? ` for "${search}"` : ''}</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {displayedExercises.map((ex) => {
            const withHistory = ex as ExerciseWithHistory
            return (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                lastPerformed={withHistory.lastPerformed}
                lastWeight={withHistory.lastWeight}
                lastReps={withHistory.lastReps}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
