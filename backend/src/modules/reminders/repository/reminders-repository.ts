import { getPool } from "../../../db/connection.js";

/** Reminder.time цього заняття. Рядок з'являється лише після finish(). */
export async function saveReminder(sessionId: number, time: Date): Promise<void> {
  await getPool().query(
    `insert into reminders (session_id, time)
     values ($1, $2)
     on conflict (session_id) do nothing`,
    [sessionId, time],
  );
}
