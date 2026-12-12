-- weighted: Boolean на Exercise.
-- true, якщо вправу виконують зі снарядом, вагу якого відстежують.
-- Турнік, бруси і сама лавка снарядом не є.

alter table exercises
  add column weighted boolean;

update exercises
set weighted = equipment && array[
  'штанга',
  'гантелі',
  'гантель',
  'тренажер',
  'тренажер Сміта',
  'блоки',
  'блок'
]::text[];

alter table exercises
  alter column weighted set not null;
