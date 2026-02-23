import Link from 'next/link'
import { Workout } from '@workout-tracker/types'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/lib/utils'

interface WorkoutCardProps {
  workout: Workout & { exercise_count?: number }
}

export function WorkoutCard({ workout }: WorkoutCardProps) {
  const exerciseCount = workout.exercise_count ?? workout.workout_exercises?.length ?? 0

  return (
    <Link href={`/workouts/${workout.id}`}>
      <Card className="active:scale-[0.98] transition-transform cursor-pointer hover:border-zinc-700">
        <CardContent className="pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-zinc-100 truncate">{workout.name}</p>
              <p className="text-sm text-zinc-500 mt-0.5">{formatDate(workout.date)}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              {workout.completed_at ? (
                <Badge variant="success">Done</Badge>
              ) : (
                <Badge variant="warning">In progress</Badge>
              )}
              <span className="text-xs text-zinc-500">
                {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
