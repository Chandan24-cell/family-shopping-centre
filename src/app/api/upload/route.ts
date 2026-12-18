import { getAdminContext } from "@/lib/supabase/admin-auth";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  // Verify the authenticated administrator.
  const admin = await getAdminContext();

  if (!admin) {
    return Response.json(
      { error: "Administrator authentication required." },
      { status: 401 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return Response.json(
      { error: "Select an image file." },
      { status: 400 }
    );
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return Response.json(
      { error: "Only JPEG, PNG and WebP files are accepted." },
      { status: 415 }
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
    return Response.json(
      { error: "Image must be between 1 byte and 5 MB." },
      { status: 413 }
    );
  }

  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[file.type];

  const objectPath = `products/${crypto.randomUUID()}.${extension}`;

  const { data, error } = await admin.supabase.storage
    .from("product-images")
    .upload(objectPath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    console.error("Product image upload failed:", {
      code: error.name,
      message: error.message,
    });

    return Response.json(
      { error: "Image upload failed. Check storage permissions." },
      { status: 502 }
    );
  }

  const { data: urlData } = admin.supabase.storage
    .from("product-images")
    .getPublicUrl(data.path);

  return Response.json(
    {
      path: data.path,
      publicUrl: urlData.publicUrl,
    },
    { status: 201 }
  );
}
