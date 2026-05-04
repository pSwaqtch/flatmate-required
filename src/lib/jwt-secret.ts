function requireJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is required in production");
  }

  return "fallback_super_secret_jwt_key_for_development_only";
}

export function getJwtSecretBytes() {
  return new TextEncoder().encode(requireJwtSecret());
}
