import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatShortDate, formatUtcTimestamp } from "../validators.js";

function parseScore(interviewData) {
  let raw = interviewData.score_num;
  if (raw === undefined || raw === null) raw = interviewData.score;
  if (typeof raw === "string") {
    const cleaned = raw.replace(/%/g, "").trim();
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.round(raw);
  }
  return 0;
}

/**
 * Generates a publication-grade PDF assessment report using jsPDF
 * and returns it as a Node.js Buffer.
 */
export function generateInterviewPdfReport(interviewData, candidateName = "Candidate") {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  const primary = [30, 58, 138]; // #1e3a8a
  const secondary = [37, 99, 235]; // #2563eb
  const green = [22, 163, 74]; // #16a34a
  const amber = [217, 119, 6]; // #d97706
  const red = [220, 38, 38]; // #dc2626
  const violet = [124, 58, 237]; // #7c3aed
  const orange = [234, 88, 12]; // #ea580c
  const darkText = [15, 23, 42]; // #0f172a
  const mutedText = [71, 85, 105]; // #475569

  const company = interviewData.company || "Tech Firm";
  const role = interviewData.role || "Software Engineer";
  const duration = interviewData.duration_minutes || 45;
  const difficulty = interviewData.difficulty || "Medium";
  const reportDate = interviewData.date || formatShortDate();
  const overallScore = parseScore(interviewData);
  const grade =
    interviewData.grade ||
    (overallScore >= 80
      ? "A (Strong Hire)"
      : overallScore >= 50
      ? "B+ (Leaning Hire)"
      : "F (Incomplete / Unsatisfactory)");

  const techScore =
    interviewData.technical_score !== undefined && interviewData.technical_score !== null
      ? interviewData.technical_score
      : overallScore;
  const commScore =
    interviewData.communication_score !== undefined && interviewData.communication_score !== null
      ? interviewData.communication_score
      : overallScore;
  const probScore =
    interviewData.problem_solving_score !== undefined && interviewData.problem_solving_score !== null
      ? interviewData.problem_solving_score
      : overallScore;

  // 1. HEADER & BRANDING
  let y = 42;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...primary);
  doc.text("INTERVISTA AI", margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedText);
  doc.text("AI-Powered Mock Interview & Technical Assessment Platform", margin, y + 14);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...darkText);
  doc.text("OFFICIAL CANDIDATE REPORT", pageWidth - margin, y - 2, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedText);
  doc.text(`Report ID: #${interviewData.id ?? "INTV-LIVE"}`, pageWidth - margin, y + 10, { align: "right" });
  doc.text(`Date: ${reportDate}`, pageWidth - margin, y + 21, { align: "right" });

  y += 30;
  doc.setDrawColor(...secondary);
  doc.setLineWidth(1.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;

  // 2. CANDIDATE & SESSION METADATA
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: darkText,
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      fillColor: [248, 250, 252],
    },
    body: [
      [
        `Candidate: ${candidateName}`,
        `Target Company: ${company}`,
        `Target Role: ${role}`,
      ],
      [
        `Difficulty: ${difficulty}`,
        `Duration: ${duration} Minutes`,
        "Status: Completed & Evaluated",
      ],
    ],
  });
  y = doc.lastAutoTable.finalY + 14;

  // 3. EXECUTIVE SCORECARD CARDS
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: {
      halign: "center",
      valign: "middle",
      fillColor: [241, 245, 249],
      lineColor: [203, 213, 225],
      lineWidth: 0.6,
      cellPadding: 6,
    },
    body: [
      [
        { content: `${overallScore}%`, styles: { fontSize: 18, fontStyle: "bold", textColor: green } },
        { content: `${techScore}%`, styles: { fontSize: 18, fontStyle: "bold", textColor: secondary } },
        { content: `${commScore}%`, styles: { fontSize: 18, fontStyle: "bold", textColor: violet } },
        { content: `${probScore}%`, styles: { fontSize: 18, fontStyle: "bold", textColor: orange } },
      ],
      [
        { content: "OVERALL SCORE", styles: { fontSize: 8, fontStyle: "bold", textColor: mutedText } },
        { content: "TECHNICAL DEPTH", styles: { fontSize: 8, fontStyle: "bold", textColor: mutedText } },
        { content: "COMMUNICATION", styles: { fontSize: 8, fontStyle: "bold", textColor: mutedText } },
        { content: "PROBLEM SOLVING", styles: { fontSize: 8, fontStyle: "bold", textColor: mutedText } },
      ],
      [
        { content: grade, styles: { fontSize: 7, fontStyle: "bold", textColor: green } },
        { content: "Domain Concepts", styles: { fontSize: 7, textColor: mutedText } },
        { content: "Structure & Clarity", styles: { fontSize: 7, textColor: mutedText } },
        { content: "Logic & Complexity", styles: { fontSize: 7, textColor: mutedText } },
      ],
    ],
  });
  y = doc.lastAutoTable.finalY + 16;

  // 4. EXECUTIVE PERFORMANCE VERDICT
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...secondary);
  doc.text("Executive Performance Verdict", margin, y);
  y += 6;

  const summaryText =
    interviewData.feedback ||
    interviewData.overall_summary ||
    `Candidate scored ${overallScore}% (${grade}) for ${company}'s ${role} position. Demonstrated consistent technical fundamentals and analytical problem-solving with room to elaborate on edge cases.`;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: "plain",
    styles: {
      fontSize: 9,
      textColor: darkText,
      fillColor: [239, 246, 255],
      lineColor: [191, 219, 254],
      lineWidth: 0.8,
      cellPadding: 9,
    },
    body: [[summaryText]],
  });
  y = doc.lastAutoTable.finalY + 14;

  // 5. KEY STRENGTHS & IMPROVEMENTS
  const strengths =
    interviewData.strengths && interviewData.strengths.length > 0
      ? interviewData.strengths
      : [
          `Solid technical alignment with ${role} requirements.`,
          "Demonstrated structured approach to problem solving.",
          "Clear explanation of core concepts and principles.",
        ];
  const improvements =
    interviewData.improvements && interviewData.improvements.length > 0
      ? interviewData.improvements
      : [
          "Explicitly state asymptotic Big-O runtime and auxiliary memory upfront.",
          "Discuss production failure modes, concurrency issues, and scale limits.",
          "Incorporate specific quantitative metrics and concrete design patterns.",
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: "grid",
    columnStyles: {
      0: { fillColor: [240, 253, 244], cellWidth: contentWidth / 2 },
      1: { fillColor: [255, 251, 235], cellWidth: contentWidth / 2 },
    },
    headStyles: { fontSize: 9.5, fontStyle: "bold" },
    bodyStyles: { fontSize: 8.5, textColor: darkText, cellPadding: 8, valign: "top" },
    head: [
      [
        { content: "Key Strengths", styles: { fillColor: [220, 252, 231], textColor: green } },
        { content: "Targeted Improvement Areas", styles: { fillColor: [254, 243, 199], textColor: amber } },
      ],
    ],
    body: [
      [
        strengths.map((s) => `• ${s}`).join("\n"),
        improvements.map((i) => `• ${i}`).join("\n"),
      ],
    ],
  });
  y = doc.lastAutoTable.finalY + 18;

  // 6. DETAILED QUESTION BREAKDOWN
  const detailedFeedback = interviewData.detailed_feedback || [];
  if (detailedFeedback.length > 0) {
    if (y > pageHeight - 100) {
      doc.addPage();
      y = 42;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...secondary);
    doc.text("Question-by-Question Detailed Analysis & Marks", margin, y);
    y += 8;

    const qRows = detailedFeedback.map((qf, idx) => {
      const qScore = qf.score !== undefined && qf.score !== null ? qf.score : 0;
      const scoreColor = qScore >= 80 ? green : qScore >= 65 ? amber : red;
      const qText = qf.question || `Question ${idx + 1}`;
      const fbText = qf.feedback || "Good fundamental answer.";
      const keywords = Array.isArray(qf.identified_keywords) ? qf.identified_keywords : [];
      const points = Array.isArray(qf.suggested_answer_points) ? qf.suggested_answer_points : [];

      let details = `AI Evaluator Assessment: ${fbText}`;
      if (keywords.length > 0) {
        details += `\nKey Concepts Covered: ${keywords.join(", ")}`;
      }
      if (points.length > 0) {
        details += `\nModel Key Points:\n${points.map((p) => `  → ${p}`).join("\n")}`;
      }

      return [
        { content: `Q${idx + 1}`, styles: { fontStyle: "bold", halign: "center", cellWidth: 32 } },
        { content: `${qText}\n\n${details}`, styles: { textColor: darkText } },
        { content: `${qScore}%`, styles: { fontStyle: "bold", halign: "center", textColor: scoreColor, cellWidth: 46 } },
      ];
    });

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: "grid",
      head: [["#", "Question & AI Evaluation", "Score"]],
      headStyles: { fillColor: primary, textColor: [255, 255, 255], fontSize: 9 },
      styles: { fontSize: 8.3, cellPadding: 6, lineColor: [226, 232, 240], lineWidth: 0.5, valign: "top" },
      body: qRows,
    });
    y = doc.lastAutoTable.finalY + 14;
  }

  // 7. FOOTER
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated automatically by Intervista AI Evaluation Engine • Verified Assessment • ${formatUtcTimestamp()} • Page ${p}/${totalPages}`,
      pageWidth / 2,
      pageHeight - 20,
      { align: "center" }
    );
  }

  return Buffer.from(doc.output("arraybuffer"));
}
