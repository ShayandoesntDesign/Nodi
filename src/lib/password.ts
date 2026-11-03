import crypto from "node:crypto";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(password, salt, 100_000, 64, "sha256")
    .toString("hex");

  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) {
    return false;
  }

  const separatorIndex = storedHash.indexOf(":");
  if (separatorIndex === -1) {
    return false;
  }

  const salt = storedHash.slice(0, separatorIndex);
  const expectedHash = storedHash.slice(separatorIndex + 1);
  const candidateHash = crypto
    .pbkdf2Sync(password, salt, 100_000, 64, "sha256")
    .toString("hex");

  return candidateHash === expectedHash;
}
