import { SignJWT, jwtVerify } from "jose";
import { getJwtSecretBytes } from "@/lib/jwt-secret";

const CONTACT_REVEAL_COOKIE = "contact_reveal";

type ContactKind = "listing" | "flatmate";

type ContactRevealClaims = {
  kind: ContactKind;
  itemId: string;
  userId: string;
};

export async function issueContactRevealToken(claims: ContactRevealClaims) {
  return new SignJWT({ kind: claims.kind, itemId: claims.itemId, userId: claims.userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(getJwtSecretBytes());
}

export async function verifyContactRevealToken(token: string | undefined | null, expected: ContactRevealClaims) {
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    return (
      payload.kind === expected.kind &&
      payload.itemId === expected.itemId &&
      payload.userId === expected.userId
    );
  } catch {
    return false;
  }
}

export function getContactRevealCookieName() {
  return CONTACT_REVEAL_COOKIE;
}
