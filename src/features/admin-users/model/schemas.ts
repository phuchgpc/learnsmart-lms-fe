import {z} from 'zod';
import {content} from '@/content/vi';

const messages = content.admin.learners.validation;

export const addLearnerSchema = z.object({
  email: z.string().trim().min(1, messages.emailRequired).pipe(z.email(messages.emailInvalid)),
  fullName: z.string().trim().min(1, messages.fullNameRequired),
});
export type AddLearnerValues = z.infer<typeof addLearnerSchema>;

export const renameLearnerSchema = z.object({
  fullName: z.string().trim().min(1, messages.fullNameRequired),
});
export type RenameLearnerValues = z.infer<typeof renameLearnerSchema>;
