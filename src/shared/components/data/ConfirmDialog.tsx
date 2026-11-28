import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {content} from '@/content/vi';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  description: string;
  actionLabel: string;
  onConfirm: () => Promise<unknown> | void;
  isLoading?: boolean;
  /** Destructive by default (remove, block). */
  isDestructive?: boolean;
}

/** Confirmation before an action that is hard to undo. */
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  actionLabel,
  onConfirm,
  isLoading,
  isDestructive = true,
}: ConfirmDialogProps) {
  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      actionLabel={actionLabel}
      cancelLabel={content.common.actions.cancel}
      actionVariant={isDestructive ? 'destructive' : 'primary'}
      isActionLoading={isLoading}
      onAction={onConfirm}
    />
  );
}
