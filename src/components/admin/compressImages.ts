/**
 * Resizes an image to `maxWidth` and converts it to WebP, targeting a 5 MB
 * maximum so profile and content uploads stay within server limits.
 */
export async function compressImage(file: File, maxWidth = 1600, maxBytes = 5 * 1024 * 1024): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("This browser could not prepare the selected image."));

      const initialScale = Math.min(1, maxWidth / img.width);
      const encode = (scale: number, quality: number): Promise<Blob> => new Promise((res, rej) => {
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => blob ? res(blob) : rej(new Error("Image compression failed.")), "image/webp", quality);
      });

      void (async () => {
        try {
          let scale = initialScale;
          let quality = 0.82;
          let blob = await encode(scale, quality);
          for (let attempt = 0; blob.size > maxBytes && attempt < 8; attempt += 1) {
            if (quality > 0.42) quality = Math.max(0.42, quality - 0.1);
            else scale *= 0.8;
            blob = await encode(scale, quality);
          }
          if (blob.size > maxBytes) {
            reject(new Error("This image is too large to compress below 5 MB. Please choose another photo."));
            return;
          }
          const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
          resolve(new File([blob], name, { type: "image/webp", lastModified: Date.now() }));
        } catch (error) {
          reject(error instanceof Error ? error : new Error("Image compression failed."));
        }
      })();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The selected file could not be opened as an image."));
    };
    img.src = url;
  });
}