-- User.friends: рефлексивний зв'язок 0..* — 0..*.
-- Обидва напрямки зберігаються окремими рядками.

create table if not exists friends (
  user_id integer not null references users (id) on delete cascade,
  friend_id integer not null references users (id) on delete cascade,
  primary key (user_id, friend_id),
  constraint friends_not_self check (user_id <> friend_id)
);
