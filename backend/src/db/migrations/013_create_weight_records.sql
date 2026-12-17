-- WeightRecord: date і weight. Склад Profile, один запис на календарний день.
-- Повторне тренування того самого дня замінює вагу.

create table if not exists weight_records (
  user_id integer not null references users (id) on delete cascade,
  date date not null,
  weight double precision not null,
  primary key (user_id, date),
  constraint weight_records_positive check (weight > 0)
);
