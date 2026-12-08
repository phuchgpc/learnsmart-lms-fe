import {useId, useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {HStack} from '@astryxdesign/core/HStack';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {LESSON_KINDS} from '@/features/learner/config/lessonKinds';
import {hasErrorCode} from '@/lib/api/errors';
import {
  AppIcon,
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  SectionHeader,
} from '@/shared/components';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useCourseSettings, useSaveCourseSettings} from '../api/queries';
import {useCurrentGroup} from '../hooks/useCurrentGroup';
import {
  hasRequiredLesson,
  isSettingsDirty,
  optionalCount,
  setOptional,
} from '../model/courseSettings';
import type {CourseSettings, CourseSettingsUpdate, LearningMode} from '../model/types';

const copy = content.admin.courseSettings;

/** Rules of one course in one group: learning mode and which lessons are optional. */
export default function CourseSettingsPage() {
  const group = useCurrentGroup();
  const {courseId = ''} = useParams();
  const settings = useCourseSettings(group.id, courseId);
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const back = paths.admin.groupCourses(group.id);

  if (settings.isPending) return <LoadingState />;
  if (hasErrorCode(settings.error, 'group_course_not_found')) {
    return (
      <NotFoundState
        headingLevel={2}
        title={copy.notFound.title}
        description={copy.notFound.description}
        backHref={back}
        backLabel={copy.back}
      />
    );
  }
  if (settings.error) {
    return (
      <ErrorState error={settings.error} headingLevel={2} onRetry={() => void settings.refetch()} />
    );
  }
  // Keyed by the saved state: after a save the form restarts from the server's answer.
  return (
    <SettingsForm
      key={`${settings.data.learning_mode}|${settings.data.allow_seek}|${settings.data.optional_lesson_ids.join(',')}`}
      canEdit={group.is_course_admin}
      groupId={group.id}
      courseId={courseId}
      saved={settings.data}
    />
  );
}

interface SettingsFormProps {
  /** The course admin edits; the group admin only reads. */
  canEdit: boolean;
  groupId: string;
  courseId: string;
  saved: CourseSettings;
}

function SettingsForm({canEdit, groupId, courseId, saved}: SettingsFormProps) {
  const headingId = useId();
  const outlineId = useId();
  const notify = useNotify();
  const save = useSaveCourseSettings(groupId, courseId);
  const [draft, setDraft] = useState<CourseSettingsUpdate>({
    learning_mode: saved.learning_mode,
    allow_seek: saved.allow_seek,
    optional_lesson_ids: saved.optional_lesson_ids,
  });

  const isDirty = isSettingsDirty(saved, draft);
  const isValid = hasRequiredLesson(saved, draft.optional_lesson_ids);
  const optional = new Set(draft.optional_lesson_ids);

  const submit = () =>
    save.mutate(draft, {
      onSuccess: () => notify.success(copy.saved),
      onError: error => {
        // The form shows the 400 below; other failures (403, network) get a toast.
        if (!hasErrorCode(error, 'invalid_course_settings')) notify.error(error);
      },
    });

  return (
    <VStack as="section" gap={6} aria-labelledby={headingId}>
      <VStack gap={3}>
        <HStack>
          <BackLink href={paths.admin.groupCourses(groupId)} label={copy.back} />
        </HStack>
        <SectionHeader
          id={headingId}
          title={copy.pageTitle}
          description={copy.description}
          action={
            <Button
              variant="secondary"
              label={copy.openReport}
              href={paths.admin.groupCourseReport(groupId, courseId)}
            />
          }
        />
      </VStack>

      {!canEdit && <Banner status="info" title={copy.readOnly} collapsible={false} />}

      <Card padding={5}>
        <RadioList
          label={copy.mode.label}
          isDisabled={!canEdit}
          value={draft.learning_mode}
          onChange={value => setDraft(d => ({...d, learning_mode: value as LearningMode}))}
        >
          <RadioListItem
            value="free"
            label={copy.mode.free}
            description={copy.mode.freeHint}
            align="first-line"
          />
          <RadioListItem
            value="sequential"
            label={copy.mode.sequential}
            description={copy.mode.sequentialHint}
            align="first-line"
          />
        </RadioList>
      </Card>

      <Card padding={5}>
        <Switch
          label={copy.seek.label}
          description={copy.seek.hint}
          isDisabled={!canEdit}
          value={draft.allow_seek ?? true}
          onChange={checked => setDraft(d => ({...d, allow_seek: checked}))}
        />
      </Card>

      <VStack as="section" gap={4} aria-labelledby={outlineId}>
        <SectionHeader
          id={outlineId}
          level={3}
          title={copy.outline.title}
          description={copy.outline.description}
        />
        {saved.modules.length === 0 && <Text color="secondary">{copy.outline.empty}</Text>}
        {saved.modules.map(module => {
          const counts = optionalCount(module, draft.optional_lesson_ids);
          return (
            <Card key={module.id} padding={4}>
              <VStack gap={3}>
                <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                  <Text type="label" weight="bold">
                    {module.title}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {copy.outline.moduleCount(counts.optional, counts.total)}
                  </Text>
                </HStack>
                <VStack as="ul" gap={2}>
                  {[...module.lessons]
                    .sort((a, b) => a.order - b.order)
                    .map(lesson => {
                      const kind = LESSON_KINDS[lesson.kind];
                      return (
                        <HStack
                          as="li"
                          key={lesson.id}
                          gap={3}
                          hAlign="between"
                          vAlign="center"
                          wrap="wrap"
                        >
                          <HStack gap={3} vAlign="center">
                            <AppIcon icon={kind.icon} size="sm" color="secondary" />
                            <VStack gap={0.5}>
                              <Text weight="medium">{lesson.title}</Text>
                              <Text type="supporting" color="secondary">
                                {kind.label}
                              </Text>
                            </VStack>
                          </HStack>
                          <Switch
                            label={copy.outline.optionalLabel}
                            aria-label={copy.outline.optionalFor(lesson.title)}
                            value={optional.has(lesson.id)}
                            isDisabled={!canEdit}
                            onChange={checked =>
                              setDraft(d => ({
                                ...d,
                                optional_lesson_ids: setOptional(
                                  d.optional_lesson_ids,
                                  lesson.id,
                                  checked,
                                ),
                              }))
                            }
                          />
                        </HStack>
                      );
                    })}
                </VStack>
              </VStack>
            </Card>
          );
        })}
      </VStack>

      {!isValid && <Banner status="warning" title={copy.allOptional} collapsible={false} />}
      <FormErrorBanner message={save.isError ? getErrorMessage(save.error) : null} />

      {canEdit && (
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            variant="primary"
            label={copy.save}
            isDisabled={!isDirty || !isValid}
            isLoading={save.isPending}
            onClick={submit}
          />
          <Button
            variant="ghost"
            label={copy.reset}
            isDisabled={!isDirty || save.isPending}
            onClick={() =>
              setDraft({
                learning_mode: saved.learning_mode,
                allow_seek: saved.allow_seek,
                optional_lesson_ids: saved.optional_lesson_ids,
              })
            }
          />
          {isDirty && <Badge variant="brand" label={copy.unsaved} />}
        </HStack>
      )}
    </VStack>
  );
}
