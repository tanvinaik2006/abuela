import "server-only";
import { v2 as cloudinary } from "cloudinary";

/** Allowed cover-photo formats. */
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
/**
 * Kept below the 5 MB server-action body limit in next.config.ts, which also
 * has to fit the rest of the recipe form.
 */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/** True when a value is set and is not an obvious placeholder from .env.example. */
function isRealValue(value: string | undefined): boolean {
  if (!value) return false;
  const val = value.trim().toLowerCase();
  return (
    val !== "" &&
    val !== "undefined" &&
    val !== "null" &&
    !val.includes("your_") &&
    !val.includes("your-") &&
    !val.includes("placeholder")
  );
}

export function isCloudinaryConfigured(): boolean {
  return (
    isRealValue(process.env.CLOUDINARY_CLOUD_NAME) &&
    isRealValue(process.env.CLOUDINARY_API_KEY) &&
    isRealValue(process.env.CLOUDINARY_API_SECRET)
  );
}

/** Throws a user-facing error if the file is not an allowed image. */
export function validateImageFile(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Please upload a JPEG, PNG, WebP or GIF image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Images must be 4 MB or smaller.");
  }
}

/**
 * Stores an image and returns a URL for it: a Cloudinary HTTPS URL when
 * Cloudinary is configured, otherwise (or if the upload fails) a base64
 * data URL saved directly in the database.
 */
export async function uploadImageToCloudinary(file: File): Promise<string> {
  validateImageFile(file);

  const buffer = Buffer.from(await file.arrayBuffer());
  const dataUrl = () => `data:${file.type};base64,${buffer.toString("base64")}`;

  if (!isCloudinaryConfigured()) {
    console.warn("Cloudinary is not fully or validly configured. Falling back to base64 image data.");
    return dataUrl();
  }

  try {
    return await new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: "abuela_recipes", resource_type: "image" },
        (error, result) => {
          if (error) reject(new Error(error.message || "Unknown Cloudinary upload error"));
          else if (result) resolve(result.secure_url);
          else reject(new Error("Unknown Cloudinary upload error"));
        }
      );
      uploadStream.end(buffer);
    });
  } catch (err: unknown) {
    console.error("Cloudinary upload failed, falling back to base64:", err);
    return dataUrl();
  }
}
