-- Готові програми: вправи одного заняття розкладені на кілька днів.
-- Дні 9, 11 і 19 уже були різними, їх не чіпаємо.
-- Повторний запуск нічого не робить.

do $$
begin
  if exists (select 1 from workouts where program_id = 10 and day = 2) then
    return;
  end if;

  insert into workouts (program_id, day, type) values
    (10, 2, 'strength'),
    (12, 2, 'strength'),
    (12, 3, 'strength'),
    (13, 2, 'strength'),
    (14, 2, 'strength'),
    (15, 2, 'strength'),
    (16, 2, 'strength'),
    (17, 2, 'strength'),
    (18, 2, 'strength'),
    (20, 2, 'strength'),
    (21, 2, 'strength'),
    (22, 2, 'strength'),
    (23, 2, 'strength'),
    (24, 2, 'strength'),
    (25, 2, 'strength'),
    (26, 2, 'strength'),
    (27, 2, 'strength'),
    (27, 3, 'strength'),
    (28, 2, 'strength'),
    (28, 3, 'strength');

  -- Груди в залі: жими лишаються на дні 1, розведення — день 2
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 10 and w.day = 2
    and we.workout_id = 11 and we.exercise_id = 13;

  -- Груди з усіх кутів: горизонталь, похила, низ
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 12 and w.day = 2
    and we.workout_id = 14 and we.exercise_id in (3, 14, 17);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 12 and w.day = 3
    and we.workout_id = 14 and we.exercise_id in (19, 22);

  -- Похилі груди
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 13 and w.day = 2
    and we.workout_id = 15 and we.exercise_id = 20;

  -- Внутрішні груди
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 14 and w.day = 2
    and we.workout_id = 16 and we.exercise_id in (18, 23);

  -- Трицепс для початківців
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 15 and w.day = 2
    and we.workout_id = 18 and we.exercise_id = 32;

  -- Руки за 8 тижнів: біцепс на дні 1, трицепс на дні 2
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 16 and w.day = 2
    and we.workout_id = 19 and we.exercise_id in (26, 28, 29, 32);

  -- Біцепс для початківців
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 17 and w.day = 2
    and we.workout_id = 17 and we.exercise_id = 27;

  -- Ноги для початківців і ноги на масу: присідання окремо від задньої поверхні
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 18 and w.day = 2
    and we.workout_id = 20 and we.exercise_id in (37, 38, 40);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 20 and w.day = 2
    and we.workout_id = 23 and we.exercise_id in (36, 38, 39);

  -- Прес
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 21 and w.day = 2
    and we.workout_id = 24 and we.exercise_id in (42, 43);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 22 and w.day = 2
    and we.workout_id = 25 and we.exercise_id in (42, 44, 46);

  -- Спина: горизонтальні тяги і вертикальні
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 23 and w.day = 2
    and we.workout_id = 26 and we.exercise_id in (48, 49);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 24 and w.day = 2
    and we.workout_id = 27 and we.exercise_id in (48, 49);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 25 and w.day = 2
    and we.workout_id = 28 and we.exercise_id in (48, 49);

  -- Фул баді для початківців
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 26 and w.day = 2
    and we.workout_id = 29 and we.exercise_id in (7, 36, 48);

  -- Фул баді на силу: три дні по дві вправи
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 27 and w.day = 2
    and we.workout_id = 30 and we.exercise_id in (6, 9);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 27 and w.day = 3
    and we.workout_id = 30 and we.exercise_id in (8, 49);

  -- Фул баді на масу: жим, тяга, ноги
  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 28 and w.day = 2
    and we.workout_id = 31 and we.exercise_id in (27, 47);

  update workout_exercises we
  set workout_id = w.id
  from workouts w
  where w.program_id = 28 and w.day = 3
    and we.workout_id = 31 and we.exercise_id in (38, 41);
end $$;
