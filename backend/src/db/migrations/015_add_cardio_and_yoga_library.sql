-- Полиці бібліотеки «Кардіо» і «Йога».
-- Порожня бібліотека наповнюється seed-скриптом. Тут додаємо програми лише тоді,
-- коли бібліотека вже є і цих назв ще немає.

do $$
declare
  run_id integer;
  rope_id integer;
  jack_id integer;
  mountain_id integer;
  burpee_id integer;
  child_id integer;
  warrior_id integer;
  dog_id integer;
  tree_id integer;
  program_id integer;
  workout_id integer;
begin
  if not exists (
    select 1 from training_programs where individual = false
  ) then
    return;
  end if;

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Біг на місці', array['Ноги'], 'easy', '{}', false
  where not exists (select 1 from exercises where name = 'Біг на місці');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Стрибки на скакалці', array['Ноги'], 'medium', array['скакалка'], false
  where not exists (select 1 from exercises where name = 'Стрибки на скакалці');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Стрибки jumping jack', array['Фул баді'], 'easy', '{}', false
  where not exists (select 1 from exercises where name = 'Стрибки jumping jack');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Скелелаз', array['Прес', 'Ноги'], 'medium', '{}', false
  where not exists (select 1 from exercises where name = 'Скелелаз');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Берпі', array['Фул баді'], 'hard', '{}', false
  where not exists (select 1 from exercises where name = 'Берпі');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Поза дитини', array['Спина'], 'easy', '{}', false
  where not exists (select 1 from exercises where name = 'Поза дитини');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Поза воїна', array['Ноги'], 'medium', '{}', false
  where not exists (select 1 from exercises where name = 'Поза воїна');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Собака мордою вниз', array['Спина', 'Ноги'], 'easy', '{}', false
  where not exists (select 1 from exercises where name = 'Собака мордою вниз');

  insert into exercises (name, muscles, difficulty, equipment, weighted)
  select 'Поза дерева', array['Ноги'], 'easy', '{}', false
  where not exists (select 1 from exercises where name = 'Поза дерева');

  select id into run_id from exercises where name = 'Біг на місці';
  select id into rope_id from exercises where name = 'Стрибки на скакалці';
  select id into jack_id from exercises where name = 'Стрибки jumping jack';
  select id into mountain_id from exercises where name = 'Скелелаз';
  select id into burpee_id from exercises where name = 'Берпі';
  select id into child_id from exercises where name = 'Поза дитини';
  select id into warrior_id from exercises where name = 'Поза воїна';
  select id into dog_id from exercises where name = 'Собака мордою вниз';
  select id into tree_id from exercises where name = 'Поза дерева';

  if not exists (
    select 1 from training_programs
    where individual = false and name = 'Кардіо для початківців'
  ) then
    insert into training_programs (name, individual, "group")
    values ('Кардіо для початківців', false, 'Кардіо')
    returning id into program_id;

    insert into workouts (program_id, day, type) values (program_id, 1, 'cardio')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, run_id, 180), (workout_id, jack_id, 60);

    insert into workouts (program_id, day, type) values (program_id, 2, 'cardio')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, rope_id, 90), (workout_id, run_id, 120);
  end if;

  if not exists (
    select 1 from training_programs
    where individual = false and name = 'Інтервальне кардіо'
  ) then
    insert into training_programs (name, individual, "group")
    values ('Інтервальне кардіо', false, 'Кардіо')
    returning id into program_id;

    insert into workouts (program_id, day, type) values (program_id, 1, 'cardio')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, rope_id, 120), (workout_id, mountain_id, 60);

    insert into workouts (program_id, day, type) values (program_id, 2, 'cardio')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, burpee_id, 45), (workout_id, jack_id, 90);
  end if;

  if not exists (
    select 1 from training_programs
    where individual = false and name = 'Йога для початківців'
  ) then
    insert into training_programs (name, individual, "group")
    values ('Йога для початківців', false, 'Йога')
    returning id into program_id;

    insert into workouts (program_id, day, type) values (program_id, 1, 'yoga')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, child_id, 90), (workout_id, dog_id, 60);

    insert into workouts (program_id, day, type) values (program_id, 2, 'yoga')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, warrior_id, 60), (workout_id, tree_id, 60);
  end if;

  if not exists (
    select 1 from training_programs
    where individual = false and name = 'Йога на гнучкість'
  ) then
    insert into training_programs (name, individual, "group")
    values ('Йога на гнучкість', false, 'Йога')
    returning id into program_id;

    insert into workouts (program_id, day, type) values (program_id, 1, 'yoga')
    returning id into workout_id;
    insert into workout_exercises (workout_id, exercise_id, duration)
    values (workout_id, dog_id, 90), (workout_id, child_id, 120), (workout_id, warrior_id, 60);
  end if;
end $$;
