import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DatasetProfile, GeminiAnalysisResult } from '../types/analytics';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportColumnProfilingCsv(profile: DatasetProfile): void {
  const headers = [
    'Column Name',
    'Inferred Type',
    'Semantic Type',
    'Total Values',
    'Missing Count',
    'Missing %',
    'Unique Values',
    'Cardinality Level',
    'Mean',
    'Median',
    'Mode',
    'Std Dev',
    'Min',
    'Q1',
    'Q3',
    'Max',
    'Outliers (IQR)',
    'Potential Identifier',
    'Target Suitability',
    'Leakage Risk',
  ];

  const rows = profile.columns.map((c) => [
    c.name,
    c.inferredType,
    c.semanticType,
    c.totalValues,
    c.missingCount,
    c.missingPct,
    c.uniqueCount,
    c.cardinalityLevel,
    c.mean ?? '',
    c.median ?? '',
    c.mode ?? '',
    c.stdDev ?? '',
    c.min ?? c.minDate ?? '',
    c.q1 ?? '',
    c.q3 ?? '',
    c.max ?? c.maxDate ?? '',
    c.outlierCount ?? '',
    c.isPotentialIdentifier ? 'Yes' : 'No',
    c.targetSuitability,
    c.leakageRisk,
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const baseName = profile.overview.fileName.replace(/\.[^.]+$/, '');
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), `${baseName}_column_profiling.csv`);
}

export function exportAlgorithmComparisonCsv(profile: DatasetProfile, aiResult: GeminiAnalysisResult): void {
  const headers = [
    'Objective',
    'Task Type',
    'Target Variable',
    'Rank',
    'Algorithm',
    'Suitability Label',
    'Suitability Score (Reasoned Index)',
    'Best Selected',
    'Evaluation Metrics',
    'Computational Complexity',
    'Justification',
  ];

  const rows: unknown[][] = [];
  for (const obj of aiResult.objectives) {
    for (const algo of obj.rankedAlgorithms) {
      rows.push([
        obj.objectiveName,
        obj.analyticalTaskType,
        obj.potentialTargetVariable ?? 'Unsupervised / None',
        algo.rank,
        algo.algorithmName,
        algo.suitabilityLabel,
        algo.suitabilityScore,
        obj.bestAlgorithm === algo.algorithmName ? 'Yes' : 'No',
        algo.evaluationMetrics.join('; '),
        algo.computationalComplexity,
        algo.justification,
      ]);
    }
  }

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const baseName = profile.overview.fileName.replace(/\.[^.]+$/, '');
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), `${baseName}_algorithm_comparison.csv`);
}

export function exportFullPdfReport(profile: DatasetProfile, aiResult: GeminiAnalysisResult | null): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(11, 18, 33);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Businesslytics — Analytics Advisory Report', 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Dataset: ${profile.overview.fileName}  |  Generated: ${new Date().toLocaleString()}`,
    40,
    58
  );
  doc.text('Transform Raw Data Into Intelligent Business Decisions.', 40, 73);

  let y = 112;

  // 1. Dataset Overview
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. Dataset Overview', 40, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      [
        'Filename',
        profile.overview.fileName,
        'Rows / Columns',
        `${profile.overview.rowCount.toLocaleString()} / ${profile.overview.columnCount}`,
      ],
      [
        'Total Cells',
        profile.overview.totalCells.toLocaleString(),
        'Completeness',
        `${profile.overview.completenessPct}% (${profile.overview.missingCells} missing)`,
      ],
      [
        'Duplicate Rows',
        String(profile.overview.duplicateRows),
        'Est. Memory',
        `${(profile.overview.estimatedMemoryBytes / 1024).toFixed(1)} KB`,
      ],
      [
        'Numerical / Categorical',
        `${profile.overview.numericalColumns} / ${profile.overview.categoricalColumns}`,
        'Date / Boolean / Text / ID',
        `${profile.overview.dateColumns} / ${profile.overview.booleanColumns} / ${profile.overview.textColumns} / ${profile.overview.identifierColumns}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

  // 2. Column Profiling
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. Column-by-Column Profiling', 40, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    head: [['Column', 'Type', 'Semantic', 'Missing %', 'Unique', 'Summary Stats', 'Target Fit']],
    body: profile.columns.map((c) => {
      const stats =
        c.mean !== undefined
          ? `mean=${c.mean.toFixed(2)}, med=${c.median?.toFixed(2)}, std=${c.stdDev?.toFixed(2)}, [${c.min}..${c.max}]`
          : c.minDate
            ? `${c.minDate} to ${c.maxDate}`
            : c.mode
              ? `mode="${c.mode}"`
              : `${c.uniqueCount} unique`;
      return [
        c.name,
        c.inferredType,
        c.semanticType.replace(/_/g, ' '),
        `${c.missingPct}%`,
        String(c.uniqueCount),
        stats,
        c.isPotentialIdentifier ? 'Identifier' : c.targetSuitability,
      ];
    }),
    theme: 'striped',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

  // 3. Data Quality & Preprocessing
  if (y > 680) {
    doc.addPage();
    y = 44;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('3. Data Quality Findings & Preprocessing Plan', 40, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    head: [['Severity', 'Category', 'Column', 'Finding']],
    body:
      profile.qualityIssues.length > 0
        ? profile.qualityIssues.slice(0, 20).map((q) => [q.severity.toUpperCase(), q.category, q.column ?? 'Dataset', q.description])
        : [['LOW', 'Clean Dataset', 'All', 'No critical data quality anomalies detected.']],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16;

  autoTable(doc, {
    startY: y,
    head: [['Priority', 'Column', 'Preprocessing Technique', 'Rationale']],
    body: profile.preprocessing.slice(0, 20).map((p) => [p.priority.toUpperCase(), p.column, p.technique, p.rationale]),
    theme: 'striped',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
    margin: { left: 40, right: 40 },
  });

  // 4. Gemini Analytical Objectives & Algorithm Recommendations
  if (aiResult) {
    doc.addPage();
    y = 44;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('4. AI Analytical Objectives & Algorithm Recommendations', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const domainLines = doc.splitTextToSize(
      `Domain Summary: ${aiResult.datasetDomainSummary}\nDisclosure: ${aiResult.samplingDisclosure}`,
      pageWidth - 80
    );
    doc.text(domainLines, 40, y);
    y += domainLines.length * 12 + 12;

    for (const obj of aiResult.objectives) {
      if (y > 680) {
        doc.addPage();
        y = 44;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`${obj.objectiveName} (${obj.analyticalTaskType})`, 40, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const detailText = doc.splitTextToSize(
        `Target: ${obj.potentialTargetVariable ?? 'Unsupervised / None'} | Inputs: ${obj.potentialInputVariables.join(', ')}\nBest Algorithm: ${obj.bestAlgorithm} — ${obj.whyBestOutperformsAlternatives}`,
        pageWidth - 80
      );
      doc.text(detailText, 40, y);
      y += detailText.length * 11 + 8;

      autoTable(doc, {
        startY: y,
        head: [['Rank', 'Algorithm', 'Suitability', 'Score', 'Metrics', 'Justification']],
        body: obj.rankedAlgorithms.map((a) => [
          `#${a.rank}`,
          a.algorithmName,
          a.suitabilityLabel,
          `${a.suitabilityScore}/100`,
          a.evaluationMetrics.join(', '),
          a.justification,
        ]),
        theme: 'grid',
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
        bodyStyles: { fontSize: 7.5 },
        margin: { left: 40, right: 40 },
      });

      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    }

    // 5. Statistical Analysis
    doc.addPage();
    y = 44;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('5. Recommended Statistical Techniques', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Technique', 'Relevant Columns', 'Purpose & Appropriateness', 'Business Interpretation']],
      body: aiResult.statisticalAnalysis.map((s) => [
        s.techniqueName,
        s.relevantColumns.join(', '),
        `${s.purpose} — ${s.whyAppropriate}`,
        s.businessInterpretation,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      margin: { left: 40, right: 40 },
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

    // 6. Business Insights
    if (y > 650) {
      doc.addPage();
      y = 44;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('6. Business Insights & Decision Opportunities', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Opportunity', 'Department', 'Expected Benefits (Potential)', 'Risks & Limitations']],
      body: aiResult.businessInsights.map((b) => [
        `${b.opportunityTitle}\n(${b.businessProblem})`,
        b.relevantDepartment,
        `${b.expectedBenefits}\nNote: ${b.evidenceStatus}`,
        `Risks: ${b.risks.join('; ')}\nLimits: ${b.limitations.join('; ')}`,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      margin: { left: 40, right: 40 },
    });
  }

  const baseName = profile.overview.fileName.replace(/\.[^.]+$/, '');
  doc.save(`${baseName}_Businesslytics_Report.pdf`);
}
