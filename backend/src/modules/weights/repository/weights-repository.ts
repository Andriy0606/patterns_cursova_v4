import { getPool } from "../../../db/connection.js";

export type WeightPoint = {
  date: string;
  weight: number;
};

export type CompletedCount = {
  date: string;
  count: number;
};

export type CalorieTotal = {
  date: string;
  calories: number;
};

/** Один запис на день. Profile.weight стає цією вагою. */
export async function saveBodyWeight(userId: number, date: string, weight: number): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query(
      `insert into weight_records (user_id, date, weight)
       values ($1, $2, $3)
       on conflict (user_id, date)
       do update set weight = excluded.weight`,
      [userId, date, weight],
    );
    await client.query(
      `update profiles
       set weight = $2
       where user_id = $1`,
      [userId, weight],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function findBodyWeight(userId: number, date: string): Promise<number | null> {
  const result = await getPool().query<{ weight: number }>(
    `select weight
     from weight_records
     where user_id = $1
       and date = $2`,
    [userId, date],
  );
  return result.rows[0]?.weight ?? null;
}

export async function listBodyWeights(userId: number): Promise<WeightPoint[]> {
  const result = await getPool().query<WeightPoint>(
    `select to_char(date, 'YYYY-MM-DD') as date, weight
     from weight_records
     where user_id = $1
     order by date`,
    [userId],
  );
  return result.rows;
}

export async function listBodyWeightsBetween(
  userId: number,
  from: string,
  to: string,
): Promise<WeightPoint[]> {
  const result = await getPool().query<WeightPoint>(
    `select to_char(date, 'YYYY-MM-DD') as date, weight
     from weight_records
     where user_id = $1
       and date between $2 and $3
     order by date`,
    [userId, from, to],
  );
  return result.rows;
}

export async function listCompletedCounts(
  userId: number,
  from: string,
  to: string,
): Promise<CompletedCount[]> {
  const result = await getPool().query<CompletedCount>(
    `select to_char(date, 'YYYY-MM-DD') as date, count(*)::int as count
     from training_sessions
     where user_id = $1
       and calories is not null
       and date between $2 and $3
     group by date
     order by date`,
    [userId, from, to],
  );
  return result.rows;
}

export async function listBurnedCalories(
  userId: number,
  from: string,
  to: string,
): Promise<CalorieTotal[]> {
  const result = await getPool().query<CalorieTotal>(
    `select to_char(date, 'YYYY-MM-DD') as date, coalesce(sum(calories), 0)::int as calories
     from training_sessions
     where user_id = $1
       and calories is not null
       and date between $2 and $3
     group by date
     order by date`,
    [userId, from, to],
  );
  return result.rows;
}
