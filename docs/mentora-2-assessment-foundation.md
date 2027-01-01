# Assessment Foundation v1

## Purpose

The first Mentora 2.0 assessment milestone introduces a deterministic, inspectable baseline for written interview responses. It is intentionally conservative: the evaluator reports observable evidence signals instead of fabricating semantic understanding, facial emotion, eye contact, or confidence.

## Current implementation

- `src/lib/assessmentEngine.ts` exposes `assessResponse`.
- Rubric version: `mentora-evidence-v1`.
- Five weighted dimensions: relevance (25%), specificity (20%), reasoning (25%), structure (15%), reflection (15%).
- Optional expected-topic signals allow a scenario author to configure a transparent relevance baseline.
- Output includes criterion-level scores, matched signals, rationales, evidence-strength labels, and explicit limitations.
- Evaluation is deterministic: identical input and rubric configuration produce identical output.

## Important boundaries

This is a lexical/structural baseline, not a semantic evaluator. It does not determine whether an answer is factually correct, whether a claimed achievement is true, or whether a person is competent. A matched phrase is only an observable signal. The numeric score is a rubric-coverage indicator, not a hiring recommendation or probability of job performance.

The current legacy interview flow still contains mock feedback paths. This new engine is not yet wired into the production interview flow, and existing dashboard/analytics values should not be interpreted as validated assessment results.

## Verification plan

Before the baseline is used for consequential feedback:

1. Build a human-annotated response set with multiple valid answer styles.
2. Add edge cases: empty answers, repeated phrases, negation, keyword stuffing, short but correct answers, and answers using synonyms.
3. Measure criterion-level precision/recall against human annotations.
4. Compare independent reviewer agreement and document disagreement cases.
5. Version rubric changes and preserve the evaluator version with every stored result.
6. Only introduce model-based semantic scoring after blind evaluation against held-out human-reviewed examples.

## Next engineering steps

1. Add unit tests for determinism, score bounds, empty responses, optional topic matching, and signal extraction.
2. Add a backend evaluation endpoint with request/response validation and authenticated ownership.
3. Persist assessment runs and criterion-level evidence in PostgreSQL.
4. Replace legacy random/mock scoring only after the new pipeline is integrated and regression-tested.
5. Remove unsupported camera-derived behavior claims and make camera access explicitly opt-in.
