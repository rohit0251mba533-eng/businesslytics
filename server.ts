import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY: GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetDomainSummary: {
      type: Type.STRING,
      description: 'Concise domain summary describing what the uploaded dataset represents and its analytical readiness.',
    },
    samplingDisclosure: {
      type: Type.STRING,
      description: 'Transparent statement summarizing exact dataset dimensions and whether any sample rows were used.',
    },
    objectives: {
      type: Type.ARRAY,
      description: '3 to 5 distinct analytical objectives tailored to the dataset characteristics.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          objectiveName: { type: Type.STRING },
          analyticalTaskType: { type: Type.STRING },
          businessProblem: { type: Type.STRING },
          businessQuestion: { type: Type.STRING },
          potentialTargetVariable: {
            type: Type.STRING,
            nullable: true,
            description: 'Exact column name if supervised, or null for unsupervised/EDA.',
          },
          potentialInputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          leakageWarnings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suitabilityRationale: { type: Type.STRING },
          requiredAssumptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          dataLimitations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          bestAlgorithm: { type: Type.STRING },
          whyBestOutperformsAlternatives: { type: Type.STRING },
          rankedAlgorithms: {
            type: Type.ARRAY,
            description: '3 to 5 ranked algorithms for this objective.',
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                suitabilityLabel: {
                  type: Type.STRING,
                  enum: ['Highly suitable', 'Moderately suitable', 'Conditional', 'Not recommended'],
                },
                suitabilityScore: {
                  type: Type.NUMBER,
                  description: 'Reasoned suitability index from 0 to 100 (NOT predictive accuracy).',
                },
                justification: { type: Type.STRING },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                disadvantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                preprocessingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
                computationalComplexity: { type: Type.STRING },
                assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'rank',
                'algorithmName',
                'suitabilityLabel',
                'suitabilityScore',
                'justification',
                'advantages',
                'disadvantages',
                'preprocessingRequirements',
                'evaluationMetrics',
                'computationalComplexity',
                'assumptions',
                'limitations',
              ],
            },
          },
        },
        required: [
          'id',
          'objectiveName',
          'analyticalTaskType',
          'businessProblem',
          'businessQuestion',
          'potentialInputVariables',
          'leakageWarnings',
          'suitabilityRationale',
          'requiredAssumptions',
          'dataLimitations',
          'bestAlgorithm',
          'whyBestOutperformsAlternatives',
          'rankedAlgorithms',
        ],
      },
    },
    statisticalAnalysis: {
      type: Type.ARRAY,
      description: '4 to 6 appropriate statistical techniques based on actual column types.',
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          relevantColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          whyAppropriate: { type: Type.STRING },
          assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
          potentialFindings: { type: Type.STRING },
          businessInterpretation: { type: Type.STRING },
        },
        required: [
          'techniqueName',
          'purpose',
          'relevantColumns',
          'whyAppropriate',
          'assumptions',
          'potentialFindings',
          'businessInterpretation',
        ],
      },
    },
    businessInsights: {
      type: Type.ARRAY,
      description: '3 to 5 actionable business intelligence opportunities grounded in the dataset.',
      items: {
        type: Type.OBJECT,
        properties: {
          opportunityTitle: { type: Type.STRING },
          businessProblem: { type: Type.STRING },
          proposedAnalysis: { type: Type.STRING },
          relevantDepartment: { type: Type.STRING },
          potentialApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedBenefits: { type: Type.STRING },
          decisionsSupported: { type: Type.ARRAY, items: { type: Type.STRING } },
          risks: { type: Type.ARRAY, items: { type: Type.STRING } },
          assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
          limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
          evidenceStatus: {
            type: Type.STRING,
            description: 'Explicit distinction clarifying these are potential analytical outcomes pending model validation, not proven historical results.',
          },
        },
        required: [
          'opportunityTitle',
          'businessProblem',
          'proposedAnalysis',
          'relevantDepartment',
          'potentialApplications',
          'expectedBenefits',
          'decisionsSupported',
          'risks',
          'assumptions',
          'limitations',
          'evidenceStatus',
        ],
      },
    },
  },
  required: ['datasetDomainSummary', 'samplingDisclosure', 'objectives', 'statisticalAnalysis', 'businessInsights'],
};

function validateGeminiPayload(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.datasetDomainSummary !== 'string' || !obj.datasetDomainSummary.trim()) return false;
  if (!Array.isArray(obj.objectives) || obj.objectives.length === 0) return false;
  if (!Array.isArray(obj.statisticalAnalysis) || obj.statisticalAnalysis.length === 0) return false;
  if (!Array.isArray(obj.businessInsights) || obj.businessInsights.length === 0) return false;
  for (const item of obj.objectives) {
    if (!item || typeof item !== 'object') return false;
    const o = item as Record<string, unknown>;
    if (typeof o.objectiveName !== 'string' || !Array.isArray(o.rankedAlgorithms) || o.rankedAlgorithms.length === 0) {
      return false;
    }
  }
  return true;
}

async function callGeminiWithRetry(promptText: string, maxRetries = 2): Promise<unknown> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction:
            'You are Businesslytics, a senior data scientist, statistician, and real estate & enterprise analytics advisor. ' +
            'Analyze ONLY the provided computed dataset profile, column metadata, distributions, quality findings, and representative rows. ' +
            'CRITICAL RULES: ' +
            '1) Do NOT restrict recommendations to a fixed algorithm catalog—recommend the genuinely best ML, statistical, time-series, econometric, or specialized methods for this exact dataset. ' +
            '2) Do NOT blindly select the last column as target. Exclude unique identifiers from predictors unless rigorously justified, and flag data leakage risks explicitly. ' +
            '3) If no clear supervised target exists, propose unsupervised (clustering, anomaly detection, dimensionality reduction, association rules) or exploratory objectives. ' +
            '4) Suitability scores (0-100) represent reasoned methodological suitability based on dataset size, feature types, missingness, outliers, cardinality, nonlinearity, and interpretability—NEVER claim measured predictive accuracy or R²/F1 without actual training. ' +
            '5) Distinguish potential business outcomes from proven results. ' +
            '6) Adapt every recommendation dynamically to the actual dataset columns and domain (real estate, finance, retail, healthcare, education, etc.).',
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_AI_RESPONSE: Gemini returned an empty response.');
      }

      const parsed = JSON.parse(rawText);
      if (!validateGeminiPayload(parsed)) {
        throw new Error('INVALID_AI_SCHEMA: Gemini JSON output was missing required recommendation sections.');
      }
      return parsed;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      // Do not retry auth or invalid key errors
      if (
        errMsg.includes('MISSING_GEMINI_API_KEY') ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('PERMISSION_DENIED') ||
        errMsg.includes('403') ||
        errMsg.includes('401')
      ) {
        throw err;
      }
      if (attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({
      status: 'ok',
      geminiConfigured: hasKey,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        profileSummary?: unknown;
        sampleRows?: unknown;
        userPreferences?: unknown;
        consentConfirmed?: boolean;
      };

      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request body.' });
        return;
      }

      if (body.consentConfirmed !== true) {
        res.status(400).json({
          error: 'Data processing consent is required before sending computed metadata to Gemini.',
        });
        return;
      }

      if (!body.profileSummary || typeof body.profileSummary !== 'object') {
        res.status(400).json({ error: 'Computed dataset profileSummary is required.' });
        return;
      }

      const safeSamples = Array.isArray(body.sampleRows) ? body.sampleRows.slice(0, 15) : [];
      const userPrefs =
        body.userPreferences && typeof body.userPreferences === 'object' ? body.userPreferences : null;

      const promptPayload = {
        computedProfile: body.profileSummary,
        representativeSampleRows: safeSamples,
        userObjectiveOverrides: userPrefs,
      };

      const promptText =
        'Analyze this computed dataset profile and produce dynamic analytical objectives, ranked algorithm recommendations, statistical analysis recommendations, and business insights.\n\n' +
        JSON.stringify(promptPayload);

      const result = await callGeminiWithRetry(promptText, 2);
      res.json({ analysis: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected server error during Gemini analysis.';
      console.error('Gemini /api/analyze error:', message);

      if (message.includes('MISSING_GEMINI_API_KEY')) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
          code: 'MISSING_API_KEY',
        });
        return;
      }
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
          code: 'INVALID_API_KEY',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota exceeded. Please wait a moment and click Retry.',
          code: 'RATE_LIMIT',
        });
        return;
      }
      if (message.includes('EMPTY_AI_RESPONSE') || message.includes('INVALID_AI_SCHEMA') || err instanceof SyntaxError) {
        res.status(502).json({
          error: 'Gemini returned an incomplete or malformed structured response. Please click Retry.',
          code: 'INVALID_AI_OUTPUT',
        });
        return;
      }

      res.status(500).json({
        error: `AI analysis request failed: ${message}`,
        code: 'AI_REQUEST_FAILED',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Businesslytics server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
