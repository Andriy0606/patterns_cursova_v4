-- load: Real[0..1] на RepetitionAssignment, кілограми снаряда.
-- Для TimedAssignment колонка порожня. Рівно одне з repetitions або duration лишається.

alter table workout_exercises
  add column load double precision;

alter table workout_exercises
  add constraint workout_exercises_load_positive
  check (load is null or load > 0);

alter table workout_exercises
  add constraint workout_exercises_load_with_repetitions
  check (load is null or repetitions is not null);
