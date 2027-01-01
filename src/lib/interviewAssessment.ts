import type { InterviewFeedback, InterviewType, QuestionAnalysis } from '../types';
import { assessResponse } from './assessmentEngine';

type AnswerInput = { question: string; transcript: string };

function average(values: number[]): number {
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
}

/**
 * Maps the deterministic evidence baseline into the legacy feedback contract.
 * Unobserved voice and camera attributes are explicitly marked as not assessed.
 */
export function evaluateInterviewAnswers(
  interviewType: InterviewType,
  answers: AnswerInput[],
  durationSeconds: number,
): Omit<InterviewFeedback, 'id' | 'interview_id' | 'user_id' | 'created_at'> {
  const evaluated = answers.map(({ question, transcript }) => ({
    question,
    transcript,
    assessment: assessResponse({ question, response: transcript }),
  }));

  const questionFeedback: QuestionAnalysis[] = evaluated.map(({ question, transcript, assessment }) => {
    const scoreFor = (dimension: string) =>
      assessment.criteria.find(criterion => criterion.dimension === dimension)?.score ?? 0;
    const gaps = assessment.criteria
      .filter(criterion => criterion.score < 60)
      .map(criterion => criterion.dimension);

    return {
      question,
      transcript,
      scores: {
        relevance: scoreFor('relevance'),
        clarity: average([scoreFor('specificity'), scoreFor('structure')]),
        structure: scoreFor('structure'),
        depth: scoreFor('reasoning'),
      },
      improved_answer: gaps.length
        ? `Strengthen this response by adding clearer evidence for: ${gaps.join(', ')}. Use a concrete example and explain the reasoning behind your actions.`
        : 'Review this response for factual accuracy and add context where it would help a reviewer verify your contribution.',
      key_points_missed: gaps,
    };
  });

  const relevance = average(questionFeedback.map(item => item.scores.relevance));
  const clarity = average(questionFeedback.map(item => item.scores.clarity));
  const structure = average(questionFeedback.map(item => item.scores.structure));
  const reasoning = average(questionFeedback.map(item => item.scores.depth));
  const totalWords = answers.reduce((sum, answer) => sum + answer.transcript.trim().split(/\\s+/).filter(Boolean).length, 0);
  const wordsPerMinute = durationSeconds > 0 ? Math.round((totalWords / durationSeconds) * 60) : 0;
  const overall = average([relevance, clarity, structure, reasoning]);

  const suggestions = [
    ...(relevance < 60 ? ['Address the question directly before adding supporting detail.'] : []),
    ...(clarity < 60 ? ['Use specific examples and define important terms clearly.'] : []),
    ...(structure < 60 ? ['Organize the response into a clear sequence: context, action, and outcome.'] : []),
    ...(reasoning < 60 ? ['Explain why you chose an approach and identify relevant constraints or trade-offs.'] : []),
    'Validate examples and outcomes; this baseline checks response signals, not factual correctness.',
  ];

  const typeLabel = interviewType === 'technical' ? 'technical' : 'role-related';
  return {
    confidence_score: reasoning,
    communication_score: clarity,
    technical_score: interviewType === 'technical' ? average([relevance, reasoning]) : overall,
    overall_score: overall,
    analysis: {
      relevance: 'Relevance is a lexical baseline only; semantic alignment has not been verified.',
      clarity: 'Clarity is estimated from specificity and structural language signals, not speech delivery.',
      structure: 'Structure reflects detected organization signals and does not establish answer correctness.',
      strengths: [
        ...(relevance >= 60 ? ['Some configured relevance signals were present.'] : []),
        ...(clarity >= 60 ? ['Specificity and organization signals were present.'] : []),
        ...(reasoning >= 60 ? ['Reasoning signals were present.'] : []),
      ],
      weaknesses: suggestions.slice(0, 4),
    },
    voice_metrics: {
      speed: wordsPerMinute === 0 ? 'not assessed' : wordsPerMinute > 170 ? 'fast text-rate proxy' : wordsPerMinute < 100 ? 'slow text-rate proxy' : 'text-rate proxy in typical range',
      words_per_minute: wordsPerMinute,
      filler_words: 0,
      filler_word_list: [],
      tone: 'not assessed',
      pause_count: 0,
    },
    behavior_metrics: {
      eye_contact: 'not assessed',
      emotion: 'neutral',
      posture: 'not assessed',
      engagement_score: 0,
    },
    suggestions: suggestions.map(item => `${typeLabel}: ${item}`),
    question_feedback: questionFeedback,
  };
}
