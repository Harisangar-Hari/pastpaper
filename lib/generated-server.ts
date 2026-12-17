import { prisma } from "@/lib/prisma";
import { ApiError, type SessionUser } from "@/lib/api";
import { getQuestionsForSnapshot } from "@/lib/questions-server";
import { buildQuestionSnapshot } from "@/lib/snapshot";
import {
  generatedPaperInclude,
  serializeGeneratedPaper,
  type GeneratedPaperRow,
} from "@/lib/serializers";
import type { GeneratedPaperInput } from "@/lib/validations";
import type { GeneratedPaperDTO } from "@/lib/types";

export async function getGeneratedPaperRow(id: string): Promise<GeneratedPaperRow | null> {
  return prisma.generatedPaper.findUnique({ where: { id }, include: generatedPaperInclude });
}

export function assertCanAccessPaper(paper: { createdBy: string }, user: SessionUser) {
  if (user.role !== "ADMIN" && paper.createdBy !== user.id) {
    throw new ApiError(403, "You can only open generated papers that you created");
  }
}

/**
 * Creates a generated paper and freezes every selected question into snapshotJson.
 * All validation, snapshot creation and inserts happen inside one transaction.
 */
export async function createGeneratedPaper(
  input: GeneratedPaperInput,
  user: SessionUser
): Promise<GeneratedPaperDTO> {
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { id: true } });
  if (!subject) throw new ApiError(422, "The selected subject does not exist");

  const allIds = [...new Set(input.sections.flatMap((s) => s.questions.map((q) => q.questionId)))];
  if (allIds.length === 0) throw new ApiError(422, "Select at least one question");

  const rows = await getQuestionsForSnapshot(allIds);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = allIds.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new ApiError(409, "Some selected questions are no longer available. Remove them from the cart and try again.");
  }
  for (const row of rows) {
    if (row.paper.subjectId !== input.subjectId) {
      throw new ApiError(422, `Question "${row.questionNo}" belongs to a different subject than the generated paper`);
    }
  }

  // Sequential numbering across sections, in the order the teacher arranged them.
  type PreparedQuestion = {
    questionId: string;
    marksOverride: number | null;
    snapshot: ReturnType<typeof buildQuestionSnapshot>;
    orderNo: number;
  };
  let orderNo = 0;
  const preparedSections: { title: string; order: number; questions: PreparedQuestion[] }[] = input.sections.map(
    (section, sIdx) => ({
      title: section.title,
      order: sIdx + 1,
      questions: section.questions.map((item) => {
        const row = byId.get(item.questionId)!;
        orderNo += 1;
        return {
          questionId: row.id,
          marksOverride: item.marksOverride ?? null,
          snapshot: buildQuestionSnapshot(row),
          orderNo,
        };
      }),
    })
  );

  const totalMarks = preparedSections.reduce(
    (sum, section) =>
      sum +
      section.questions.reduce(
        (sectionSum, q) => sectionSum + (q.marksOverride ?? q.snapshot.marks),
        0
      ),
    0
  );

  const created = await prisma.$transaction(async (tx) => {
    const paper = await tx.generatedPaper.create({
      data: {
        title: input.title,
        subjectId: input.subjectId,
        createdBy: user.id,
        totalMarks,
        durationMinutes: input.durationMinutes ?? null,
        instructionsEn: input.instructionsEn?.trim() || null,
        instructionsTa: input.instructionsTa?.trim() || null,
        language: input.language,
        numberingMode: input.numberingMode,
        sections: {
          create: preparedSections.map((section) => ({ title: section.title, order: section.order })),
        },
      },
      include: { sections: true },
    });

    const sectionIdByOrder = new Map(paper.sections.map((s) => [s.order, s.id]));
    const questionRows = preparedSections.flatMap((section) =>
      section.questions.map((q) => ({
        generatedPaperId: paper.id,
        sectionId: sectionIdByOrder.get(section.order)!,
        questionId: q.questionId,
        orderNo: q.orderNo,
        marksOverride: q.marksOverride,
        snapshotJson: q.snapshot as unknown as PrismaJson,
      }))
    );
    await tx.generatedPaperQuestion.createMany({ data: questionRows });
    return paper;
  });

  const full = await getGeneratedPaperRow(created.id);
  return serializeGeneratedPaper(full);
}

type PrismaJson = Parameters<typeof prisma.generatedPaperQuestion.create>[0]["data"]["snapshotJson"];
