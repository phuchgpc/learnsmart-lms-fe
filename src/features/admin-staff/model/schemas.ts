import {z} from 'zod';
import {content} from '@/content/vi';
import {STAFF_MODULES, type StaffMember, type StaffPermissions} from './types';

const messages = content.staff.validation;

const fullName = z.string().trim().min(1, messages.fullNameRequired);

/** Modules to grant + the scope of each; a ticked module needs at least one item. */
const permissionFields = {
  modules: z.array(z.enum(STAFF_MODULES)).min(1, messages.moduleRequired),
  groupIds: z.array(z.string()),
  courseIds: z.array(z.string()),
};

type PermissionFieldValues = z.infer<z.ZodObject<typeof permissionFields>>;

function checkScopes(values: PermissionFieldValues, ctx: z.RefinementCtx) {
  if (values.modules.includes('groups') && values.groupIds.length === 0) {
    ctx.addIssue({code: 'custom', path: ['groupIds'], message: messages.groupsRequired});
  }
  if (values.modules.includes('courses') && values.courseIds.length === 0) {
    ctx.addIssue({code: 'custom', path: ['courseIds'], message: messages.coursesRequired});
  }
}

export const staffPermissionsSchema = z.object(permissionFields).superRefine(checkScopes);
export type StaffPermissionsValues = z.infer<typeof staffPermissionsSchema>;

export const addStaffSchema = z
  .object({
    email: z.string().trim().min(1, messages.emailRequired).pipe(z.email(messages.emailInvalid)),
    fullName,
    ...permissionFields,
  })
  .superRefine(checkScopes);
export type AddStaffValues = z.infer<typeof addStaffSchema>;

export const renameStaffSchema = z.object({fullName});
export type RenameStaffValues = z.infer<typeof renameStaffSchema>;

export const EMPTY_PERMISSIONS: StaffPermissionsValues = {modules: [], groupIds: [], courseIds: []};

/** A staff member's rights → form values. */
export function toPermissionValues(member: StaffMember): StaffPermissionsValues {
  return {
    modules: STAFF_MODULES.filter(module => member[module].length > 0),
    groupIds: member.groups.map(group => group.id),
    courseIds: member.courses.map(course => course.id),
  };
}

/** Form values → API body. An unticked module sends no ids, whatever was picked before. */
export function toStaffPermissions(values: PermissionFieldValues): StaffPermissions {
  return {
    group_ids: values.modules.includes('groups') ? values.groupIds : [],
    course_ids: values.modules.includes('courses') ? values.courseIds : [],
  };
}
