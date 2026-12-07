import {z} from 'zod';
import {content} from '@/content/vi';
import {EMPLOYEE_CODE_MAX} from './types';

const messages = content.admin.learners.validation;

const fullName = z.string().trim().min(1, messages.fullNameRequired);
/** Optional: '' = none (sent as null). */
const employeeCode = z
  .string()
  .trim()
  .max(EMPLOYEE_CODE_MAX, messages.employeeCodeTooLong(EMPLOYEE_CODE_MAX));

export const addLearnerSchema = z.object({
  email: z.string().trim().min(1, messages.emailRequired).pipe(z.email(messages.emailInvalid)),
  fullName,
  employeeCode,
});
export type AddLearnerValues = z.infer<typeof addLearnerSchema>;

export const editLearnerSchema = z.object({fullName, employeeCode});
export type EditLearnerValues = z.infer<typeof editLearnerSchema>;

/** The form's code → the API's: trimmed, '' → null. */
export const toEmployeeCode = (value: string) => value.trim() || null;
