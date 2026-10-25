import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Role } from "@ph/shared";
import config from "../config";
import { prisma } from "./prisma";
import { AppError } from "../utils/AppError";
import { signToken } from "./jwt";

export type TokenPair = { accessToken: string; refreshToken: string };

/** If a just-rotated token is replayed within this window it is a racing tab, not theft. */
const ROTATION_GRACE_MS = 10_000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

async function createRefreshToken(userId: string, family: string): Promise<string> {
  const token = randomBytes(48).toString("base64url");
  await prisma.refreshToken.create({
    data: {
      tokenHash: hash(token),
      family,
      userId,
      expiresAt: new Date(Date.now() + config.cookie.refreshMaxAgeMs),
    },
  });
  return token;
}

/** New session: fresh access JWT + a refresh token that starts a new family. */
export async function issueTokenPair(user: { id: string; role: Role }): Promise<TokenPair> {
  // Opportunistic cleanup keeps the table small without a cron job.
  await prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  return {
    accessToken: signToken({ sub: user.id, role: user.role }),
    refreshToken: await createRefreshToken(user.id, randomUUID()),
  };
}

/**
 * Rotation: a refresh token is single-use. Exchanging it revokes it and issues
 * a new one in the same family. The role is re-read from the database here, so
 * a demoted/deleted user loses access within one access-token window (10 min).
 */
export async function rotateRefreshToken(token: string): Promise<TokenPair> {
  const invalid = () => new AppError(401, "Session expired. Please log in again.");

  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: { select: { id: true, role: true } } },
  });
  if (!record || record.expiresAt <= new Date()) throw invalid();

  if (record.revokedAt) {
    // Reuse of an already-rotated token. Beyond the grace window assume it was
    // stolen and kill the whole family, forcing a fresh login everywhere.
    if (Date.now() - record.revokedAt.getTime() > ROTATION_GRACE_MS) {
      await prisma.refreshToken.updateMany({
        where: { family: record.family, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    throw invalid();
  }

  // Atomic claim: only one concurrent request can flip revokedAt from null.
  const claimed = await prisma.refreshToken.updateMany({
    where: { id: record.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (claimed.count === 0) throw invalid();

  return {
    accessToken: signToken({ sub: record.user.id, role: record.user.role }),
    refreshToken: await createRefreshToken(record.user.id, record.family),
  };
}

/** Logout: revoke the whole family so a copied refresh token is useless too. */
export async function revokeRefreshToken(token: string | undefined): Promise<void> {
  if (!token) return;
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hash(token) },
    select: { family: true },
  });
  if (!record) return;
  await prisma.refreshToken.updateMany({
    where: { family: record.family, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
