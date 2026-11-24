create table if not exists users (
  id integer generated always as identity primary key,
  name text not null,
  email text not null unique,
  password text not null,
  role text not null default 'client'
);

create table if not exists profiles (
  user_id integer primary key references users (id) on delete cascade,
  gender text not null,
  age integer not null,
  height double precision not null,
  weight double precision not null
);
