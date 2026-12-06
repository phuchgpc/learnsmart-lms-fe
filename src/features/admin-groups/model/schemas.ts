import {z} from 'zod';
import {content} from '@/content/vi';
import {normalizeHex} from '@/lib/color/accent';

export const groupEditSchema = z.object({
  name: z.string().trim().min(1, content.admin.group.edit.validation.nameRequired),
  description: z.string(),
  /** A HEX the user typed or picked; empty = the LearnSmart default. Saved normalized (see accentToStore). */
  accentColor: z
    .string()
    .trim()
    .refine(value => value === '' || normalizeHex(value) !== null, {
      message: content.admin.group.edit.validation.accentInvalid,
    }),
});
export type GroupEditValues = z.infer<typeof groupEditSchema>;
