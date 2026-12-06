import {useId, useMemo, useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {FileDown, RotateCcw, Save} from 'lucide-react';
import {useForm, useWatch} from 'react-hook-form';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {hasErrorCode, isApiError} from '@/lib/api/errors';
import {openDownloadUrl} from '@/lib/browser/download';
import {formatDate} from '@/lib/format/date';
import {
  AppIcon,
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  Page,
  PageFrame,
  SectionHeader,
} from '@/shared/components';
import {ConfirmDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useCertificateTemplate,
  usePreviewCertificate,
  useResetCertificateTemplate,
  useSaveCertificateTemplate,
} from '../api/queries';
import {BackgroundCard} from '../components/BackgroundCard';
import {CertificatePreview} from '../components/CertificatePreview';
import {TemplateFieldCard} from '../components/TemplateFieldCard';
import {TemplateKindBadge} from '../components/TemplateKindBadge';
import {dateFormatOptions, FIELD_ORDER} from '../config/templateOptions';
import {useBackgroundDraft} from '../hooks/useBackgroundDraft';
import {formatCertificateDate} from '../model/certificateDate';
import {
  templateFormSchema,
  toTemplateFields,
  toTemplateForm,
  type TemplateFormValues,
} from '../model/schemas';
import type {CertificateTemplate} from '../model/types';

const copy = content.certificates;

/** One course's certificate template (master admin, SAD 5.7). */
export default function CertificateTemplatePage() {
  const {courseId = ''} = useParams();
  const query = useCertificateTemplate(courseId);
  const template = query.data;
  usePageTitle(template && `${copy.editor.pageTitle} · ${template.course.title}`);

  if (query.isPending) return <LoadingState />;
  if (hasErrorCode(query.error, 'course_not_found')) {
    return (
      <PageFrame width="readable">
        <NotFoundState
          title={copy.editor.notFound.title}
          description={copy.editor.notFound.description}
          backHref={paths.admin.certificates}
          backLabel={copy.editor.back}
        />
      </PageFrame>
    );
  }
  if (query.error || !template) {
    return (
      <PageFrame width="readable">
        <ErrorState error={query.error} headingLevel={1} onRetry={() => void query.refetch()} />
      </PageFrame>
    );
  }
  // A saved (or reset) template starts a fresh draft.
  return <TemplateEditor key={template.updated_at ?? 'default'} template={template} />;
}

function TemplateEditor({template}: {template: CertificateTemplate}) {
  const notify = useNotify();
  const formId = useId();
  const courseId = template.course.id;
  const editor = copy.editor;

  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema),
    defaultValues: toTemplateForm(template.fields),
  });
  const values = useWatch({control: form.control}) as TemplateFormValues;
  const background = useBackgroundDraft();
  const save = useSaveCertificateTemplate(courseId);
  const reset = useResetCertificateTemplate(courseId);
  const preview = usePreviewCertificate(courseId);
  const [isResetting, setIsResetting] = useState(false);

  const today = useMemo(() => new Date(), []);
  const formatOptions = useMemo(() => dateFormatOptions(today), [today]);
  // The default template is the system's design: it becomes editable with a background of its own.
  const isEditable = !template.is_default || background.file !== null;
  const isDirty = form.formState.isDirty || background.file !== null;

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async formValues => {
      if (!isEditable) return;
      try {
        await save.mutateAsync({
          background: background.file ?? undefined,
          fields: toTemplateFields(formValues),
        });
        notify.success(editor.saved);
      } catch (error) {
        const backgroundError = isApiError(error) ? error.fields.background : undefined;
        if (!backgroundError) throw error;
        background.setError(backgroundError);
      }
    },
    {fields: []},
  );

  const discard = () => {
    form.reset();
    background.clear();
  };

  const confirmReset = async () => {
    try {
      await reset.mutateAsync();
      notify.success(copy.confirmReset.done);
    } catch (error) {
      notify.error(error);
    } finally {
      setIsResetting(false);
    }
  };

  const moveField = (key: (typeof FIELD_ORDER)[number], x: number, y: number) => {
    form.setValue(`${key}.x`, x, {shouldDirty: true});
    form.setValue(`${key}.y`, y, {shouldDirty: true});
  };

  return (
    <Page
      gap={6}
      eyebrow={
        <VStack gap={4}>
          <HStack>
            <BackLink href={paths.admin.certificates} label={editor.back} />
          </HStack>
          <Text type="supporting" color="secondary">
            {editor.eyebrow}
          </Text>
        </VStack>
      }
      title={template.course.title}
      actions={
        <HStack gap={2} vAlign="center">
          <Button
            variant="secondary"
            label={editor.previewPdf}
            icon={<AppIcon icon={FileDown} />}
            isDisabled={isDirty}
            isLoading={preview.isPending}
            onClick={() =>
              preview.mutate(
                {filename: editor.pdfFilename(template.course.title)},
                {onError: notify.error},
              )
            }
          />
          <Button
            type="submit"
            form={formId}
            variant="primary"
            label={editor.save}
            icon={<AppIcon icon={Save} />}
            isDisabled={!isDirty || !isEditable}
            isLoading={isSubmitting}
          />
          {!template.is_default && (
            <MoreMenu
              label={editor.moreActions}
              alignment="end"
              items={[
                {
                  id: 'reset',
                  label: editor.reset,
                  icon: <AppIcon icon={RotateCcw} />,
                  variant: 'destructive',
                  onClick: () => setIsResetting(true),
                },
              ]}
            />
          )}
        </HStack>
      }
    >
      <VStack gap={4}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <TemplateKindBadge isDefault={template.is_default} />
          {template.updated_at && template.updated_by && (
            <Text type="supporting" color="secondary">
              {editor.updated(formatDate(template.updated_at), template.updated_by.full_name)}
            </Text>
          )}
        </HStack>
        {template.is_default ? (
          <Banner
            status="info"
            title={editor.defaultNotice.title}
            description={editor.defaultNotice.description}
            collapsible={false}
          />
        ) : (
          template.issued_count > 0 && (
            <Banner
              status="info"
              title={editor.issuedNotice.title(template.issued_count)}
              description={editor.issuedNotice.description}
              collapsible={false}
            />
          )
        )}
        {isDirty && (
          <Text type="supporting" color="secondary">
            {editor.previewPdfDirty}
          </Text>
        )}
        <FormErrorBanner message={formError} />
      </VStack>

      <form id={formId} noValidate onSubmit={submit}>
        <HStack gap={6} vAlign="start" wrap="wrap">
          <StackItem className="min-w-0 flex-1 basis-xl">
            <VStack gap={3}>
              <SectionHeader
                title={editor.previewTitle}
                description={isEditable ? editor.previewHint : undefined}
                action={
                  isDirty ? (
                    <Button variant="ghost" label={editor.discard} onClick={discard} />
                  ) : undefined
                }
              />
              <CertificatePreview
                backgroundUrl={background.previewUrl ?? template.background_url}
                orientation={background.orientation ?? template.orientation}
                fields={values}
                texts={{
                  learner_name: editor.sampleName,
                  employee_code: `${values.employee_code.prefix}${editor.sampleEmployeeCode}`,
                  completion_date: formatCertificateDate(today, values.completion_date.format),
                }}
                label={editor.previewLabel(template.course.title)}
                onMove={isEditable ? moveField : undefined}
              />
            </VStack>
          </StackItem>

          <StackItem className="w-full shrink-0 lg:w-96">
            <VStack gap={4}>
              <SectionHeader title={editor.settingsTitle} />
              <BackgroundCard
                draft={background}
                isDisabled={isSubmitting}
                onDownloadCurrent={() =>
                  openDownloadUrl(template.background_url, editor.backgroundFilename)
                }
              />
              {FIELD_ORDER.map(key => (
                <TemplateFieldCard
                  key={key}
                  control={form.control}
                  field={key}
                  isDisabled={!isEditable || isSubmitting}
                  dateFormatOptions={key === 'completion_date' ? formatOptions : undefined}
                />
              ))}
            </VStack>
          </StackItem>
        </HStack>
      </form>

      <ConfirmDialog
        isOpen={isResetting}
        onOpenChange={setIsResetting}
        title={copy.confirmReset.title}
        description={copy.confirmReset.description}
        actionLabel={copy.confirmReset.action}
        onConfirm={confirmReset}
        isLoading={reset.isPending}
      />
    </Page>
  );
}
