import { getPool, ensureSchema } from "../_lib/db";
import { requireUser } from "../_lib/auth";
import initialFarm from "../_lib/initialFarm.json";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    res.status(405).json({ errorCode: "METHOD_NOT_ALLOWED" });
    return;
  }

  const session = await requireUser(req, res);
  if (!session) return;

  try {
    await ensureSchema();
    const pool = getPool();

    const selectFarm = `SELECT id, game_state, total_xp, afk_routine, last_synced_at
       FROM farms WHERE user_id = $1
       ORDER BY id LIMIT 1`;

    const result = await pool.query(selectFarm, [session.userId]);

    let row = result.rows[0];

    // Accounts created before farms existed (or by the previous project) get
    // a fresh farm on first load instead of a dead end. `farms.user_id` is
    // unique, so two loads racing on a fresh account (a refresh while the
    // session is reconnecting) must not both insert: the loser keeps the
    // winner's farm instead of the request failing with a 500.
    if (!row) {
      const created = await pool.query(
        `INSERT INTO farms (user_id, game_state, total_xp)
         VALUES ($1, $2::jsonb, 0)
         ON CONFLICT (user_id) DO NOTHING
         RETURNING id`,
        [session.userId, JSON.stringify(initialFarm)],
      );

      const insertedId = created.rows[0]?.id;

      if (insertedId === undefined) {
        const retry = await pool.query(selectFarm, [session.userId]);
        row = retry.rows[0];

        if (!row) throw new Error("farm missing after a concurrent create");
      } else {
        const farmId = Number(insertedId);
        const saved = await pool.query(
          `UPDATE farms SET game_state = jsonb_set(game_state, '{id}', to_jsonb($2::int))
           WHERE id = $1
           RETURNING id, game_state, total_xp, afk_routine, last_synced_at`,
          [farmId, farmId],
        );

        row = saved.rows[0];
      }
    }

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      farmId: Number(row.id),
      farm: row.game_state,
      totalXp: Number(row.total_xp ?? 0),
      afkRoutine: row.afk_routine ?? null,
      lastSyncedAt: row.last_synced_at,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("load farm failed", error);
    res.status(500).json({ errorCode: "LOAD_SERVER_ERROR" });
  }
}
