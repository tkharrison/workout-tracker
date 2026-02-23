-- Workout Tracker schema
-- Run this in the Supabase SQL editor to set up your database

-- Exercises library
create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (
    category in ('chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio', 'full_body', 'other')
  ),
  muscle_groups text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists exercises_name_idx on exercises using gin (to_tsvector('english', name));
create index if not exists exercises_category_idx on exercises (category);

-- Workouts
create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  date timestamptz not null default now(),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists workouts_date_idx on workouts (date desc);

-- Junction: exercises within a workout
create table if not exists workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references workouts (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  order_index integer not null default 0,
  notes text
);

create index if not exists workout_exercises_workout_idx on workout_exercises (workout_id);
create index if not exists workout_exercises_exercise_idx on workout_exercises (exercise_id);

-- Sets logged for each exercise in a workout
create table if not exists sets (
  id uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references workout_exercises (id) on delete cascade,
  set_number integer not null,
  reps integer,
  weight_kg numeric(6, 2),
  duration_sec integer,
  completed_at timestamptz
);

create index if not exists sets_workout_exercise_idx on sets (workout_exercise_id);

-- ---------------------------------------------------------------
-- Row Level Security
-- This is a single-user personal app with no auth, so we enable
-- RLS (required by Supabase) but allow full access via policies.
-- ---------------------------------------------------------------
alter table exercises enable row level security;
alter table workouts enable row level security;
alter table workout_exercises enable row level security;
alter table sets enable row level security;

create policy "allow_all" on exercises for all using (true) with check (true);
create policy "allow_all" on workouts for all using (true) with check (true);
create policy "allow_all" on workout_exercises for all using (true) with check (true);
create policy "allow_all" on sets for all using (true) with check (true);

-- ---------------------------------------------------------------
-- Seed data: common exercises
-- ---------------------------------------------------------------
insert into exercises (name, category, muscle_groups) values
  ('Bench Press', 'chest', array['chest', 'triceps', 'front delts']),
  ('Incline Bench Press', 'chest', array['upper chest', 'triceps']),
  ('Dumbbell Flyes', 'chest', array['chest']),
  ('Push-ups', 'chest', array['chest', 'triceps']),
  ('Pull-ups', 'back', array['lats', 'biceps']),
  ('Barbell Row', 'back', array['lats', 'rhomboids', 'biceps']),
  ('Lat Pulldown', 'back', array['lats', 'biceps']),
  ('Deadlift', 'back', array['hamstrings', 'glutes', 'lower back', 'traps']),
  ('Overhead Press', 'shoulders', array['front delts', 'triceps']),
  ('Lateral Raise', 'shoulders', array['side delts']),
  ('Face Pull', 'shoulders', array['rear delts', 'traps']),
  ('Barbell Curl', 'arms', array['biceps']),
  ('Hammer Curl', 'arms', array['biceps', 'brachialis']),
  ('Tricep Pushdown', 'arms', array['triceps']),
  ('Skull Crusher', 'arms', array['triceps']),
  ('Squat', 'legs', array['quads', 'glutes', 'hamstrings']),
  ('Romanian Deadlift', 'legs', array['hamstrings', 'glutes']),
  ('Leg Press', 'legs', array['quads', 'glutes']),
  ('Lunges', 'legs', array['quads', 'glutes']),
  ('Calf Raise', 'legs', array['calves']),
  ('Plank', 'core', array['core', 'abs']),
  ('Crunch', 'core', array['abs']),
  ('Ab Wheel Rollout', 'core', array['abs', 'core']),
  ('Running', 'cardio', array['cardiovascular']),
  ('Cycling', 'cardio', array['cardiovascular', 'legs'])
on conflict do nothing;
