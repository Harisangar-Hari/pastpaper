import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiHandler } from "@/lib/api";
import { saveImage } from "@/lib/storage";

export const runtime = "nodejs";

export const POST = apiHandler(async (req: NextRequest) => {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Upload must be multipart form data");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(422, "Choose an image file to upload");
  const url = await saveImage(file);
  return NextResponse.json({ url }, { status: 201 });
});
