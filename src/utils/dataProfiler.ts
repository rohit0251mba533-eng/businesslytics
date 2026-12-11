import type {
  CategoryFrequency,
  ColumnInferredType,
  ColumnProfile,
  ColumnSemanticType,
  CorrelationPair,
  DataQualityIssue,
  DatasetOverview,
  DatasetProfile,
  HeuristicObjective,
  HistogramBin,
  ParsedDataset,
  PreprocessingStep,
} from '../types/analytics';

const MISSING_TOKENS = new Set(['', 'null', 'na', 'n/a', 'nan', 'none', 'undefined', '-', '--']);
const BOOLEAN_TRUE = new Set(['true', 'yes', 'y', '1', 't']);
const BOOLEAN_FALSE = new Set(['false', 'no', 'n', '0', 'f']);

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  const str = String(val).trim().toLowerCase();
  return MISSING_TOKENS.has(str);
}

function parseNumericValue(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  const cleaned = val.trim().replace(/[$,%\s]/g, '').replace(/,/g, '');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateValue(val: unknown): Date | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length < 6 || /^\d+(\.\d+)?$/.test(trimmed)) return null;
  // Require date-like separators or month names to avoid false positives
  if (!/[-/T:]/.test(trimmed) && !/[a-zA-Z]{3}/.test(trimmed)) return null;
  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) return null;
  const dt = new Date(timestamp);
  const year = dt.getUTCFullYear();
  if (year < 1800 || year > 2200) return null;
  return dt;
}

function isBooleanToken(val: unknown): boolean {
  if (typeof val === 'boolean') return true;
  const s = String(val).trim().toLowerCase();
  return BOOLEAN_TRUE.has(s) || BOOLEAN_FALSE.has(s);
}

function computeQuantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildHistogram(values: number[], minVal: number, maxVal: number): HistogramBin[] {
  if (values.length === 0) return [];
  if (minVal === maxVal) {
    return [{ bin: `${minVal.toFixed(1)}`, count: values.length }];
  }
  const binCount = Math.min(10, Math.max(5, Math.round(Math.sqrt(values.length))));
  const width = (maxVal - minVal) / binCount;
  const counts = new Array<number>(binCount).fill(0);
  for (const v of values) {
    let idx = Math.floor((v - minVal) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  const formatEdge = (n: number) => {
    if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
    return Number.isInteger(n) ? `${n}` : n.toFixed(1);
  };
  return counts.map((count, i) => {
    const start = minVal + i * width;
    const end = start + width;
    return {
      bin: `${formatEdge(start)}–${formatEdge(end)}`,
      count,
    };
  });
}

function inferSemanticType(
  colName: string,
  inferredType: ColumnInferredType,
  rawNonNullStrings: string[],
  numericVals: number[]
): ColumnSemanticType {
  const lower = colName.toLowerCase();

  if (inferredType === 'constant') return 'constant_value';
  if (inferredType === 'identifier') return 'unique_identifier';
  if (inferredType === 'boolean') return 'binary_flag';
  if (inferredType === 'date') return 'temporal_date';
  if (inferredType === 'datetime') return 'temporal_datetime';
  if (inferredType === 'text') return 'free_text';
  if (inferredType === 'mixed') return 'mixed_untyped';

  if (inferredType === 'integer' || inferredType === 'float') {
    const hasCurrencySymbol = rawNonNullStrings.slice(0, 50).some((s) => /[$€£¥]/.test(s));
    const hasPctSymbol = rawNonNullStrings.slice(0, 50).some((s) => /%/.test(s));
    if (hasCurrencySymbol || /(price|revenue|cost|rent|income|salary|tax|fee|hoa|amount|valuation|usd|eur|budget)/.test(lower)) {
      return /(price|valuation|rent)/.test(lower) ? 'price_metric' : 'currency';
    }
    if (hasPctSymbol || /(rate|ratio|pct|percent|yield|margin|occupancy|score)/.test(lower)) {
      if (numericVals.length > 0 && Math.max(...numericVals) <= 100 && Math.min(...numericVals) >= 0) {
        return 'percentage';
      }
    }
    if (/(sqft|sq_ft|area|lot_size|acreage|meters)/.test(lower)) return 'area_sqft';
    if (inferredType === 'integer' && /(count|num_|bedrooms|bathrooms|units|rooms|days|age|year|quantity|qty)/.test(lower)) {
      return 'count_quantity';
    }
    return 'continuous_measure';
  }

  if (/(grade|tier|rating|level|rank|priority|condition|stage)/.test(lower)) {
    return 'categorical_ordinal';
  }
  return 'categorical_nominal';
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : num / den;
}

function rankArray(vals: number[]): number[] {
  const indexed = vals.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(vals.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

function spearmanCorrelation(xs: number[], ys: number[]): number {
  if (xs.length < 3) return 0;
  return pearsonCorrelation(rankArray(xs), rankArray(ys));
}

export function profileDataset(dataset: ParsedDataset): DatasetProfile {
  const { headers, rows, fileName, fileFormat, fileSizeBytes, duplicateHeaders, emptyRowsRemoved } = dataset;
  const rowCount = rows.length;
  const columnCount = headers.length;
  const totalCells = rowCount * columnCount;

  // Count duplicate rows
  const rowSignatures = new Set<string>();
  let duplicateRows = 0;
  for (const row of rows) {
    const sig = headers.map((h) => String(row[h] ?? '').trim()).join('\u0001');
    if (rowSignatures.has(sig)) {
      duplicateRows++;
    } else {
      rowSignatures.add(sig);
    }
  }

  // Estimate memory footprint
  let estimatedMemoryBytes = 0;
  try {
    const sampleCheckCount = Math.min(rowCount, 200);
    let sampleBytes = 0;
    for (let i = 0; i < sampleCheckCount; i++) {
      sampleBytes += JSON.stringify(rows[i]).length * 2;
    }
    estimatedMemoryBytes = sampleCheckCount > 0 ? Math.round((sampleBytes / sampleCheckCount) * rowCount) : fileSizeBytes;
  } catch {
    estimatedMemoryBytes = fileSizeBytes;
  }

  let totalMissingCells = 0;
  const columnProfiles: ColumnProfile[] = [];
  const numericColumnVectors = new Map<string, (number | null)[]>();

  for (let colIdx = 0; colIdx < headers.length; colIdx++) {
    const name = headers[colIdx];
    const nonNullRaw: unknown[] = [];
    const nonNullStrings: string[] = [];
    let missingCount = 0;

    for (let r = 0; r < rowCount; r++) {
      const val = rows[r][name];
      if (isMissing(val)) {
        missingCount++;
      } else {
        nonNullRaw.push(val);
        nonNullStrings.push(String(val).trim());
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = nonNullRaw.length;
    const missingPct = rowCount > 0 ? Number(((missingCount / rowCount) * 100).toFixed(2)) : 0;

    const exactFreq = new Map<string, number>();
    const lowerToVariants = new Map<string, Set<string>>();
    for (const s of nonNullStrings) {
      exactFreq.set(s, (exactFreq.get(s) ?? 0) + 1);
      const low = s.toLowerCase();
      if (!lowerToVariants.has(low)) lowerToVariants.set(low, new Set());
      lowerToVariants.get(low)!.add(s);
    }

    const uniqueCount = exactFreq.size;
    const cardinalityRatio = nonNullCount > 0 ? Number((uniqueCount / nonNullCount).toFixed(4)) : 0;
    const cardinalityLevel: ColumnProfile['cardinalityLevel'] =
      uniqueCount <= 1
        ? 'constant'
        : cardinalityRatio >= 0.95 && nonNullCount >= 10
          ? 'unique'
          : uniqueCount <= 12
            ? 'low'
            : uniqueCount <= 50
              ? 'medium'
              : 'high';

    // Classify values across candidate types
    let numCount = 0;
    let intCount = 0;
    let boolCount = 0;
    let dateCount = 0;
    let datetimeCount = 0;
    const parsedNums: number[] = [];
    const parsedDates: Date[] = [];
    const perRowNumVector: (number | null)[] = new Array(rowCount).fill(null);

    for (let r = 0; r < rowCount; r++) {
      const val = rows[r][name];
      if (isMissing(val)) continue;
      const num = parseNumericValue(val);
      if (num !== null) {
        numCount++;
        parsedNums.push(num);
        perRowNumVector[r] = num;
        if (Number.isInteger(num)) intCount++;
      }
      if (isBooleanToken(val)) {
        boolCount++;
      }
      const dt = parseDateValue(val);
      if (dt !== null) {
        dateCount++;
        parsedDates.push(dt);
        if (/:/.test(String(val))) datetimeCount++;
      }
    }

    const lowerName = name.toLowerCase();
    const looksLikeIdName = /(^id$|_id$|^uid$|^uuid$|code$|key$|parcel|mls|sku|account_no|txn_no|invoice_no)/.test(lowerName);

    let inferredType: ColumnInferredType = 'text';
    if (nonNullCount === 0 || uniqueCount <= 1) {
      inferredType = nonNullCount === 0 ? 'text' : 'constant';
    } else if (boolCount === nonNullCount && uniqueCount <= 2) {
      inferredType = 'boolean';
    } else if (dateCount >= nonNullCount * 0.85 && dateCount > 0) {
      inferredType = datetimeCount > dateCount * 0.3 ? 'datetime' : 'date';
    } else if (numCount === nonNullCount) {
      if (looksLikeIdName && cardinalityRatio >= 0.9 && intCount === numCount) {
        inferredType = 'identifier';
      } else {
        inferredType = intCount === numCount ? 'integer' : 'float';
      }
    } else if (numCount > 0 && numCount < nonNullCount * 0.9 && numCount >= nonNullCount * 0.15) {
      inferredType = 'mixed';
    } else {
      const avgLen = nonNullStrings.reduce((acc, s) => acc + s.length, 0) / nonNullCount;
      if (looksLikeIdName && cardinalityRatio >= 0.85) {
        inferredType = 'identifier';
      } else if (cardinalityRatio >= 0.95 && nonNullCount >= 20 && avgLen < 40 && !/\s/.test(nonNullStrings[0] ?? '')) {
        inferredType = 'identifier';
      } else if (avgLen > 60 && uniqueCount > 15) {
        inferredType = 'text';
      } else if (uniqueCount <= Math.max(30, nonNullCount * 0.45)) {
        inferredType = 'categorical';
      } else {
        inferredType = 'text';
      }
    }

    // Override if strictly constant
    if (nonNullCount > 0 && uniqueCount === 1) {
      inferredType = 'constant';
    }

    const semanticType = inferSemanticType(name, inferredType, nonNullStrings, parsedNums);

    // Identifier status
    const isPotentialIdentifier =
      inferredType === 'identifier' ||
      (looksLikeIdName && cardinalityRatio >= 0.8) ||
      (cardinalityRatio >= 0.98 && nonNullCount >= 15 && inferredType !== 'float');
    const identifierReason = isPotentialIdentifier
      ? looksLikeIdName
        ? `Column name "${name}" and ${(cardinalityRatio * 100).toFixed(1)}% uniqueness suggest a record identifier.`
        : `${(cardinalityRatio * 100).toFixed(1)}% unique values indicate a surrogate or natural key.`
      : undefined;

    // Leakage detection
    let leakageRisk: ColumnProfile['leakageRisk'] = 'none';
    let leakageReason: string | undefined;
    if (/(post_sale|closing_status|actual_outcome|target_|_label$|future_|next_month|settled_amount|profit_actual)/.test(lowerName)) {
      leakageRisk = 'high';
      leakageReason = `Column "${name}" references post-event or outcome-derived terminology and may leak future information.`;
    } else if (/(price_per_sqft|sold_price|closing_price|days_on_market)/.test(lowerName)) {
      leakageRisk = 'potential';
      leakageReason = `May be derived directly from or measured concurrently with the outcome variable (verify timing before using as a predictor).`;
    }

    // Target suitability
    let targetSuitability: ColumnProfile['targetSuitability'] = 'low';
    let targetSuitabilityReason = 'Suitable primarily as a descriptive or auxiliary feature.';
    if (inferredType === 'constant' || nonNullCount === 0) {
      targetSuitability = 'unsuitable';
      targetSuitabilityReason = 'Constant or empty column carries zero predictive variance.';
    } else if (isPotentialIdentifier) {
      targetSuitability = 'unsuitable';
      targetSuitabilityReason = 'Identifier column should not be predicted or used as a standard feature.';
    } else if (inferredType === 'text') {
      targetSuitability = 'low';
      targetSuitabilityReason = 'High-cardinality free text requires NLP embedding/topic modeling rather than standard tabular target prediction.';
    } else if (inferredType === 'date' || inferredType === 'datetime') {
      targetSuitability = 'low';
      targetSuitabilityReason = 'Temporal index used for time-series ordering/forecasting horizons rather than direct target values.';
    } else if (missingPct > 40) {
      targetSuitability = 'low';
      targetSuitabilityReason = `Excessive missingness (${missingPct}%) limits reliability as a supervised target.`;
    } else if (inferredType === 'boolean' || (inferredType === 'categorical' && uniqueCount >= 2 && uniqueCount <= 10)) {
      targetSuitability = 'high';
      targetSuitabilityReason = `Clean ${uniqueCount}-class discrete variable suitable for binary or multi-class classification.`;
    } else if (inferredType === 'integer' || inferredType === 'float') {
      targetSuitability = 'high';
      targetSuitabilityReason = `Continuous or count numerical measure with ${nonNullCount} valid observations suitable for regression.`;
    } else if (inferredType === 'categorical') {
      targetSuitability = 'moderate';
      targetSuitabilityReason = `Categorical feature with ${uniqueCount} classes (may require class grouping).`;
    }

    const baseProfile: ColumnProfile = {
      name,
      index: colIdx,
      inferredType,
      semanticType,
      totalValues: rowCount,
      nonNullCount,
      missingCount,
      missingPct,
      uniqueCount,
      cardinalityRatio,
      cardinalityLevel,
      isPotentialIdentifier,
      identifierReason,
      targetSuitability,
      targetSuitabilityReason,
      leakageRisk,
      leakageReason,
    };

    // Relevant statistics ONLY for applicable types
    if (inferredType === 'integer' || inferredType === 'float') {
      numericColumnVectors.set(name, perRowNumVector);
      const sorted = [...parsedNums].sort((a, b) => a - b);
      const n = sorted.length;
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const mean = sum / n;
      const median = computeQuantile(sorted, 0.5);
      const q1 = computeQuantile(sorted, 0.25);
      const q3 = computeQuantile(sorted, 0.75);
      const iqr = q3 - q1;
      const variance = n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
      const stdDev = Math.sqrt(variance);
      const lowerFence = q1 - 1.5 * iqr;
      const upperFence = q3 + 1.5 * iqr;
      const outlierCount = sorted.filter((v) => v < lowerFence || v > upperFence).length;
      const zeroCount = sorted.filter((v) => v === 0).length;
      const negativeCount = sorted.filter((v) => v < 0).length;

      // Mode
      let modeVal = '';
      let modeCount = 0;
      for (const [k, c] of exactFreq.entries()) {
        if (c > modeCount) {
          modeCount = c;
          modeVal = k;
        }
      }

      baseProfile.mean = Number(mean.toFixed(4));
      baseProfile.median = Number(median.toFixed(4));
      baseProfile.mode = modeVal;
      baseProfile.stdDev = Number(stdDev.toFixed(4));
      baseProfile.min = sorted[0];
      baseProfile.max = sorted[n - 1];
      baseProfile.q1 = Number(q1.toFixed(4));
      baseProfile.q3 = Number(q3.toFixed(4));
      baseProfile.iqr = Number(iqr.toFixed(4));
      baseProfile.outlierCount = outlierCount;
      baseProfile.outlierPct = Number(((outlierCount / n) * 100).toFixed(2));
      baseProfile.zeroCount = zeroCount;
      baseProfile.negativeCount = negativeCount;
      baseProfile.histogram = buildHistogram(sorted, sorted[0], sorted[n - 1]);
    } else if (inferredType === 'categorical' || inferredType === 'boolean' || inferredType === 'constant') {
      const sortedCats: CategoryFrequency[] = [...exactFreq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([value, count]) => ({
          value,
          count,
          pct: Number(((count / Math.max(1, nonNullCount)) * 100).toFixed(2)),
        }));
      baseProfile.mode = sortedCats[0]?.value;
      baseProfile.topCategories = sortedCats;

      const casingExamples: string[] = [];
      for (const variants of lowerToVariants.values()) {
        if (variants.size > 1) {
          casingExamples.push([...variants].slice(0, 3).join(' vs '));
        }
      }
      if (casingExamples.length > 0) {
        baseProfile.inconsistentCasingExamples = casingExamples.slice(0, 5);
      }
    } else if (inferredType === 'date' || inferredType === 'datetime') {
      const sortedDates = [...parsedDates].sort((a, b) => a.getTime() - b.getTime());
      if (sortedDates.length > 0) {
        baseProfile.minDate = sortedDates[0].toISOString().slice(0, 10);
        baseProfile.maxDate = sortedDates[sortedDates.length - 1].toISOString().slice(0, 10);
        baseProfile.temporalSpanDays = Math.round(
          (sortedDates[sortedDates.length - 1].getTime() - sortedDates[0].getTime()) / (1000 * 60 * 60 * 24)
        );
      }
      baseProfile.invalidDateCount = nonNullCount - parsedDates.length;
    } else if (inferredType === 'text' || inferredType === 'identifier') {
      const lengths = nonNullStrings.map((s) => s.length);
      baseProfile.avgLength = Number((lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length)).toFixed(1));
      baseProfile.maxLength = lengths.length > 0 ? Math.max(...lengths) : 0;
    } else if (inferredType === 'mixed') {
      baseProfile.mixedTypeBreakdown = `${numCount} numeric, ${nonNullCount - numCount} non-numeric out of ${nonNullCount} values`;
      const sortedCats: CategoryFrequency[] = [...exactFreq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([value, count]) => ({
          value,
          count,
          pct: Number(((count / Math.max(1, nonNullCount)) * 100).toFixed(2)),
        }));
      baseProfile.topCategories = sortedCats;
    }

    columnProfiles.push(baseProfile);
  }

  // Overview aggregates
  const completenessPct = totalCells > 0 ? Number((((totalCells - totalMissingCells) / totalCells) * 100).toFixed(2)) : 100;
  const overview: DatasetOverview = {
    fileName,
    fileFormat,
    fileSizeBytes,
    estimatedMemoryBytes,
    rowCount,
    columnCount,
    totalCells,
    missingCells: totalMissingCells,
    completenessPct,
    duplicateRows,
    duplicateHeaders,
    emptyRowsRemoved,
    numericalColumns: columnProfiles.filter((c) => c.inferredType === 'integer' || c.inferredType === 'float').length,
    categoricalColumns: columnProfiles.filter((c) => c.inferredType === 'categorical').length,
    dateColumns: columnProfiles.filter((c) => c.inferredType === 'date' || c.inferredType === 'datetime').length,
    textColumns: columnProfiles.filter((c) => c.inferredType === 'text').length,
    booleanColumns: columnProfiles.filter((c) => c.inferredType === 'boolean').length,
    identifierColumns: columnProfiles.filter((c) => c.inferredType === 'identifier').length,
    constantColumns: columnProfiles.filter((c) => c.inferredType === 'constant').length,
    mixedColumns: columnProfiles.filter((c) => c.inferredType === 'mixed').length,
  };

  // Correlations across numerical columns (cap matrix at 14 columns for legibility)
  const numericCols = [...numericColumnVectors.keys()].slice(0, 14);
  const matrix: number[][] = numericCols.map(() => new Array<number>(numericCols.length).fill(0));
  const correlations: CorrelationPair[] = [];

  for (let i = 0; i < numericCols.length; i++) {
    matrix[i][i] = 1;
    const vecA = numericColumnVectors.get(numericCols[i])!;
    for (let j = i + 1; j < numericCols.length; j++) {
      const vecB = numericColumnVectors.get(numericCols[j])!;
      const pairedA: number[] = [];
      const pairedB: number[] = [];
      for (let r = 0; r < rowCount; r++) {
        const a = vecA[r];
        const b = vecB[r];
        if (a !== null && b !== null) {
          pairedA.push(a);
          pairedB.push(b);
        }
      }
      const rVal = Number(pearsonCorrelation(pairedA, pairedB).toFixed(3));
      const rhoVal = Number(spearmanCorrelation(pairedA, pairedB).toFixed(3));
      matrix[i][j] = rVal;
      matrix[j][i] = rVal;
      correlations.push({
        colA: numericCols[i],
        colB: numericCols[j],
        pearsonR: rVal,
        spearmanRho: rhoVal,
      });
    }
  }
  correlations.sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));

  // Quality Checks
  const qualityIssues: DataQualityIssue[] = [];
  if (duplicateRows > 0) {
    qualityIssues.push({
      id: 'q-dup-rows',
      severity: duplicateRows > rowCount * 0.05 ? 'high' : 'medium',
      category: 'Duplicate Records',
      title: `${duplicateRows} exact duplicate row${duplicateRows === 1 ? '' : 's'} detected`,
      description: 'Duplicate rows can inflate sample weights and cause train-test leakage if identical records appear in both splits.',
      metricValue: `${duplicateRows} rows`,
    });
  }
  if (duplicateHeaders.length > 0) {
    qualityIssues.push({
      id: 'q-dup-headers',
      severity: 'high',
      category: 'Duplicate Headers',
      title: `Duplicate header names auto-disambiguated`,
      description: `Original columns (${duplicateHeaders.join(', ')}) appeared multiple times and were suffixed to preserve data integrity.`,
      metricValue: `${duplicateHeaders.length} headers`,
    });
  }

  for (const col of columnProfiles) {
    if (col.missingPct > 30) {
      qualityIssues.push({
        id: `q-miss-high-${col.name}`,
        severity: 'high',
        category: 'Excessive Missingness',
        column: col.name,
        title: `High missing rate in "${col.name}"`,
        description: `${col.missingCount} of ${col.totalValues} values (${col.missingPct}%) are missing. Simple deletion may introduce bias.`,
        metricValue: `${col.missingPct}% missing`,
      });
    } else if (col.missingCount > 0) {
      qualityIssues.push({
        id: `q-miss-${col.name}`,
        severity: 'low',
        category: 'Missing Values',
        column: col.name,
        title: `Missing values in "${col.name}"`,
        description: `${col.missingCount} missing cells (${col.missingPct}%) require imputation or explicit missingness indicators.`,
        metricValue: `${col.missingPct}%`,
      });
    }

    if (col.inferredType === 'constant') {
      qualityIssues.push({
        id: `q-const-${col.name}`,
        severity: 'medium',
        category: 'Constant Column',
        column: col.name,
        title: `Zero-variance column "${col.name}"`,
        description: 'Contains only a single unique value across all non-null observations and provides no discriminative signal.',
        metricValue: '1 unique',
      });
    } else if (
      (col.inferredType === 'categorical' || col.inferredType === 'boolean') &&
      col.topCategories &&
      col.topCategories[0] &&
      col.topCategories[0].pct >= 95
    ) {
      qualityIssues.push({
        id: `q-nearconst-${col.name}`,
        severity: 'low',
        category: 'Near-Constant Feature',
        column: col.name,
        title: `Near-constant distribution in "${col.name}"`,
        description: `Dominant category "${col.topCategories[0].value}" accounts for ${col.topCategories[0].pct}% of records.`,
        metricValue: `${col.topCategories[0].pct}%`,
      });
    }

    if (col.inferredType === 'mixed') {
      qualityIssues.push({
        id: `q-mixed-${col.name}`,
        severity: 'high',
        category: 'Mixed Data Types',
        column: col.name,
        title: `Mixed data types in "${col.name}"`,
        description: `${col.mixedTypeBreakdown}. Standardized type coercion or string parsing is required before modeling.`,
        metricValue: 'Mixed',
      });
    }

    if (col.inconsistentCasingExamples && col.inconsistentCasingExamples.length > 0) {
      qualityIssues.push({
        id: `q-casing-${col.name}`,
        severity: 'medium',
        category: 'Inconsistent Categories',
        column: col.name,
        title: `Inconsistent category casing in "${col.name}"`,
        description: `Found case/whitespace variations (${col.inconsistentCasingExamples.join('; ')}) that fragment group counts.`,
        metricValue: `${col.inconsistentCasingExamples.length} variants`,
      });
    }

    if ((col.invalidDateCount ?? 0) > 0) {
      qualityIssues.push({
        id: `q-date-${col.name}`,
        severity: 'medium',
        category: 'Invalid Dates',
        column: col.name,
        title: `Unparseable date entries in "${col.name}"`,
        description: `${col.invalidDateCount} non-null values could not be parsed as valid calendar dates.`,
        metricValue: `${col.invalidDateCount} invalid`,
      });
    }

    if ((col.outlierCount ?? 0) > 0) {
      qualityIssues.push({
        id: `q-outlier-${col.name}`,
        severity: (col.outlierPct ?? 0) > 8 ? 'medium' : 'low',
        category: 'Statistical Outliers',
        column: col.name,
        title: `Outliers detected in "${col.name}" (IQR method)`,
        description: `${col.outlierCount} observations (${col.outlierPct}%) fall outside 1.5×IQR. Inspect whether these reflect valid luxury/extreme cases or measurement anomalies rather than deleting automatically.`,
        metricValue: `${col.outlierCount} pts`,
      });
    }

    if (
      (col.negativeCount ?? 0) > 0 &&
      (col.semanticType === 'price_metric' || col.semanticType === 'area_sqft' || col.semanticType === 'count_quantity')
    ) {
      qualityIssues.push({
        id: `q-neg-${col.name}`,
        severity: 'high',
        category: 'Suspicious Values',
        column: col.name,
        title: `Negative values in "${col.name}"`,
        description: `${col.negativeCount} negative values found in a column whose domain semantics (${col.semanticType}) normally require non-negative numbers.`,
        metricValue: `${col.negativeCount} neg`,
      });
    }

    if (col.inferredType === 'categorical' && col.cardinalityLevel === 'high') {
      qualityIssues.push({
        id: `q-highcard-${col.name}`,
        severity: 'medium',
        category: 'High Cardinality',
        column: col.name,
        title: `High-cardinality categorical "${col.name}"`,
        description: `${col.uniqueCount} distinct categories can cause feature explosion under naive one-hot encoding.`,
        metricValue: `${col.uniqueCount} unique`,
      });
    }

    if (col.leakageRisk !== 'none') {
      qualityIssues.push({
        id: `q-leak-${col.name}`,
        severity: col.leakageRisk === 'high' ? 'high' : 'medium',
        category: 'Potential Leakage',
        column: col.name,
        title: `Potential leakage risk: "${col.name}"`,
        description: col.leakageReason ?? 'Verify temporal availability at prediction time.',
        metricValue: col.leakageRisk === 'high' ? 'High risk' : 'Review',
      });
    }
  }

  // Preprocessing Recommendations
  const preprocessing: PreprocessingStep[] = [];
  if (duplicateRows > 0) {
    preprocessing.push({
      id: 'p-dedup',
      column: 'All Columns',
      technique: 'Duplicate handling',
      priority: 'required',
      rationale: `Verify and deduplicate ${duplicateRows} identical records before train/validation splitting to prevent evaluation optimism.`,
    });
  }

  for (const col of columnProfiles) {
    if (col.isPotentialIdentifier) {
      preprocessing.push({
        id: `p-id-${col.name}`,
        column: col.name,
        technique: 'Identifier exclusion',
        priority: 'required',
        rationale: col.identifierReason ?? 'Exclude unique identifier columns from model inputs to prevent memorization.',
      });
      continue;
    }

    if (col.inferredType === 'constant') {
      preprocessing.push({
        id: `p-const-${col.name}`,
        column: col.name,
        technique: 'Feature selection',
        priority: 'required',
        rationale: 'Drop zero-variance constant column prior to modeling.',
      });
      continue;
    }

    if (col.missingCount > 0) {
      if (col.missingPct > 20) {
        preprocessing.push({
          id: `p-missind-${col.name}`,
          column: col.name,
          technique: 'Missing indicators',
          priority: 'recommended',
          rationale: `Add a binary missingness flag for "${col.name}" (${col.missingPct}% missing) in case absence itself carries business signal.`,
        });
      }
      if (col.inferredType === 'integer' || col.inferredType === 'float') {
        const hasOutliers = (col.outlierCount ?? 0) > 0;
        preprocessing.push({
          id: `p-imp-${col.name}`,
          column: col.name,
          technique: hasOutliers ? 'Median imputation' : col.missingPct > 10 ? 'KNN imputation' : 'Mean imputation',
          priority: 'required',
          rationale: hasOutliers
            ? `Use median imputation for "${col.name}" because ${col.outlierCount} outliers would distort the arithmetic mean.`
            : col.missingPct > 10
              ? `Use KNN imputation leveraging correlated numerical predictors for "${col.name}" (${col.missingPct}% missing).`
              : `Mean imputation preserves the central tendency for "${col.name}" with low missingness (${col.missingPct}%).`,
        });
      } else {
        preprocessing.push({
          id: `p-imp-cat-${col.name}`,
          column: col.name,
          technique: 'Mode imputation',
          priority: 'required',
          rationale: `Impute ${col.missingCount} missing entries in "${col.name}" with the most frequent category or an explicit "Unknown" level.`,
        });
      }
    }

    if (col.inferredType === 'integer' || col.inferredType === 'float') {
      if ((col.outlierCount ?? 0) > 0) {
        preprocessing.push({
          id: `p-out-${col.name}`,
          column: col.name,
          technique: 'Outlier investigation',
          priority: 'recommended',
          rationale: `Inspect ${col.outlierCount} extreme values in "${col.name}" (e.g., luxury properties or sensor spikes) before winsorizing or capping.`,
        });
        preprocessing.push({
          id: `p-rscale-${col.name}`,
          column: col.name,
          technique: 'Robust scaling',
          priority: 'recommended',
          rationale: `Scale "${col.name}" using median and IQR (RobustScaler) for distance-based or linear models so outliers do not compress normal variance.`,
        });
      } else {
        preprocessing.push({
          id: `p-scale-${col.name}`,
          column: col.name,
          technique: 'Scaling',
          priority: 'optional',
          rationale: `Apply StandardScaler or MinMaxScaler to "${col.name}" when training linear, SVM, k-NN, or neural models (optional for tree ensembles).`,
        });
      }
    }

    if (col.inferredType === 'categorical') {
      if (col.semanticType === 'categorical_ordinal') {
        preprocessing.push({
          id: `p-ord-${col.name}`,
          column: col.name,
          technique: 'Ordinal encoding',
          priority: 'recommended',
          rationale: `Map ordered levels in "${col.name}" to monotonic integer ranks to preserve progression.`,
        });
      } else if (col.uniqueCount <= 15) {
        preprocessing.push({
          id: `p-ohe-${col.name}`,
          column: col.name,
          technique: 'One-hot encoding',
          priority: 'required',
          rationale: `Encode ${col.uniqueCount} nominal categories in "${col.name}" into binary indicator columns.`,
        });
      } else {
        preprocessing.push({
          id: `p-fs-${col.name}`,
          column: col.name,
          technique: 'Feature selection',
          priority: 'recommended',
          rationale: `Group rare labels or apply target/frequency encoding to "${col.name}" (${col.uniqueCount} levels) to prevent high-dimensional sparsity.`,
        });
      }
    }

    if (col.inferredType === 'date' || col.inferredType === 'datetime') {
      preprocessing.push({
        id: `p-date-${col.name}`,
        column: col.name,
        technique: 'Date feature extraction',
        priority: 'recommended',
        rationale: `Extract year, quarter, month, day-of-week, and cyclical/seasonality features from "${col.name}".`,
      });
    }

    if (col.inferredType === 'text' || (col.inconsistentCasingExamples && col.inconsistentCasingExamples.length > 0)) {
      preprocessing.push({
        id: `p-txt-${col.name}`,
        column: col.name,
        technique: 'Text cleaning',
        priority: 'recommended',
        rationale: `Normalize whitespace, casing, and punctuation in "${col.name}" before vectorization or grouping.`,
      });
    }
  }

  // Heuristic objective discovery (without blindly picking last column!)
  const heuristicObjectives: HeuristicObjective[] = [];
  const validPredictors = columnProfiles
    .filter((c) => !c.isPotentialIdentifier && c.inferredType !== 'constant' && c.leakageRisk !== 'high')
    .map((c) => c.name);

  const highBinaryOrCatTargets = columnProfiles.filter(
    (c) =>
      c.targetSuitability === 'high' &&
      (c.inferredType === 'boolean' || (c.inferredType === 'categorical' && c.uniqueCount <= 10))
  );
  const highNumericTargets = columnProfiles.filter(
    (c) => c.targetSuitability === 'high' && (c.inferredType === 'integer' || c.inferredType === 'float')
  );
  const dateCols = columnProfiles.filter((c) => c.inferredType === 'date' || c.inferredType === 'datetime');

  if (highNumericTargets.length > 0) {
    // Prefer semantic price/revenue/target-named columns over arbitrary index
    const rankedNumeric = [...highNumericTargets].sort((a, b) => {
      const score = (c: ColumnProfile) =>
        (c.semanticType === 'price_metric' ? 5 : c.semanticType === 'currency' ? 4 : 1) +
        (c.missingPct < 5 ? 2 : 0) -
        (c.leakageRisk === 'potential' ? 3 : 0);
      return score(b) - score(a);
    });
    const bestNum = rankedNumeric[0];
    heuristicObjectives.push({
      taskType: 'Regression',
      suggestedTitle: `Continuous Prediction of ${bestNum.name}`,
      candidateTarget: bestNum.name,
      candidateInputs: validPredictors.filter((n) => n !== bestNum.name),
      rationale: `"${bestNum.name}" is a clean ${bestNum.semanticType.replace('_', ' ')} with ${bestNum.nonNullCount} observations.`,
    });
  }

  if (highBinaryOrCatTargets.length > 0) {
    const bestCat = highBinaryOrCatTargets[0];
    heuristicObjectives.push({
      taskType: 'Classification',
      suggestedTitle: `${bestCat.uniqueCount === 2 ? 'Binary' : 'Multi-Class'} Classification of ${bestCat.name}`,
      candidateTarget: bestCat.name,
      candidateInputs: validPredictors.filter((n) => n !== bestCat.name),
      rationale: `"${bestCat.name}" contains ${bestCat.uniqueCount} well-defined classes suitable for predictive classification.`,
    });
  }

  if (dateCols.length > 0 && highNumericTargets.length > 0) {
    heuristicObjectives.push({
      taskType: 'Forecasting',
      suggestedTitle: `Temporal Trend & Forecasting on ${dateCols[0].name}`,
      candidateTarget: highNumericTargets[0].name,
      candidateInputs: [dateCols[0].name, ...validPredictors.filter((n) => n !== highNumericTargets[0].name)].slice(0, 8),
      rationale: `Temporal column "${dateCols[0].name}" (${dateCols[0].temporalSpanDays ?? 0} days span) paired with numerical KPIs enables time-series modeling.`,
    });
  }

  if (overview.numericalColumns >= 2) {
    heuristicObjectives.push({
      taskType: 'Clustering',
      suggestedTitle: 'Unsupervised Segmentation & Profiling',
      candidateTarget: null,
      candidateInputs: validPredictors,
      rationale: 'Multiple numerical and categorical attributes allow discovering natural groupings without requiring labeled outcomes.',
    });
    heuristicObjectives.push({
      taskType: 'Anomaly Detection',
      suggestedTitle: 'Multivariate Outlier & Anomaly Detection',
      candidateTarget: null,
      candidateInputs: validPredictors,
      rationale: 'Detects unusual combinations across features (such as mispriced listings, fraud, or operational faults).',
    });
  }

  if (heuristicObjectives.length === 0) {
    heuristicObjectives.push({
      taskType: 'Exploratory Data Analysis',
      suggestedTitle: 'Exploratory Structure & Statistical Profiling',
      candidateTarget: null,
      candidateInputs: validPredictors,
      rationale: 'No obvious supervised target was found; exploratory profiling and unsupervised pattern discovery are most appropriate.',
    });
  }

  return {
    overview,
    columns: columnProfiles,
    qualityIssues,
    preprocessing,
    correlations: correlations.slice(0, 25),
    correlationMatrix: {
      columns: numericCols,
      matrix,
    },
    heuristicObjectives,
  };
}
