import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiHandler, readJson } from "@/lib/api";
import { createGeneratedPaper } from "@/lib/generated-server";
import { serializeGeneratedPaperListItem } from "@/lib/serializers";
import { generatedPaperInputSchema } from "@/lib/validations";

export const GET = apiHandler(async (_req, _ctx, user) => {
  const papers = await prisma.generatedPaper.findMany({
    where: user.role === "ADMIN" ? undefined : { createdBy: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      subject: { select: { id: true, nameEn: true, nameTa: true, code: true } },
      creator: { select: { id: true, name: true, email: true } },
      _count: { select: { questions: true, sections: true } },
    },
  });
  return NextResponse.json(papers.map(serializeGeneratedPaperListItem));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  const input = generatedPaperInputSchema.parse(await readJson(req));
  const paper = await createGeneratedPaper(input, user);
  return NextResponse.json(paper, { status: 201 });
});
