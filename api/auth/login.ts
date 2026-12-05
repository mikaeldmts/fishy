import { getPool, ensureSchema } from "../_lib/db";
import { getBody, signToken, verifyPassword } from "../_lib/auth";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ errorCode: "METHOD_NOT_ALLOWED" });
    return;
  }

  const { username, password } = getBody(req);

  const name = typeof username === "string" ? username.trim() : "";
  const pass = typeof password === "string" ? password : "";

  if (!name || !pass) {
    res.status(400).json({ errorCode: "INVALID_CREDENTIALS" });
    return;
  }

  try {
    await ensureSchema();
    const pool = getPool();

    // Matched on the indexed username_lower column; `lower(username)` can't use
    // the index and scans every user on each attempt.
    const result = await pool.query(
      `SELECT u.id, u.username, u.password_hash, f.id AS farm_id
       FROM users u
       LEFT JOIN farms f ON f.user_id = u.id
       WHERE u.username_lower = lower($1)
       LIMIT 1`,
      [name],
    );

    const row = result.rows[0];
    if (!row) {
      res.status(401).json({ errorCode: "INVALID_CREDENTIALS" });
      return;
    }

    const valid = await verifyPassword(pass, row.password_hash);
    if (!valid) {
      res.status(401).json({ errorCode: "INVALID_CREDENTIALS" });
      return;
    }

    const token = await signToken({
      userId: Number(row.id),
      username: row.username,
      farmId: row.farm_id ? Number(row.farm_id) : undefined,
    });

    res.status(200).json({ token });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("login failed", error);
    res.status(500).json({ errorCode: "LOGIN_SERVER_ERROR" });
  }
}
