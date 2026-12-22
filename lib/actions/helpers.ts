import { revalidatePath } from "next/cache";
import type * as z from "zod";

export function parseSchemaInput<T>(
  schema: z.ZodType<T>,
  input: unknown,
  fallbackMessage: string,
): { ok: true; data: T } | { ok: false; error: string } {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? fallbackMessage,
    };
  }
  return { ok: true, data: parsed.data };
}

export function extractSqliteErrorInfo(err: unknown): {
  code: string;
  message: string;
} {
  const cause = err instanceof Error && "cause" in err ? err.cause : undefined;
  const causeMessage = cause instanceof Error ? cause.message : "";
  const causeCode = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
  const topMessage = err instanceof Error ? err.message : "";
  return {
    code: causeCode,
    message: causeMessage || topMessage,
  };
}

export function isSqliteUniqueError(err: unknown): boolean {
  const { code, message } = extractSqliteErrorInfo(err);
  return code === "SQLITE_CONSTRAINT_UNIQUE" || message.includes("UNIQUE constraint failed");
}

export function isSqliteForeignKeyError(err: unknown): boolean {
  const { code, message } = extractSqliteErrorInfo(err);
  return (
    code === "SQLITE_CONSTRAINT_FOREIGNKEY" || message.includes("FOREIGN KEY constraint failed")
  );
}

export function revalidateAllModules(): void {
  revalidatePath("/");
  revalidatePath("/taxhoa");
  revalidatePath("/attentive");
  revalidatePath("/attentive/preview");
  revalidatePath("/invoices");
  revalidatePath("/banks");
}
