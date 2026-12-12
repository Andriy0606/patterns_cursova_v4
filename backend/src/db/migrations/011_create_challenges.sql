-- Challenge і ChallengeProgress. Прогрес належить користувачу.
-- Спостерігачем є прогрес, не сам челендж.

create table if not exists challenges (
  id integer generated always as identity primary key,
  name text not null,
  goal integer not null,
  start date not null,
  "end" date not null,
  constraint challenges_goal_positive check (goal > 0),
  constraint challenges_end_after_start check ("end" >= start)
);

create table if not exists challenge_progress (
  user_id integer not null references users (id) on delete cascade,
  challenge_id integer not null references challenges (id) on delete cascade,
  progress integer not null,
  primary key (user_id, challenge_id),
  constraint challenge_progress_non_negative check (progress >= 0)
);
