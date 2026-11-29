-- TrainingProgram.group: String. Одна полиця бібліотеки на програму.

alter table training_programs
  add column if not exists "group" text;

update training_programs
set name = 'Фул баді для початківців'
where name = 'Фул баді: день 1'
  and individual = false;

update training_programs
set name = 'Фул баді на силу'
where name = 'Фул баді: день 2'
  and individual = false;

update training_programs
set name = 'Фул баді на масу'
where name = 'Фул баді: день 3'
  and individual = false;

update training_programs
set "group" = 'Груди'
where name in (
  'Груди для початківців',
  'Груди в залі',
  'Сильні груди',
  'Груди з усіх кутів',
  'Похилі груди',
  'Внутрішні груди',
  'Сила грудей',
  'Жим і розведення',
  'Верх грудей'
);

update training_programs
set "group" = 'Руки'
where name in (
  'Трицепс для початківців',
  'Руки за 8 тижнів',
  'Біцепс для початківців',
  'Об''єм рук'
);

update training_programs
set "group" = 'Ноги'
where name in (
  'Ноги для початківців',
  'Сильні ноги',
  'Ноги на масу',
  'Сила ніг'
);

update training_programs
set "group" = 'Прес'
where name in (
  'Прес вдома',
  'Прес у залі',
  'Міцний прес'
);

update training_programs
set "group" = 'Спина'
where name in (
  'Спина для початківців',
  'Сильна спина',
  'Спина на масу',
  'Широка спина'
);

update training_programs
set "group" = 'Фул баді'
where name in (
  'Фул баді для початківців',
  'Фул баді на силу',
  'Фул баді на масу',
  'Повне тіло'
);

alter table training_programs
  alter column "group" set not null;
