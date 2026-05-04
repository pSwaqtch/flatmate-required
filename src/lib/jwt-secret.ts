function requireJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  throw new Error("JWT_SECRET environment variable is not set");
}

export function getJwtSecretBytes() {
  return new TextEncoder().encode(requireJwtSecret());
}
