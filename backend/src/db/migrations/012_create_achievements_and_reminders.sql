-- Achievement.rule: скільки занять треба завершити.
-- awarded: Date лежить на зв'язку User —— Achievement і пишеться один раз.
-- Reminder.time: момент finish(), не дата з розкладу. Зв'язку з User на діаграмі немає.

create table if not exists achievements (
  id integer generated always as identity primary key,
  name text not null,
  rule integer not null,
  constraint achievements_rule_positive check (rule > 0)
);

create table if not exists user_achievements (
  user_id integer not null references users (id) on delete cascade,
  achievement_id integer not null references achievements (id) on delete cascade,
  awarded date not null,
  primary key (user_id, achievement_id)
);

create table if not exists reminders (
  session_id integer primary key references training_sessions (id) on delete cascade,
  time timestamptz not null
);
