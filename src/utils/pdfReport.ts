import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DatasetProfile, GeminiAnalysisReport } from '../types/analytics';

interface AutoTableDoc extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export function generatePdfReport(params: {
  profile: DatasetProfile;
  report: GeminiAnalysisReport;
  selectedObjective: string;
  businessContext?: string;
  analystName?: string;
}) {
  const { profile, report, selectedObjective, businessContext, analystName } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' }) as AutoTableDoc;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 52;
    }
  };

  const addSectionTitle = (num: string, title: string) => {
    ensureSpace(44);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(`${num}. ${title}`, margin, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (text: string, fontSize = 9.5, color: [number, number, number] = [51, 65, 85]) => {
    if (!text) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 92, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(255, 255, 255);
  doc.text('DataMind AI — Executive Analytics Advisory Report', margin, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Dataset: ${profile.fileName}  |  Generated: ${new Date().toLocaleDateString()}  |  Prepared for: ${analystName || 'Executive Review'}`,
    margin,
    62
  );
  doc.text(`Primary Objective Preference: ${selectedObjective}`, margin, 76);

  y = 118;

  // 1. Dataset Overview
  addSectionTitle('01', 'Dataset Overview');
  addParagraph(report.dataset_understanding.summary);
  if (businessContext) {
    addParagraph(`Business Context: ${businessContext}`);
  }
  addParagraph(`Inferred Domain: ${report.dataset_understanding.domain_guess}`);

  // 2. Dataset Structure
  addSectionTitle('02', 'Dataset Structure');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Rows', profile.rowCount.toLocaleString(), 'Columns', String(profile.columnCount)],
      ['Numerical Columns', String(profile.numericalColumns.length), 'Categorical Columns', String(profile.categoricalColumns.length)],
      ['Date / Time Columns', String(profile.dateTimeColumns.length), 'Text / Boolean Columns', String(profile.textColumns.length + profile.booleanColumns.length)],
      ['Duplicate Rows', `${profile.duplicateRowCount} (${profile.duplicatePercentage}%)`, 'Constant Columns', String(profile.constantColumns.length)],
    ],
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 18;

  // 3. Automatic Data Profiling
  addSectionTitle('03', 'Automatic Data Profiling');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    head: [['Column', 'Type', 'Missing %', 'Unique', 'Mean', 'Median', 'Std Dev', 'Min / Max']],
    body: profile.columns.slice(0, 40).map((c) => [
      c.name,
      c.detectedType,
      `${c.missingPercentage}%`,
      String(c.uniqueCount),
      c.mean !== null ? String(c.mean) : '—',
      c.median !== null ? String(c.median) : '—',
      c.stdDev !== null ? String(c.stdDev) : '—',
      c.min !== null && c.max !== null ? `${c.min} / ${c.max}` : c.mostFrequentValue || '—',
    ]),
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 18;

  // 4. Data Quality Assessment
  addSectionTitle('04', 'Data Quality Assessment');
  addParagraph(profile.qualityBreakdown.formulaExplanation);
  for (const obs of report.dataset_understanding.data_quality_observations) {
    addParagraph(`• ${obs}`);
  }

  // 5. Missing-Value Analysis
  addSectionTitle('05', 'Missing-Value Analysis');
  const missingCols = profile.columns.filter((c) => c.missingCount > 0);
  if (missingCols.length === 0) {
    addParagraph('No missing values were detected across any columns in this dataset.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
      head: [['Column', 'Missing Count', 'Missing Percentage', 'Non-Null Count']],
      body: missingCols.map((c) => [c.name, String(c.missingCount), `${c.missingPercentage}%`, String(c.nonNullCount)]),
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 18;
  }

  // 6 & 7 & 8 & 9. Analytical Objectives, Target/Input Variables, Ranked Algorithms, Best Algorithm
  addSectionTitle('06–09', 'Analytical Objectives, Variables & Ranked ML Recommendations');
  for (const obj of report.analytical_objectives) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 58, 138);
    doc.text(`${obj.objective} (${obj.task_category})`, margin, y);
    y += 14;
    addParagraph(`Business Problem: ${obj.business_problem}`);
    addParagraph(`Target Variable: ${obj.target_variable ?? 'None (Unsupervised / Exploratory)'} — ${obj.target_rationale}`);
    addParagraph(`Recommended Input Variables: ${obj.input_variables.join(', ') || 'All relevant non-ID features'}`);
    addParagraph(`Best-Suited Algorithm: ${obj.best_algorithm} | Feasibility: ${obj.is_feasible ? 'Feasible' : 'Limited'} (${obj.feasibility_note})`);

    if (obj.ranked_algorithms.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8 },
        bodyStyles: { fontSize: 7.5 },
        head: [['Rank', 'Algorithm', 'Suitability', 'Interpretability', 'Key Evaluation Metrics', 'Reason']],
        body: obj.ranked_algorithms.map((alg) => [
          `#${alg.rank}`,
          alg.name,
          alg.suitability_level,
          alg.interpretability,
          alg.evaluation_metrics.join(', '),
          alg.reason,
        ]),
      });
      y = (doc.lastAutoTable?.finalY ?? y) + 14;
    }

    addParagraph(`Business Application: ${obj.business_application}`);
    if (obj.expected_outcomes.length > 0) {
      addParagraph(`Expected Outcomes: ${obj.expected_outcomes.join(' • ')}`);
    }
    if (obj.limitations.length > 0) {
      addParagraph(`Limitations: ${obj.limitations.join(' • ')}`);
    }
  }

  // 10. Statistical Techniques
  addSectionTitle('10', 'Recommended Statistical & Analytical Techniques');
  if (report.statistical_techniques.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      head: [['Technique', 'Category', 'Purpose', 'When to Use', 'Columns']],
      body: report.statistical_techniques.map((t) => [
        t.name,
        t.category,
        t.purpose,
        t.when_to_use,
        t.applicable_columns.join(', '),
      ]),
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 18;
  }

  // 11. Preprocessing Recommendations
  addSectionTitle('11', 'Data Preprocessing Checklist');
  if (report.preprocessing_recommendations.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      head: [['Priority', 'Step', 'Target Columns', 'Action & Rationale']],
      body: report.preprocessing_recommendations.map((p) => [
        p.priority,
        p.step,
        p.target_columns.join(', ') || 'All',
        `${p.action} — ${p.rationale}`,
      ]),
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 18;
  }

  // 12–13. Business Applications & Expected Outcomes
  addSectionTitle('12–13', 'Business Intelligence & Expected Outcomes');
  for (const insight of report.business_insights) {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${insight.title} (${insight.domain})`, margin, y);
    y += 12;
    addParagraph(`Finding: ${insight.finding}`);
    addParagraph(`Management Implication: ${insight.management_implication}`);
    addParagraph(`Action & Outcome: ${insight.action_item} -> ${insight.expected_outcome}`);
  }

  // 14–15. Limitations & Final Recommendations
  addSectionTitle('14–15', 'Limitations & Final Executive Recommendations');
  addParagraph(report.final_recommendation);
  addParagraph(
    'Advisory Note: All machine learning and statistical recommendations are pre-training analytical guidance derived from dataset profiling and Gemini reasoning, not post-training accuracy benchmarks.',
    8.5,
    [100, 116, 139]
  );

  const safeName = profile.fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`DataMind_AI_Report_${safeName}.pdf`);
}
