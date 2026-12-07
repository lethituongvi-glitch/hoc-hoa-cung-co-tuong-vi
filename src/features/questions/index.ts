import type { Question, SectionId, TopicId } from './types';
import { part1Questions } from './fixtures/hoa12-hk1.part1';
import {
  part2Questions,
  part3Questions,
  part4Questions,
} from './fixtures/hoa12-hk1.part2to4';

export * from './types';

export const EXAM_TITLE = 'Đề cương Hóa học 12 – Học kì I';
export const EXAM_YEAR = 'Năm học 2026–2027';

export const allQuestions: Question[] = [
  ...part1Questions,
  ...part2Questions,
  ...part3Questions,
  ...part4Questions,
];

export const questionById: ReadonlyMap<string, Question> = new Map(
  allQuestions.map((q) => [q.id, q]),
);

export const SECTION_ORDER: SectionId[] = ['I', 'II', 'III', 'IV'];

export function countBySection(questions: Question[]): Record<SectionId, number> {
  const counts: Record<SectionId, number> = { I: 0, II: 0, III: 0, IV: 0 };
  for (const q of questions) counts[q.section] += 1;
  return counts;
}

export function filterQuestions(
  questions: Question[],
  sections: SectionId[],
  topics: TopicId[],
): Question[] {
  return questions.filter((q) => sections.includes(q.section) && topics.includes(q.topic));
}
