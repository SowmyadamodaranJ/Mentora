import test from 'node:test';
import assert from 'node:assert/strict';
import { assessResponse } from '../src/lib/assessmentEngine.ts';

test('returns a stable rubric version and all five evidence dimensions', () => {
  const result = assessResponse({
    question: 'Describe a project decision.',
    response: 'I decided to prioritize reliability because the constraint was limited time.',
  });

  assert.equal(result.rubricVersion, 'mentora-evidence-v1');
  assert.equal(result.evaluator, 'deterministic-baseline');
  assert.deepEqual(
    result.criteria.map(item => item.dimension),
    ['relevance', 'specificity', 'reasoning', 'structure', 'reflection'],
  );
  assert.equal(result.criteria.reduce((sum, item) => sum + item.weight, 0), 1);
});

test('produces zero evidence for an empty response', () => {
  const result = assessResponse({ question: 'Explain your approach.', response: '   ' });

  assert.equal(result.wordCount, 0);
  assert.equal(result.score, 0);
  assert.ok(result.criteria.every(item => item.score === 0));
  assert.ok(result.evidence.every(item => item.strength === 'absent'));
});

test('counts words and applies the documented no-topic relevance fallback', () => {
  const short = assessResponse({ question: 'Explain.', response: 'One short answer.' });
  const longer = assessResponse({
    question: 'Explain.',
    response: 'This response contains enough words to cross the configured relevance fallback threshold because it includes several additional descriptive terms for the baseline evaluator.',
  });

  assert.equal(short.wordCount, 3);
  assert.equal(short.criteria[0].score, 25);
  assert.equal(longer.criteria[0].score, 50);
});

test('matches configured expected topics without claiming semantic verification', () => {
  const result = assessResponse({
    question: 'Describe your project.',
    response: 'I used Python and FastAPI to build the service.',
    expectedTopics: ['Python', 'FastAPI', 'PostgreSQL'],
  });

  assert.deepEqual(result.criteria[0].matchedSignals, ['python', 'fastapi']);
  assert.equal(result.criteria[0].score, 67);
  assert.ok(result.limitations.some(item => item.includes('Semantic relevance')));
});

test('scores configured language signals deterministically', () => {
  const input = {
    question: 'Tell me about a challenge.',
    response: 'First, I measured the delay. For example, the service slowed because of a constraint. I learned to improve it.',
  };

  const first = assessResponse(input);
  const second = assessResponse(input);

  assert.deepEqual(first, second);
  assert.ok(first.criteria.find(item => item.dimension === 'specificity').score >= 45);
  assert.ok(first.criteria.find(item => item.dimension === 'reasoning').score >= 45);
  assert.ok(first.criteria.find(item => item.dimension === 'structure').score >= 45);
  assert.ok(first.criteria.find(item => item.dimension === 'reflection').score >= 45);
});

test('keeps the weighted score within the 0–100 range', () => {
  const result = assessResponse({
    question: 'Describe your impact.',
    response: 'First, specifically, I measured users. For example, because of a constraint, I decided to prioritize. Finally, I learned and improved.',
    expectedTopics: ['users', 'impact'],
  });

  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.score, Math.round(
    result.criteria.reduce((sum, item) => sum + item.score * item.weight, 0),
  ));
});
