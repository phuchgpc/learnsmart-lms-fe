/** Lesson / course progress states (SAD 5.6). */
export const LEARNING_STATUSES = ['not_started', 'in_progress', 'completed'] as const;

export type LearningStatus = (typeof LEARNING_STATUSES)[number];
