import {z} from 'zod';
import {content} from '@/content/vi';

export const groupEditSchema = z.object({
  name: z.string().trim().min(1, content.admin.group.edit.validation.nameRequired),
  description: z.string(),
});
export type GroupEditValues = z.infer<typeof groupEditSchema>;
