import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiHandler } from "@/lib/api";
import { getRequestOrigin } from "@/lib/asset-url";
import { buildExportModel, type ExportKind } from "@/lib/export-model";
import { assertCanAccessPaper, getGeneratedPaperRow } from "@/lib/generated-server";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildPdfHtml } from "@/lib/pdf/template";
import { serializeGeneratedPaper } from "@/lib/serializers";
import { LANGUAGE_LABELS } from "@/lib/question-utils";
import { generatedPaperInputSchema, LANGUAGES, NUMBERING_MODES } from "@/lib/validations";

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
  const kind: ExportKind = params.get("type") === "answers" ? "answers" : "paper";
  const language = (LANGUAGES as readonly string[]).includes(params.get("language") ?? "")
    ? (params.get("language") as (typeof LANGUAGES)[number])
    : (paper.language as (typeof LANGUAGES)[number]) || "both";
  const numbering = (NUMBERING_MODES as readonly string[]).includes(params.get("numbering") ?? "")
    ? (params.get("numbering") as (typeof NUMBERING_MODES)[number])
    : (paper.numberingMode as (typeof NUMBERING_MODES)[number]) || "auto";

  const model = buildExportModel(paper, kind, language, numbering);
  const origin = getRequestOrigin(req);
  const html = buildPdfHtml(model, origin);
  let pdf: Buffer;
  try {
    pdf = await renderHtmlToPdf(html);
  } catch (error) {
    console.error("[pdf-export] Rendering failed:", error);
    throw new ApiError(
      500,
      "PDF rendering failed. The server needs Chrome/Edge (or Chromium on Vercel) to generate PDFs."
    );
  }

  const filename = `${safeFilename(paper.title)}-${kind === "answers" ? "answer-key" : "question-paper"}-${language}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(pdf.length),
      "Cache-Control": "no-store",
    },
  });
});
