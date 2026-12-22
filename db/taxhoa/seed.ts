import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate } from "../candidates/seed";
import { taxhoaHikes, taxhoaLetters, taxhoaSettings } from "./schema";

export function seedTaxhoaDatabase(
  db: StudioDbOrTx = getStudioDb(),
  options: { reset?: boolean; candidateId?: number } = {},
): { seeded: boolean } {
  const { reset = false } = options;

  const existing = db.select().from(taxhoaSettings).limit(1).all();
  if (existing.length > 0 && !reset) {
    return { seeded: false };
  }

  if (reset) {
    db.delete(taxhoaHikes).run();
    db.delete(taxhoaLetters).run();
    db.delete(taxhoaSettings).run();
  }

  const candidateId = options.candidateId ?? ensureDefaultCandidate(db).id;

  const [settings] = db
    .insert(taxhoaSettings)
    .values({
      candidateId,
      offerReleaseDate: "June 05, 2025",
      offerCompensationInr: 92000,
      isUnpaidIntern: false,
      joiningDate: "June 09, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "October 05, 2026",
    })
    .returning()
    .all();

  db.insert(taxhoaLetters)
    .values([
      {
        settingsId: settings.id,
        slug: "relieving",
        pdfFilePrefix: "Relieving_Letter_",
        titlePrefix: "Relieving Letter - ",
        subject: "Relieving Letter",
        metadataDateIso: new Date(2026, 8, 30, 11, 0, 0).toISOString(),
      },
      {
        settingsId: settings.id,
        slug: "experience",
        pdfFilePrefix: "Experience_Letter_",
        titlePrefix: "Experience Letter - ",
        subject: "Experience Letter",
        metadataDateIso: new Date(2026, 8, 30, 11, 30, 0).toISOString(),
      },
      {
        settingsId: settings.id,
        slug: "offer",
        pdfFilePrefix: "Offer_Letter_",
        titlePrefix: "Offer Letter - ",
        subject: "Offer Letter",
        metadataDateIso: new Date(2025, 5, 5, 14, 30, 0).toISOString(),
      },
    ])
    .run();

  return { seeded: true };
}
