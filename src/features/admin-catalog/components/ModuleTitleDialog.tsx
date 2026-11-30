import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {moduleTitleSchema, type ModuleTitleValues} from '../model/schemas';

const FIELDS = ['title'] as const;
const copy = content.catalog.module;

export interface ModuleTitleDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The module's current title when renaming; omit to add a module. */
  currentTitle?: string;
  onSubmit: (title: string) => Promise<unknown>;
}

/** Name of a new module, or a new name for one. */
export function ModuleTitleDialog({
  isOpen,
  onOpenChange,
  currentTitle,
  onSubmit,
}: ModuleTitleDialogProps) {
  const isRename = currentTitle !== undefined;
  const form = useForm<ModuleTitleValues>({
    resolver: zodResolver(moduleTitleSchema),
    defaultValues: {title: currentTitle ?? ''},
  });
  const {reset} = form;
  useEffect(() => {
    if (isOpen) reset({title: currentTitle ?? ''});
  }, [isOpen, currentTitle, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      await onSubmit(values.title.trim());
      onOpenChange(false);
    },
    {fields: FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={isRename ? copy.renameTitle : copy.addTitle}
      submitLabel={isRename ? copy.save : copy.add}
      onSubmit={submit}
      isSubmitting={isSubmitting}
    >
      <FormErrorBanner message={formError} />
      <FormTextField
        control={form.control}
        name="title"
        label={copy.field}
        placeholder={copy.placeholder}
        hasAutoFocus
      />
    </FormDialog>
  );
}
