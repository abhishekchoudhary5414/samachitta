import { prisma } from "@/lib/prisma";

export interface AssessmentEmailRecipient {
  participantName: string | null;
  participantEmail: string | null;
  marketingConsent: boolean;
  userName: string | null;
  userEmail: string | null;
}

export function getAssessmentEmailRecipients(): Promise<AssessmentEmailRecipient[]> {
  return prisma.$queryRaw<AssessmentEmailRecipient[]>`
    SELECT
      attempt.participant_name AS "participantName",
      attempt.participant_email AS "participantEmail",
      attempt.marketing_consent AS "marketingConsent",
      account.name AS "userName",
      account.email AS "userEmail"
    FROM assessment_attempts AS attempt
    LEFT JOIN "User" AS account ON account.id = attempt.user_id
  `;
}