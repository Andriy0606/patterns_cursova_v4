-- duration: Integer[0..1] на зв'язку Workout —— Exercise, у секундах.
-- Силовий день заповнює repetitions, кардіо і йога — duration. Рівно одне з двох.

alter table workout_exercises
  alter column repetitions drop not null;

alter table workout_exercises
  drop constraint workout_exercises_repetitions_positive;

alter table workout_exercises
  add column duration integer;

alter table workout_exercises
  add constraint workout_exercises_repetitions_positive
  check (repetitions is null or repetitions > 0);

alter table workout_exercises
  add constraint workout_exercises_duration_positive
  check (duration is null or duration > 0);

alter table workout_exercises
  add constraint workout_exercises_one_measure
  check (
    (repetitions is not null and duration is null)
    or (repetitions is null and duration is not null)
  );
