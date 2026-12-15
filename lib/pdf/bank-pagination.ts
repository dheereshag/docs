import type { BankLedgerSummary } from "@/lib/types/bank";

export function paginateBankTransactions(params: {
  rows: BankLedgerSummary["transactions"];
  page1Count: number;
  page1StartY: number;
  contStartY: number;
  page1BottomLimit: number;
  contBottomLimit: number;
  measureRowHeight: (details: string) => number;
  forceTrailingPageIfTight?: number;
}): {
  page1Rows: BankLedgerSummary["transactions"];
  extraPages: Array<BankLedgerSummary["transactions"]>;
} {
  const {
    rows,
    page1Count,
    page1StartY,
    contStartY,
    page1BottomLimit,
    contBottomLimit,
    measureRowHeight,
    forceTrailingPageIfTight,
  } = params;

  const page1Rows: BankLedgerSummary["transactions"] = [];
  const remainingRows: BankLedgerSummary["transactions"] = [];
  let page1CursorY = page1StartY;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const rh = measureRowHeight(row.details);
    if (i < page1Count && page1CursorY + rh <= page1BottomLimit) {
      page1Rows.push(row);
      page1CursorY += rh;
    } else {
      remainingRows.push(...rows.slice(i));
      break;
    }
  }

  const extraPages: Array<BankLedgerSummary["transactions"]> = [];
  if (remainingRows.length > 0) {
    let chunk: BankLedgerSummary["transactions"] = [];
    let cy = contStartY;
    for (const row of remainingRows) {
      const rh = measureRowHeight(row.details);
      if (cy + rh > contBottomLimit && chunk.length > 0) {
        extraPages.push(chunk);
        chunk = [row];
        cy = contStartY + rh;
      } else {
        chunk.push(row);
        cy += rh;
      }
    }
    if (chunk.length > 0) extraPages.push(chunk);
  } else if (
    forceTrailingPageIfTight !== undefined &&
    page1CursorY + forceTrailingPageIfTight > page1BottomLimit
  ) {
    extraPages.push([]);
  }

  return { page1Rows, extraPages };
}
