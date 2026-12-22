import { describe, expect, it } from "vitest";
import { createStudioDatabase } from "@/db";
import { getAttentiveData } from "@/db/attentive/queries";
import { seedStudioDatabase } from "@/db/seed";
import { buildAttentivePdf } from "@/lib/pdf/attentive";
import { loadNodeAssets } from "@/lib/pdf/node-assets";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

describe("Attentive Offer Letter PDF builder", () => {
  it("generates a 2-page compressed PDF with working-hours CreationDate", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);
    await seedStudioDatabase(db, { fetchFx: false });

    const data = getAttentiveData(db);
    const assets = loadNodeAssets(["/attentive/logo.png", "/attentive/signplusseal.jpg"]);
    const doc = buildAttentivePdf({
      data,
      assets,
      rng: (() => {
        const vals = [0.25, 0.5, 0.75];
        let idx = 0;
        return () => vals[idx++] ?? 0;
      })(),
    });
    const bytes = Buffer.from(doc.output("arraybuffer"));
    const text = bytes.toString("latin1");
    expect(doc.getNumberOfPages()).toBe(2);
    expect(bytes.byteLength).toBeLessThan(350_000);
    expect(text).toContain("/CreationDate (D:20231215123045");

    sqlite.close();
  });
});
