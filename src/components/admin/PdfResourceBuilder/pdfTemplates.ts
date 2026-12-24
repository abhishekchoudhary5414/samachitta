import type { LucideIcon } from "lucide-react";
import { BookOpen, Flower2, GraduationCap, Leaf, NotebookPen } from "lucide-react";
import type { PdfTemplate } from "../../../lib/pdf-resource-builder";

export type PdfTemplateOption = {
  id: PdfTemplate;
  label: string;
  note: string;
  Icon: LucideIcon;
};

export const PDF_TEMPLATE_OPTIONS: PdfTemplateOption[] = [
  { id: "classic", label: "SamaChitta Classic", note: "Clean, branded learning guide", Icon: BookOpen },
  { id: "nature", label: "Nature & Wellness", note: "Soft, spacious sage palette", Icon: Leaf },
  { id: "workbook", label: "Meditation Workbook", note: "Guided practice and reflection", Icon: NotebookPen },
  { id: "manifestation", label: "Manifestation Journal", note: "Affirmations and gratitude", Icon: Flower2 },
  { id: "educational", label: "Minimal Educational Guide", note: "Structured and professional", Icon: GraduationCap },
];
