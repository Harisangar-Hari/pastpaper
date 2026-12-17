import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiHandler } from "@/lib/api";
import { getRequestOrigin } from "@/lib/asset-url";
import { buildDocx } from "@/lib/docx/build";
import { buildExportModel, type ExportKind } from "@/lib/export-model";
import { assertCanAccessPaper, getGeneratedPaperRow } from "@/lib/generated-server";
import { serializeGeneratedPaper } from "@/lib/serializers";
import { LANGUAGES, NUMBERING_MODES } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Params = { id: string };

function safeFilename(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80) || "paper";
}

export const GET = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  const { id } = await ctx.params;
  const row = await getGeneratedPaperRow(id);
  if (!row) throw new ApiError(404, "Generated paper not found");
  assertCanAccessPaper(row, user);
  const paper = serializeGeneratedPaper(row);

  const params = req.nextUrl.searchParams;
  const type = params.get("type") === "answers" ? "answers" : params.get("type") === "both" ? "both" : "paper";
  const language = (LANGUAGES as readonly string[]).includes(params.get("language") ?? "")
    ? (params.get("language") as (typeof LANGUAGES)[number])
    : (paper.language as (typeof LANGUAGES)[number]) || "both";
  const numbering = (NUMBERING_MODES as readonly string[]).includes(params.get("numbering") ?? "")
    ? (params.get("numbering") as (typeof NUMBERING_MODES)[number])
    : (paper.numberingMode as (typeof NUMBERING_MODES)[number]) || "auto";

  const kinds: ExportKind[] = type === "both" ? ["paper", "answers"] : [type];
  const models = kinds.map((kind) => buildExportModel(paper, kind, language, numbering));
  const origin = getRequestOrigin(req);

  let docx: Buffer;
  try {
    docx = await buildDocx(models, origin);
  } catch (error) {
    console.error("[docx-export] Rendering failed:", error);
    throw new ApiError(500, "Word document generation failed. Please try again.");
  }

  const suffix = type === "both" ? "question-paper-and-answer-key" : type === "answers" ? "answer-key" : "question-paper";
  const filename = `${safeFilename(paper.title)}-${suffix}-${language}.docx`;
  return new NextResponse(new Uint8Array(docx), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(docx.length),
      "Cache-Control": "no-store",
    },
  });
});
