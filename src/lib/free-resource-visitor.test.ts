import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  parseResourceVisitorId,
  recordResourceView,
  RESOURCE_VISITOR_COOKIE,
  validateResourceVisitorId,
} from "@/lib/free-resource-visitor";

describe("free resource visitor identity", () => {
  const visitorId = "550e8400-e29b-41d4-a716-446655440000";

  it("accepts only a UUID from the resource visitor cookie", () => {
    expect(validateResourceVisitorId(visitorId)).toBe(visitorId);
    expect(validateResourceVisitorId("bad-value")).toBeNull();
    expect(validateResourceVisitorId("%E0%A4%A")).toBeNull();
    expect(parseResourceVisitorId(new Request("https://samachitta.test", {
      headers: { cookie: `${RESOURCE_VISITOR_COOKIE}=${visitorId}` },
    }))).toBe(visitorId);
  });
});

describe("resource view recording", () => {
  let count: number;
  let priorView: boolean;
  let createView: ReturnType<typeof vi.fn>;
  let tx: {
    $executeRaw: ReturnType<typeof vi.fn>;
    freeResource: { findFirst: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
    resourceView: { findFirst: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
  };

  beforeEach(() => {
    count = 12;
    priorView = false;
    createView = vi.fn(async () => ({ id: "view-1" }));
    tx = {
      $executeRaw: vi.fn(async () => 1),
      freeResource: {
        findFirst: vi.fn(async () => ({ id: "resource-1", viewCount: count })),
        findUnique: vi.fn(async () => ({ viewCount: count })),
        update: vi.fn(async () => ({ viewCount: ++count })),
      },
      resourceView: {
        findFirst: vi.fn(async () => priorView ? ({ id: "prior" }) : null),
        create: createView,
      },
    };
  });

  it("increments once and creates an event when no recent view exists", async () => {
    const result = await recordResourceView(tx as never, "resource-1", {
      studentId: null,
      visitorId: "550e8400-e29b-41d4-a716-446655440000",
    });

    expect(result).toEqual({ counted: true, viewCount: 13 });
    expect(createView).toHaveBeenCalledOnce();
    expect(tx.freeResource.update).toHaveBeenCalledOnce();
  });

  it("does not inflate the view count within the dedupe window", async () => {
    priorView = true;
    const result = await recordResourceView(tx as never, "resource-1", {
      studentId: "student-1",
      visitorId: null,
    });

    expect(result).toEqual({ counted: false, viewCount: 12 });
    expect(createView).not.toHaveBeenCalled();
    expect(tx.freeResource.update).not.toHaveBeenCalled();
  });

  it("does not record views without a stable visitor or student identity", async () => {
    const result = await recordResourceView(tx as never, "resource-1", {
      studentId: null,
      visitorId: null,
    });

    expect(result).toEqual({ counted: false, viewCount: 12 });
    expect(createView).not.toHaveBeenCalled();
    expect(tx.freeResource.update).not.toHaveBeenCalled();
  });
});
