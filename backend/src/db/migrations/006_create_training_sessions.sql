-- TrainingSession: дата і калорії. Зв'язок із користувачем і з днем програми (Workout).
-- id у діаграмі немає; сурогат потрібен, щоб оновлювати те саме заняття.
-- started — слід виклику start(), не статус. Пропущене окремо не пишеться: його видно з дати.

create table if not exists training_sessions (
  id integer generated always as identity primary key,
  user_id integer not null references users (id) on delete cascade,
  workout_id integer not null references workouts (id) on delete cascade,
  date date not null,
  calories integer,
  started boolean not null default false,
  unique (user_id, workout_id, date),
  constraint training_sessions_calories_non_negative check (calories is null or calories >= 0)
);
