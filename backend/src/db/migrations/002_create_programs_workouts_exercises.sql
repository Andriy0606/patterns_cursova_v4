-- Composite: TrainingProgram ◆→ Workout; Workout → Exercise (repetitions на зв'язку).
-- Exercise зберігається в каталозі окремо (не зникає з видаленням програми).

create table if not exists training_programs (
  id integer generated always as identity primary key,
  name text not null,
  individual boolean not null
);

-- User 0..* —— 0..* TrainingProgram
create table if not exists user_programs (
  user_id integer not null references users (id) on delete cascade,
  program_id integer not null references training_programs (id) on delete cascade,
  primary key (user_id, program_id)
);

-- На діаграмі в Workout немає id; у БД сурогатний ключ потрібен для FK (сесії, вправи).
create table if not exists workouts (
  id integer generated always as identity primary key,
  program_id integer not null references training_programs (id) on delete cascade,
  day integer not null,
  type text not null,
  unique (program_id, day)
);

create table if not exists exercises (
  id integer generated always as identity primary key,
  name text not null,
  muscles text[] not null,
  difficulty text not null,
  equipment text[] not null default '{}',
  constraint exercises_muscles_not_empty check (cardinality(muscles) >= 1)
);

-- repetitions: Integer на асоціації Workout —— Exercise
create table if not exists workout_exercises (
  workout_id integer not null references workouts (id) on delete cascade,
  exercise_id integer not null references exercises (id) on delete restrict,
  repetitions integer not null,
  primary key (workout_id, exercise_id),
  constraint workout_exercises_repetitions_positive check (repetitions > 0)
);
