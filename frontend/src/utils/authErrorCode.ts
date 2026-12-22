/** Firebase errors carry a string `code` such as "auth/weak-password". */
export function authErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "";
}
