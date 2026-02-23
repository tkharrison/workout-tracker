import Link from 'next/link'
import { Exercise } from '@workout-tracker/types'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

interface ExerciseCardProps {
  exercise: Exercise
  lastPerformed?: string | null
  lastWeight?: number | null
  lastReps?: number | null
  isPR?: boolean
}

export function ExerciseCard({ exercise, lastPerformed, lastWeight, lastReps, isPR }: ExerciseCardProps) {
  return (
    <Link href={`/exercises/${exercise.id}`}>
      <Card className="active:scale-[0.98] transition-transform cursor-pointer hover:border-zinc-700">
        <CardContent className="pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-zinc-100">{exercise.name}</p>
                {isPR && <Badge variant="pr">PR</Badge>}
              </div>
              <p className="text-sm text-zinc-500 mt-0.5 capitalize">{exercise.category.replace('_', ' ')}</p>
              {exercise.muscle_groups.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {exercise.muscle_groups.slice(0, 3).map((m) => (
                    <Badge key={m}>{m}</Badge>
                  ))}
                </div>
              )}
            </div>
            {(lastWeight || lastReps) && (
              <div className="text-right shrink-0">
                {lastWeight && (
                  <p className="text-sm font-medium text-zinc-200">{lastWeight} kg</p>
                )}
                {lastReps && (
                  <p className="text-xs text-zinc-500">{lastReps} reps</p>
                )}
                {lastPerformed && (
                  <p className="text-xs text-zinc-600 mt-1">
                    {new Date(lastPerformed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
