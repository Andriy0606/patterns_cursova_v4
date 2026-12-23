# TrainYourself

Вебзастосунок для планування тренувань. Клієнт: React. Сервер: Node.js, Fastify. База: PostgreSQL.

Потрібно: Node.js 20+, PostgreSQL 14+.

## Запуск

```powershell
git clone https://github.com/Andriy0606/patterns_cursova_v4.git
cd patterns_cursova_v4
```

Створіть базу `fitness`:

```powershell
psql -U postgres -c "CREATE DATABASE fitness;"
```

Сервер:

```powershell
cd backend
npm install
copy .env.example .env
```

У `.env` замініть користувача і пароль у `DATABASE_URL`, якщо вони інші.

```powershell
npm run migrate
npm run seed
npm run dev
```

Клієнт, друге вікно з кореня проєкту:

```powershell
cd frontend
npm install
npm run dev
```

Відкрийте http://localhost:5173 і зареєструйтеся. Реєстрація створює клієнта.

Адміністратор:

```sql
update users set role = 'admin' where email = 'ваша@пошта';
```

Після цього увійдіть знову.

## Щодня

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npm run dev
```

## Якщо не запускається

- Немає `backend/.env` — скопіюйте `.env.example`.
- `database: "down"` на http://127.0.0.1:3001/api/health — PostgreSQL вимкнений або невірний `DATABASE_URL`.
- Клієнт відкривається, запити падають — не запущений `backend`.
