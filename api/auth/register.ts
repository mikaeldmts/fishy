import { getPool, ensureSchema } from "../_lib/db";
import { getBody, hashPassword, signToken } from "../_lib/auth";
import initialFarm from "../_lib/initialFarm.json";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ errorCode: "METHOD_NOT_ALLOWED" });
    return;
  }

  const { username, password } = getBody(req);

  const name = typeof username === "string" ? username.trim() : "";
  const pass = typeof password === "string" ? password : "";

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) {
    res.status(400).json({ errorCode: "INVALID_USERNAME" });
    return;
  }

  if (pass.length < 6 || pass.length > 72) {
    res.status(400).json({ errorCode: "INVALID_PASSWORD" });
    return;
  }

  try {
    await ensureSchema();
    const pool = getPool();

    // Matched on the indexed username_lower column, not lower(username).
    const existing = await pool.query(
      "SELECT 1 FROM users WHERE username_lower = lower($1)",
      [name],
    );
    if (existing.rowCount) {
      res.status(409).json({ errorCode: "USERNAME_TAKEN" });
      return;
    }

    const hash = await hashPassword(pass);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const userResult = await client.query(
        `INSERT INTO users (username, username_lower, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [name, name.toLowerCase(), hash],
      );
      const userId = Number(userResult.rows[0].id);

      const farmResult = await client.query(
        `INSERT INTO farms (user_id, game_state, total_xp, afk_routine)
         VALUES ($1, $2::jsonb, $3, NULL)
         RETURNING id`,
        [userId, JSON.stringify(initialFarm), 0],
      );
      const farmId = Number(farmResult.rows[0].id);

      await client.query(
        "UPDATE farms SET game_state = jsonb_set(game_state, '{id}', to_jsonb($2::int)) WHERE id = $1",
        [farmId, farmId],
      );

      await client.query("COMMIT");

      const token = await signToken({ userId, username: name, farmId });
      res.status(200).json({ token });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    // Two signups racing for the same name both pass the check above; the
    // unique index on username_lower rejects the loser, which is a taken
    // name rather than a server error.
    if ((error as { code?: string })?.code === "23505") {
      res.status(409).json({ errorCode: "USERNAME_TAKEN" });
      return;
    }

    // eslint-disable-next-line no-console
    console.error("register failed", error);
    res.status(500).json({ errorCode: "REGISTER_SERVER_ERROR" });
  }
}
