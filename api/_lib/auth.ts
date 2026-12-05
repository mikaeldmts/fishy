import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

export type SessionPayload = {
  userId: number;
  username: string;
  farmId?: number;
};

/**
 * The signing secret. `AUTH_SECRET` is required wherever the app is deployed:
 * a fallback baked into the source is public, so anyone could sign their own
 * session for any farm. The fallback only exists for local development.
 */
const secret = (() => {
  const value = process.env.AUTH_SECRET;
  if (value) return new TextEncoder().encode(value);

  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error(
      "AUTH_SECRET is not configured: refusing to sign sessions with the public development secret",
    );
  }

  return new TextEncoder().encode("sunflower-land-web2-dev-secret");
})();

export const hashPassword = (password: string) => bcrypt.hash(password, 10);

export const verifyPassword = (password: string, hash: string) =>
  bcrypt.compare(password, hash);

export async function signToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    sub: String(payload.userId),
    username: payload.username,
    farmId: payload.farmId,
    // Kept for the client session checks that look for this claim.
    userAccess: {
      withdraw: false,
      createFarm: false,
      sync: false,
      mintCollectible: false,
    },
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

export async function readToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      userId: Number(payload.sub),
      username: String(payload.username ?? ""),
      farmId: payload.farmId ? Number(payload.farmId) : undefined,
    };
  } catch {
    return null;
  }
}

export function getBearerToken(req: any): string | undefined {
  const header = req.headers?.authorization ?? req.headers?.Authorization;
  if (typeof header !== "string") return undefined;
  const [scheme, value] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !value) return undefined;
  return value;
}

export async function requireUser(req: any, res: any) {
  const token = getBearerToken(req);
  const session = token ? await readToken(token) : null;

  if (!session) {
    res.status(401).json({ errorCode: "SESSION_EXPIRED" });
    return null;
  }

  return session;
}

export function getBody(req: any): any {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}
