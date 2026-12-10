import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate } from "../candidates/seed";
import { taxhoaLetters, taxhoaSettings } from "./schema";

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
    db.delete(taxhoaLetters).run();
    db.delete(taxhoaSettings).run();
  }

  const candidateId = options.candidateId ?? ensureDefaultCandidate(db).id;

  const [settings] = db
    .insert(taxhoaSettings)
    .values({
      candidateId,
      company: "TaxHoa (Amoeba Global FZ-LLC)",
      companyShort: "TaxHoa",
      founderName: "Sachin",
      founderTitle: "Founder & CEO",
      offerDate: "June 05, 2025",
      offerDeadline: "June 07, 2025",
      joiningDate: "June 09, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "September 30, 2026",
      brandTagline: "Tax Accounting, Simplified",
      orgAddress: "Ras Al Khaimah, 10055, AE",
      supportEmail: "support@taxhoa.com",
      workingHours: "Monday to Friday, 10:00 AM - 7:00 PM IST.",
      benefitsJson: JSON.stringify([
        "Health insurance coverage starting from your first month of employment.",
        "30 days of paid vacation per calendar year.",
        "Paid sick leave in accordance with company policy.",
        "Access to professional learning and development programs.",
      ]),
      employmentTerms:
        "This is an at-will employment relationship that may be terminated by either party with 30 days written notice. This offer is contingent upon your acceptance of the Employment Contract and company policies.",
      pdfAuthor: "TaxHoa",
      pdfCreator: "TaxHoa",
      pdfProducer: "Skia/PDF m151",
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
