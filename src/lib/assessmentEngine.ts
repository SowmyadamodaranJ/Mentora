/**
 * Mentora 2.0 — deterministic assessment foundation.
 *
 * This module deliberately does not pretend to understand semantic correctness.
 * It measures observable response evidence using a versioned, explicit rubric.
 * Replace/augment signal extraction with a validated model evaluator only after
 * human-annotated evaluation data and reliability tests exist.
 */

export type EvidenceDimension = 'relevance' | 'specificity' | 'reasoning' | 'structure' | 'reflection';
export type EvidenceStrength = 'absent' | 'limited' | 'present' | 'strong';

export interface AssessmentInput {
  question: string;
  response: string;
  expectedTopics?: string[];
}

export interface EvidenceObservation {
  dimension: EvidenceDimension;
  strength: EvidenceStrength;
  rationale: string;
  matchedSignals: string[];
}

export interface CriterionResult {
  dimension: EvidenceDimension;
  score: number;
  weight: number;
  rationale: string;
  matchedSignals: string[];
}

export interface AssessmentResult {
  rubricVersion: 'mentora-evidence-v1';
  evaluator: 'deterministic-baseline';
  score: number;
  wordCount: number;
  criteria: CriterionResult[];
  evidence: EvidenceObservation[];
  limitations: string[];
}

const DIMENSION_WEIGHTS: Record<EvidenceDimension, number> = {
  relevance: 0.25,
  specificity: 0.20,
  reasoning: 0.25,
  structure: 0.15,
  reflection: 0.15,
};

const SIGNALS: Record<Exclude<EvidenceDimension, 'relevance'>, string[]> = {
  specificity: [
    'for example', 'such as', 'specifically', 'for instance', 'measured',
    'percent', 'minutes', 'users', 'customers', 'reduced', 'increased',
  ],
  reasoning: [
    'because', 'therefore', 'so that', 'as a result', 'trade-off',
    'tradeoff', 'constraint', 'compared with', 'decided to', 'prioritized',
  ],
  structure: [
    'first', 'second', 'finally', 'situation', 'task', 'action', 'result',
    'then', 'next', 'in conclusion',
  ],
  reflection: [
    'learned', 'in hindsight', 'next time', 'improve', 'would change',
    'lesson', 'reflect', 'looking back',
  ],
};

const LIMITATIONS = [
  'This baseline detects lexical and structural signals; it does not verify factual accuracy.',
  'A signal match is not proof of competency or answer quality.',
  'The score is a rubric coverage indicator, not a probability of job performance.',
  'Semantic relevance requires a validated evaluator and human-reviewed reference data.',
];

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9%\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function wordCount(value: string): number {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function findSignals(response: string, signals: string[]): string[] {
  return signals.filter(signal => response.includes(signal));
}

function scoreForSignalCount(count: number): number {
  if (count === 0) return 0;
  if (count === 1) return 45;
  if (count === 2) return 70;
  return 90;
}

function observation(
  dimension: EvidenceDimension,
  score: number,
  rationale: string,
  matchedSignals: string[],
): EvidenceObservation {
  const strength: EvidenceStrength =
    score >= 85 ? 'strong' : score >= 60 ? 'present' : score > 0 ? 'limited' : 'absent';
  return { dimension, strength, rationale, matchedSignals };
}

/**
 * Produces repeatable, inspectable evidence signals from a written response.
 * No randomness, facial/emotion inference, or unsupported confidence claims.
 */
export function assessResponse(input: AssessmentInput): AssessmentResult {
  const response = normalize(input.response);
  const question = normalize(input.question);
  const words = wordCount(input.response);
  const expectedTopics = (input.expectedTopics ?? []).map(normalize).filter(Boolean);

  const matchedTopics = expectedTopics.filter(topic => response.includes(topic));
  const relevanceScore = expectedTopics.length === 0
    ? (words >= 20 ? 50 : words > 0 ? 25 : 0)
    : Math.round((matchedTopics.length / expectedTopics.length) * 100);

  const criterionResults: CriterionResult[] = [
    {
      dimension: 'relevance',
      score: relevanceScore,
      weight: DIMENSION_WEIGHTS.relevance,
      rationale: expectedTopics.length
        ? `Matched ${matchedTopics.length} of ${expectedTopics.length} configured topic signals.`
        : 'No expected-topic rubric was supplied; relevance is not semantically evaluated.',
      matchedSignals: matchedTopics,
    },
    ...(['specificity', 'reasoning', 'structure', 'reflection'] as const).map(dimension => {
      const matchedSignals = findSignals(response, SIGNALS[dimension]);
      return {
        dimension,
        score: scoreForSignalCount(matchedSignals.length),
        weight: DIMENSION_WEIGHTS[dimension],
        rationale: matchedSignals.length
          ? `Detected ${matchedSignals.length} observable language signal(s).`
          : 'No configured language signals detected.',
        matchedSignals,
      };
    }),
  ];

  const weightedScore = criterionResults.reduce(
    (total, criterion) => total + criterion.score * criterion.weight,
    0,
  );
  const evidence = criterionResults.map(criterion =>
    observation(criterion.dimension, criterion.score, criterion.rationale, criterion.matchedSignals),
  );

  return {
    rubricVersion: 'mentora-evidence-v1',
    evaluator: 'deterministic-baseline',
    score: Math.round(weightedScore),
    wordCount: words,
    criteria: criterionResults,
    evidence,
    limitations: LIMITATIONS,
  };
}
