import { getPool, ensureSchema } from "../_lib/db";
import { getBody, requireUser } from "../_lib/auth";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ errorCode: "METHOD_NOT_ALLOWED" });
    return;
  }

  const session = await requireUser(req, res);
  if (!session) return;

  const body = getBody(req);
  const state = body?.state;

  if (!state || typeof state !== "object") {
    res.status(400).json({ errorCode: "INVALID_STATE" });
    return;
  }

  try {
    await ensureSchema();

    const xp = Number(state?.bumpkin?.experience ?? 0);
    // total_xp is an INT column: a fractional or out-of-range value would be
    // rejected by Postgres and fail the whole autosave.
    const totalXp = Number.isFinite(xp)
      ? Math.min(2_147_483_647, Math.max(0, Math.trunc(xp)))
      : 0;

    const result = await getPool().query(
      `UPDATE farms
       SET game_state = $2::jsonb,
           total_xp = $3,
           last_synced_at = now()
       WHERE user_id = $1
       RETURNING id, last_synced_at`,
      [session.userId, JSON.stringify(state), totalXp],
    );

    if (!result.rowCount) {
      res.status(404).json({ errorCode: "NO_FARM" });
      return;
    }

    res.status(200).json({
      ok: true,
      farmId: Number(result.rows[0].id),
      lastSyncedAt: result.rows[0].last_synced_at,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("save farm failed", error);
    res.status(500).json({ errorCode: "AUTOSAVE_SERVER_ERROR" });
  }
}
