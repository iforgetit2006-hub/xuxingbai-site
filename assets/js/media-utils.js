export const MAX_IMAGES = 6;
export const MAX_SOURCE_IMAGE_BYTES = 12 * 1024 * 1024;

export function validateImage(file) {
  if (!(file instanceof File)) {
    throw new Error("没有找到有效的图片文件。");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("请选择 JPG、PNG、WebP 或 GIF 图片。");
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error(`图片 ${file.name} 超过 12 MB，请先压缩后再上传。`);
  }
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("图片读取失败"));
    reader.readAsDataURL(file);
  });
}

export async function compressImage(
  file,
  { maxWidth = 1800, maxHeight = 1800, quality = 0.82 } = {},
) {
  validateImage(file);

  if (file.type === "image/gif" && file.size <= 5 * 1024 * 1024) {
    return file;
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const dataUrl = await fileToDataUrl(file);
    bitmap = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("浏览器无法读取这张图片，请换用 JPG 或 PNG。"));
      image.src = dataUrl;
    });
  }

  const width = bitmap.width;
  const height = bitmap.height;
  if (!width || !height) {
    bitmap.close?.();
    throw new Error("图片尺寸无效。");
  }

  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  const outputWidth = Math.max(1, Math.round(width * scale));
  const outputHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const context = canvas.getContext("2d", { alpha: false });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#f6f4ef";
  context.fillRect(0, 0, outputWidth, outputHeight);
  context.drawImage(bitmap, 0, 0, outputWidth, outputHeight);
  bitmap.close?.();

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
  if (!blob) {
    throw new Error("图片压缩失败，请换一张图片。");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "life-photo";
  return new File([blob], `${baseName}-optimized.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

export async function compressImages(files, options) {
  const selected = Array.from(files || []).slice(0, MAX_IMAGES);
  const result = [];
  for (const file of selected) {
    result.push(await compressImage(file, options));
  }
  return result;
}
