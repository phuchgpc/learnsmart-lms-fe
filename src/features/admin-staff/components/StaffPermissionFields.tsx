import {VStack} from '@astryxdesign/core/VStack';
import {useWatch, type Control, type FieldValues, type Path} from 'react-hook-form';
import {content} from '@/content/vi';
import {
  FormCheckboxListField,
  FormMultiSelectorField,
  FormSelectorField,
} from '@/shared/components/form';
import {STAFF_MODULE_CONFIG} from '../config/staffModules';
import type {StaffPermissionsValues} from '../model/schemas';
import {STAFF_MODULES, type StaffMember, type StaffScopeOptions} from '../model/types';

const copy = content.staff;

const MODULE_OPTIONS = STAFF_MODULES.map(module => ({
  value: module,
  label: STAFF_MODULE_CONFIG[module].label,
  description: STAFF_MODULE_CONFIG[module].description,
}));

export interface StaffPermissionFieldsProps<T extends FieldValues & StaffPermissionsValues> {
  control: Control<T>;
  /** Undefined while loading. */
  options: StaffScopeOptions | undefined;
  isLoading?: boolean;
  /** The member being edited: groups they already hold are not "taken", groups they lose are named. */
  member?: StaffMember;
}

/**
 * Module checkboxes, then the scope of each ticked module: the groups to administer, and the one
 * group to be course admin of. Each group has one of each admin, so picking a group someone else
 * manages, or dropping one, says what will happen.
 */
export function StaffPermissionFields<T extends FieldValues & StaffPermissionsValues>({
  control,
  options,
  isLoading,
  member,
}: StaffPermissionFieldsProps<T>) {
  const field = (name: keyof StaffPermissionsValues) => name as Path<T>;
  const [modules, groupIds, courseGroupId] = useWatch({
    control,
    name: [field('modules'), field('groupIds'), field('courseGroupId')],
  }) as [StaffPermissionsValues['modules'], string[], string];

  const groups = options?.groups ?? [];
  const hasGroups = modules.includes('groups');
  const selected = new Set(hasGroups ? groupIds : []);
  const taken = groups
    .filter(group => selected.has(group.id) && group.admin && group.admin.id !== member?.id)
    .map(group => group.name);
  const released = (member?.groups ?? [])
    .filter(group => !selected.has(group.id))
    .map(group => group.name);
  const takeOver = taken.length ? copy.modules.groups.takeOver(copy.names(taken)) : null;
  const release = released.length ? copy.modules.groups.release(copy.names(released)) : null;
  // Unticking the module hides the group picker, so its warning moves to the modules.
  const groupWarning = [takeOver, release].filter(Boolean).join(' ') || undefined;

  const hasCourses = modules.includes('courses');
  const courseGroup = hasCourses ? courseGroupId : '';
  const courseTaken = groups.find(
    group => group.id === courseGroup && group.course_admin && group.course_admin.id !== member?.id,
  );
  const courseReleased =
    member?.course_group && member.course_group.id !== courseGroup ? member.course_group : null;
  const courseTakeOver = courseTaken ? copy.modules.courses.takeOver(courseTaken.name) : null;
  const courseRelease = courseReleased ? copy.modules.courses.release(courseReleased.name) : null;
  const courseWarning = [courseTakeOver, courseRelease].filter(Boolean).join(' ') || undefined;

  return (
    <VStack gap={4}>
      <FormCheckboxListField
        control={control}
        name={field('modules')}
        label={copy.permissionsLabel}
        options={MODULE_OPTIONS}
        warning={
          [hasGroups ? null : release, hasCourses ? null : courseRelease]
            .filter(Boolean)
            .join(' ') || undefined
        }
      />
      {hasGroups && (
        <FormMultiSelectorField
          control={control}
          name={field('groupIds')}
          label={copy.modules.groups.scopeLabel}
          description={copy.modules.groups.scopeHint}
          placeholder={copy.modules.groups.placeholder}
          options={groups.map(group => ({
            value: group.id,
            label: group.name,
            description: group.admin
              ? copy.modules.groups.managedBy(group.admin.full_name)
              : copy.modules.groups.noAdmin,
          }))}
          triggerDisplay="labels"
          hasSearch
          searchPlaceholder={copy.modules.groups.searchPlaceholder}
          emptyText={copy.modules.groups.empty}
          emptySearchText={copy.noMatch}
          isLoading={isLoading}
          warning={groupWarning}
          width="100%"
        />
      )}
      {hasCourses && (
        <FormSelectorField
          control={control}
          name={field('courseGroupId')}
          label={copy.modules.courses.scopeLabel}
          description={copy.modules.courses.scopeHint}
          placeholder={copy.modules.courses.placeholder}
          options={groups.map(group => ({
            value: group.id,
            label: group.name,
            description: group.course_admin
              ? copy.modules.courses.managedBy(group.course_admin.full_name)
              : copy.modules.courses.noAdmin,
          }))}
          hasSearch
          searchPlaceholder={copy.modules.courses.searchPlaceholder}
          emptyText={copy.modules.courses.empty}
          emptySearchText={copy.noMatch}
          isLoading={isLoading}
          warning={courseWarning}
          width="100%"
        />
      )}
    </VStack>
  );
}
