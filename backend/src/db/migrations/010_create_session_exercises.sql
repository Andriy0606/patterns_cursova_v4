-- ExerciseAssignment, які TrainingSession.record зберігає на занятті.
-- Ті самі поля, що й призначення дня: повтори або секунди, і вага снаряда.
-- План у workout_exercises цим не перезаписується.

create table if not exists session_exercises (
  session_id integer not null references training_sessions (id) on delete cascade,
  exercise_id integer not null references exercises (id) on delete restrict,
  repetitions integer,
  duration integer,
  load double precision,
  primary key (session_id, exercise_id),
  constraint session_exercises_repetitions_positive check (repetitions is null or repetitions > 0),
  constraint session_exercises_duration_positive check (duration is null or duration > 0),
  constraint session_exercises_one_measure check (
    (repetitions is not null and duration is null)
    or (repetitions is null and duration is not null)
  ),
  constraint session_exercises_load_positive check (load is null or load > 0),
  constraint session_exercises_load_with_repetitions check (load is null or repetitions is not null)
);
