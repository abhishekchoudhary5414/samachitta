import { afterEach, describe, expect, it, vi } from "vitest";
import { compressResourceImage } from "./resource-image-compression";

afterEach(() => vi.unstubAllGlobals());

describe("compressResourceImage", () => {
  it("resizes and converts a large resource image before upload", async () => {
    const bitmap = { width: 2400, height: 1200, close: vi.fn() };
    const drawImage = vi.fn();
    const compressed = new Blob(["webp"], { type: "image/webp" });
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toBlob: (callback: BlobCallback) => callback(compressed),
    };
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    vi.stubGlobal("document", {
      createElement: vi.fn(() => canvas),
    });

    const result = await compressResourceImage(
      new File(["original image data".repeat(50)], "guide.png", {
        type: "image/png",
      }),
    );

    expect(result.type).toBe("image/webp");
    expect(result.name).toBe("guide.webp");
    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(800);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 1600, 800);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it("reports compression failures and releases the decoded bitmap", async () => {
    const bitmap = { width: 100, height: 100, close: vi.fn() };
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: vi.fn() }),
      toBlob: (callback: BlobCallback) => callback(null),
    };
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    vi.stubGlobal("document", {
      createElement: vi.fn(() => canvas),
    });

    await expect(
      compressResourceImage(new File(["image"], "guide.png", { type: "image/png" })),
    ).rejects.toThrow("Could not compress this image.");
    expect(bitmap.close).toHaveBeenCalledOnce();
  });
});
