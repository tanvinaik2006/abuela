import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function isConfigured(value: string | undefined): boolean {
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

export async function uploadImageToCloudinary(fileBuffer: Buffer, mimeType: string): Promise<string> {
  const isCloudinaryConfigured =
    isConfigured(process.env.CLOUDINARY_CLOUD_NAME) &&
    isConfigured(process.env.CLOUDINARY_API_KEY) &&
    isConfigured(process.env.CLOUDINARY_API_SECRET);

  if (!isCloudinaryConfigured) {
    console.warn("Cloudinary is not fully or validly configured. Falling back to base64 image data.");
    return `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
  }

  try {
    const secureUrl = await new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "abuela_recipes",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            reject(new Error(error.message || "Unknown Cloudinary upload error"));
          } else if (result) {
            resolve(result.secure_url);
          } else {
            reject(new Error("Unknown Cloudinary upload error"));
          }
        }
      );

      uploadStream.end(fileBuffer);
    });
    return secureUrl;
  } catch (err: unknown) {
    console.error("Cloudinary upload failed, falling back to base64:", err);
    return `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
  }
}
