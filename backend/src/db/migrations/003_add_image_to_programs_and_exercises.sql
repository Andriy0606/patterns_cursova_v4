-- image: String[0..1] на TrainingProgram і Exercise.
-- Шлях або адреса фото. null, доки його не задали.

alter table training_programs
  add column if not exists image text;

alter table exercises
  add column if not exists image text;
