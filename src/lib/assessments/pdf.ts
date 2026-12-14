import { jsPDF } from "jspdf";

export interface PdfExportData {
  assessmentTitle: string;
  completedAt: string;
  totalScore: number;
  maximumScore: number;
  categoryLabel: string;
  categoryTitle: string;
  categoryDescription: string;
  answers: Array<{
    category: string;
    questionText: string;
    selectedAnswer: string;
    score: number;
  }>;
  recommendations: Array<{
    title: string;
    description: string;
  }>;
}

export function downloadAssessmentResultPdf(data: PdfExportData): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 50;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(36, 59, 45);
  doc.text(data.assessmentTitle, margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(120, 134, 117);
  doc.text(`Completed on ${new Date(data.completedAt).toLocaleDateString()}`, margin, y);
  y += 24;

  // Score Summary Box
  doc.setFillColor(247, 250, 243);
  doc.setDrawColor(225, 233, 220);
  doc.roundedRect(margin, y, contentWidth, 88, 6, 6, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(53, 94, 59);
  doc.text(`Total Score: ${data.totalScore} / ${data.maximumScore}`, margin + 16, y + 24);

  doc.setFontSize(12);
  doc.setTextColor(36, 59, 45);
  doc.text(`${data.categoryLabel} — ${data.categoryTitle}`, margin + 16, y + 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(52, 70, 56);
  const descLines = doc.splitTextToSize(data.categoryDescription, contentWidth - 32);
  doc.text(descLines.slice(0, 3), margin + 16, y + 62);
  y += 108;

  // Question Breakdown
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(36, 59, 45);
  doc.text("Individual Question Breakdown", margin, y);
  y += 18;

  for (const item of data.answers) {
    ensureSpace(32);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(36, 59, 45);
    doc.text(item.category, margin, y);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(53, 94, 59);
    doc.text(`${item.selectedAnswer} (${item.score} pts)`, pageWidth - margin, y, {
      align: "right",
    });
    y += 14;

    doc.setFontSize(9);
    doc.setTextColor(120, 134, 117);
    const qLines = doc.splitTextToSize(item.questionText, contentWidth);
    doc.text(qLines, margin, y);
    y += qLines.length * 11 + 8;
  }

  // Recommendations
  if (data.recommendations.length > 0) {
    ensureSpace(50);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(36, 59, 45);
    doc.text("Personalized Wellness Recommendations", margin, y);
    y += 18;

    for (const rec of data.recommendations) {
      ensureSpace(36);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(53, 94, 59);
      doc.text(`• ${rec.title}`, margin, y);
      y += 13;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(52, 70, 56);
      const rLines = doc.splitTextToSize(rec.description, contentWidth - 12);
      doc.text(rLines, margin + 10, y);
      y += rLines.length * 11 + 8;
    }
  }

  // Disclaimer
  ensureSpace(44);
  y += 10;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(120, 134, 117);
  const disclaimer =
    "Disclaimer: This is a self-reflection tool designed to help you understand your general well-being. It is not a clinical diagnosis or a substitute for professional mental health assessment.";
  const dLines = doc.splitTextToSize(disclaimer, contentWidth);
  doc.text(dLines, margin, y);

  doc.save(`mental-wellness-result-${data.totalScore}.pdf`);
}
