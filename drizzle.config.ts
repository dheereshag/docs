import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle/studio",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.STUDIO_DATABASE_URL ?? process.env.DATABASE_URL ?? "file:./data/studio.db",
  },
});
