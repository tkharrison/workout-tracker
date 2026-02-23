'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { SearchBar } from '@/components/ui/SearchBar'
import { supabase } from '@/lib/supabase'

interface ExerciseResult {
  id: string
  name: string
  category: string
}

interface LoggedSet {
  reps: string
  weight_kg: string
}

interface ActiveExercise {
  exercise: ExerciseResult
  sets: LoggedSet[]
}

export default function NewWorkoutPage() {
  const router = useRouter()
  const [workoutName, setWorkoutName] = useState(`Workout ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
  const [exerciseSearch, setExerciseSearch] = useState('')
  const [searchResults, setSearchResults] = useState<ExerciseResult[]>([])
  const [activeExercises, setActiveExercises] = useState<ActiveExercise[]>([])
  const [saving, setSaving] = useState(false)

  async function handleSearch(query: string) {
    setExerciseSearch(query)
    if (query.length < 2) {
      setSearchResults([])
      return
    }
    const { data } = await supabase
      .from('exercises')
      .select('id, name, category')
      .ilike('name', `%${query}%`)
      .limit(10)
    setSearchResults(data ?? [])
  }

  function addExercise(exercise: ExerciseResult) {
    if (activeExercises.find((ae) => ae.exercise.id === exercise.id)) return
    setActiveExercises((prev) => [...prev, { exercise, sets: [{ reps: '', weight_kg: '' }] }])
    setExerciseSearch('')
    setSearchResults([])
  }

  function addSet(exerciseIdx: number) {
    setActiveExercises((prev) =>
      prev.map((ae, i) =>
        i === exerciseIdx ? { ...ae, sets: [...ae.sets, { reps: '', weight_kg: '' }] } : ae
      )
    )
  }

  function updateSet(exerciseIdx: number, setIdx: number, field: 'reps' | 'weight_kg', value: string) {
    setActiveExercises((prev) =>
      prev.map((ae, i) =>
        i === exerciseIdx
          ? {
              ...ae,
              sets: ae.sets.map((s, si) => (si === setIdx ? { ...s, [field]: value } : s)),
            }
          : ae
      )
    )
  }

  function removeSet(exerciseIdx: number, setIdx: number) {
    setActiveExercises((prev) =>
      prev.map((ae, i) =>
        i === exerciseIdx ? { ...ae, sets: ae.sets.filter((_, si) => si !== setIdx) } : ae
      )
    )
  }

  function removeExercise(exerciseIdx: number) {
    setActiveExercises((prev) => prev.filter((_, i) => i !== exerciseIdx))
  }

  async function handleFinish() {
    setSaving(true)
    try {
      const { data: workout, error: workoutError } = await supabase
        .from('workouts')
        .insert({ name: workoutName, date: new Date().toISOString(), completed_at: new Date().toISOString() })
        .select()
        .single()

      if (workoutError || !workout) throw workoutError

      for (let i = 0; i < activeExercises.length; i++) {
        const ae = activeExercises[i]
        const { data: we, error: weError } = await supabase
          .from('workout_exercises')
          .insert({ workout_id: workout.id, exercise_id: ae.exercise.id, order_index: i })
          .select()
          .single()

        if (weError || !we) continue

        const validSets = ae.sets.filter((s) => s.reps || s.weight_kg)
        if (validSets.length > 0) {
          await supabase.from('sets').insert(
            validSets.map((s, si) => ({
              workout_exercise_id: we.id,
              set_number: si + 1,
              reps: s.reps ? parseInt(s.reps) : null,
              weight_kg: s.weight_kg ? parseFloat(s.weight_kg) : null,
              completed_at: new Date().toISOString(),
            }))
          )
        }
      }

      router.push(`/workouts/${workout.id}`)
    } catch {
      setSaving(false)
    }
  }

  return (
    <div className="py-6 space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="text-zinc-500 hover:text-zinc-300 p-1 -ml-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-zinc-100">New Workout</h1>
      </div>

      <Input
        label="Workout name"
        value={workoutName}
        onChange={(e) => setWorkoutName(e.target.value)}
      />

      <div className="space-y-2">
        <SearchBar
          placeholder="Search exercises..."
          value={exerciseSearch}
          onChange={(e) => handleSearch(e.target.value)}
          onClear={() => { setExerciseSearch(''); setSearchResults([]) }}
        />
        {searchResults.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            {searchResults.map((ex) => (
              <button
                key={ex.id}
                onClick={() => addExercise(ex)}
                className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-zinc-800 transition-colors border-b border-zinc-800 last:border-0"
              >
                <span className="text-zinc-100 text-sm">{ex.name}</span>
                <span className="text-xs text-zinc-500 capitalize">{ex.category.replace('_', ' ')}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {activeExercises.map((ae, exerciseIdx) => (
        <Card key={ae.exercise.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <p className="font-semibold text-zinc-100">{ae.exercise.name}</p>
              <button
                onClick={() => removeExercise(exerciseIdx)}
                className="text-zinc-600 hover:text-red-400 p-1 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-center text-xs text-zinc-500 pb-1">
                <span className="w-8 text-center">Set</span>
                <span>Weight (kg)</span>
                <span>Reps</span>
                <span className="w-6" />
              </div>
              {ae.sets.map((set, setIdx) => (
                <div key={setIdx} className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-center">
                  <span className="w-8 text-center text-sm text-zinc-500">{setIdx + 1}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="0"
                    value={set.weight_kg}
                    onChange={(e) => updateSet(exerciseIdx, setIdx, 'weight_kg', e.target.value)}
                    className="h-12 rounded-xl bg-zinc-800 border border-zinc-700 px-3 text-center text-zinc-50 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="0"
                    value={set.reps}
                    onChange={(e) => updateSet(exerciseIdx, setIdx, 'reps', e.target.value)}
                    className="h-12 rounded-xl bg-zinc-800 border border-zinc-700 px-3 text-center text-zinc-50 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
                  />
                  <button
                    onClick={() => removeSet(exerciseIdx, setIdx)}
                    className="w-6 h-6 flex items-center justify-center text-zinc-600 hover:text-red-400 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => addSet(exerciseIdx)}
                className="w-full mt-1"
              >
                + Add set
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {activeExercises.length > 0 && (
        <Button
          size="lg"
          className="w-full"
          onClick={handleFinish}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Finish Workout'}
        </Button>
      )}
    </div>
  )
}
