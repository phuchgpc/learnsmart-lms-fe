import {useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {FileInput} from '@astryxdesign/core/FileInput';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Download} from 'lucide-react';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {isApiError} from '@/lib/api/errors';
import {saveBlob} from '@/lib/browser/download';
import {AppIcon} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {learnersApi} from '../api/learnersApi';
import {useImportLearners} from '../api/queries';
import {LEARNER_IMPORT_RULES, type ImportResult, type ImportTemplateType} from '../model/types';

export interface ImportLearnersDialogProps {
  groupId: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const TEMPLATES: {type: ImportTemplateType; label: string}[] = [
  {type: 'csv', label: content.admin.learners.import.templateCsv},
  {type: 'xlsx', label: content.admin.learners.import.templateXlsx},
];

/** "row_7" → 7, for showing per-row problems of an invalid file. */
function rowNumber(key: string): number | null {
  const match = /(\d+)/.exec(key);
  return match ? Number(match[1]) : null;
}

/** Bulk add from CSV / XLSX (all or nothing), with template downloads and a result summary. */
export function ImportLearnersDialog({groupId, isOpen, onOpenChange}: ImportLearnersDialogProps) {
  const copy = content.admin.learners.import;
  const notify = useNotify();
  const importLearners = useImportLearners(groupId);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  useResetOnOpen(isOpen, () => {
    setFile(null);
    setFileError(null);
    setFailure(null);
    setResult(null);
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setFileError(copy.fileRequired);
      return;
    }
    setFailure(null);
    try {
      setResult(await importLearners.mutateAsync(file));
    } catch (error) {
      setFailure(error);
    }
  };

  const downloadTemplate = async (type: ImportTemplateType) => {
    try {
      const {blob, filename} = await learnersApi.downloadImportTemplate(type);
      saveBlob(blob, filename ?? `learners-template.${type}`);
    } catch (error) {
      notify.error(error);
    }
  };

  const rowErrors = isApiError(failure) ? Object.entries(failure.fields) : [];

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={result ? copy.resultTitle : copy.title}
      subtitle={result ? undefined : copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={importLearners.isPending}
      width={560}
      footer={
        result ? (
          <Button variant="primary" label={copy.done} onClick={() => onOpenChange(false)} />
        ) : undefined
      }
    >
      {result ? (
        <VStack gap={3}>
          <List density="compact" edge="flush">
            <ListItem label={copy.added(result.added)} />
            {result.restored > 0 && <ListItem label={copy.restored(result.restored)} />}
            {result.skipped.length > 0 && <ListItem label={copy.skipped(result.skipped.length)} />}
          </List>
          {result.skipped.length > 0 && (
            <List density="compact" hasDividers edge="flush">
              {result.skipped.map(skip => (
                <ListItem
                  key={`${skip.row}-${skip.email}`}
                  label={skip.email}
                  description={`${copy.row(skip.row)} · ${copy.skipReasons[skip.reason]}`}
                />
              ))}
            </List>
          )}
        </VStack>
      ) : (
        <>
          <FormErrorBanner message={failure ? getErrorMessage(failure) : null} />
          {rowErrors.length > 0 && (
            <List density="compact" hasDividers edge="flush">
              {rowErrors.map(([key, message]) => {
                const row = rowNumber(key);
                return (
                  <ListItem key={key} label={row ? copy.row(row) : key} description={message} />
                );
              })}
            </List>
          )}
          <FileInput
            label={copy.file}
            mode="dropzone"
            accept={LEARNER_IMPORT_RULES.accept.join(',')}
            maxSize={LEARNER_IMPORT_RULES.maxBytes}
            value={file}
            onChange={files => {
              setFile(Array.isArray(files) ? (files[0] ?? null) : files);
              setFileError(null);
            }}
            status={fileError ? {type: 'error', message: fileError} : undefined}
          />
          {features.employeeCode && (
            <Text type="supporting" color="secondary">
              {copy.employeeCodeNote}
            </Text>
          )}
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text type="supporting" color="secondary">
              {copy.template}
            </Text>
            {TEMPLATES.map(template => (
              <Button
                key={template.type}
                variant="ghost"
                size="sm"
                label={template.label}
                icon={<AppIcon icon={Download} />}
                clickAction={() => downloadTemplate(template.type)}
              />
            ))}
          </HStack>
        </>
      )}
    </FormDialog>
  );
}
