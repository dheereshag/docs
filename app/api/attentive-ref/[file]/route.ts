import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const ALLOWED_FILES = new Set(["page1.jpg", "page2.jpg"]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ file: string }> },
): Promise<NextResponse> {
  const { file } = await context.params;
  if (!ALLOWED_FILES.has(file)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const fullPath = path.join(/*turbopackIgnore: true*/ process.cwd(), "app", "attentive", file);
  if (!fs.existsSync(fullPath)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const bytes = fs.readFileSync(/*turbopackIgnore: true*/ fullPath);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "no-store",
    },
  });
}
