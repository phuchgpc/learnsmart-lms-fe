import {useId, type FormEvent, type ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';

export interface FormDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  subtitle?: string;
  submitLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
  /** Replace the footer (e.g. a single "Done" after a result). */
  footer?: ReactNode;
  width?: number;
  children: ReactNode;
}

/** Modal form: title, fields, Cancel + submit. Backdrop clicks do not discard typed input. */
export function FormDialog({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  isSubmitting,
  footer,
  width = 480,
  children,
}: FormDialogProps) {
  const formId = useId();
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={width} purpose="form" padding={0}>
      <DialogHeader title={title} subtitle={subtitle} onOpenChange={onOpenChange} />
      <form id={formId} noValidate onSubmit={onSubmit}>
        <VStack gap={4} padding={5}>
          {children}
        </VStack>
      </form>
      <HStack gap={2} hAlign="end" padding={5} className="border-t border-border">
        {footer ?? (
          <>
            <Button
              variant="ghost"
              label={content.common.actions.cancel}
              onClick={() => onOpenChange(false)}
            />
            <Button
              type="submit"
              form={formId}
              variant="primary"
              label={submitLabel}
              isLoading={isSubmitting}
            />
          </>
        )}
      </HStack>
    </Dialog>
  );
}
