import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    coachStudentAssignment: { findFirst },
  },
}));

vi.mock("@/lib/auth", () => ({
  getSession: vi.fn(),
}));

import { canMessagePair, getCoachChatHref, normalizeEmail } from "@/lib/messaging";

describe("email-based direct messaging", () => {
  beforeEach(() => {
    findFirst.mockReset();
  });

  it("normalizes email before unique lookup", () => {
    expect(normalizeEmail("  Student@Example.COM  ")).toBe("student@example.com");
  });

  it("allows direct student-coach pairs in either role order", async () => {
    findFirst.mockResolvedValue({ id: "assignment-1" });
    const student = { id: "student-1", role: "CUSTOMER" };
    const coach = { id: "coach-1", role: "LIFE_COACH" };

    await expect(canMessagePair(student, coach)).resolves.toBe(true);
    await expect(canMessagePair(coach, student)).resolves.toBe(true);
  });

  it("allows direct student-coach pairs even without an active assignment", async () => {
    findFirst.mockResolvedValue(null);
    const student = { id: "student-1", role: "CUSTOMER" };
    const coach = { id: "coach-1", role: "LIFE_COACH" };

    await expect(canMessagePair(student, coach)).resolves.toBe(true);
    await expect(canMessagePair(coach, student)).resolves.toBe(true);
  });

  it("rejects unassigned student-student pairs", async () => {
    findFirst.mockResolvedValue(null);
    await expect(canMessagePair({ id: "student-1", role: "CUSTOMER" }, { id: "student-2", role: "CUSTOMER" })).resolves.toBe(false);
  });

  it("allows admin direct contact and rejects messaging a user to themselves", async () => {
    const admin = { id: "admin-1", role: "ADMIN" };
    await expect(canMessagePair(admin, { id: "student-1", role: "CUSTOMER" })).resolves.toBe(true);
    await expect(canMessagePair(admin, admin)).resolves.toBe(false);
  });

  it("routes logged-in students directly and guests through login", () => {
    expect(getCoachChatHref(" Coach@Example.com ", "CUSTOMER")).toBe("/dashboard?chatEmail=coach%40example.com");
    expect(getCoachChatHref("coach@example.com")).toContain("/login?redirect=");
  });
});
