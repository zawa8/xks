import { Pool } from "pg";

const g = globalThis as unknown as { __xksPool?: Pool };

function pool(): Pool {
  if (!g.__xksPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    g.__xksPool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  }
  return g.__xksPool;
}

// tagged template: query<Row>`select * from users where id = ${id}`  (values are always parameters)
export async function query<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
  const res = await pool().query(text, values as unknown[]);
  return res.rows as T[];
}

export const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "23505";
