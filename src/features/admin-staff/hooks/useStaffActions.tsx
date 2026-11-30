import {useState} from 'react';
import {content} from '@/content/vi';
import {ConfirmDialog} from '@/shared/components/data';
import {useNotify} from '@/shared/hooks/useNotify';
import {useLockStaff, useRemoveStaff, useResendStaffInvitation} from '../api/queries';
import {RenameStaffDialog} from '../components/RenameStaffDialog';
import type {StaffAction} from '../config/staffActions';
import type {StaffMember} from '../model/types';

type Confirming = {kind: 'lock' | 'remove'; member: StaffMember} | null;

const copy = content.staff;

/**
 * Runs a staff action from the list or a member's page: rename in a dialog, lock / remove
 * after a confirmation, unlock and resend right away. Render `dialogs` once on the page.
 */
export function useStaffActions({onRemoved}: {onRemoved?: (member: StaffMember) => void} = {}) {
  const notify = useNotify();
  const [renaming, setRenaming] = useState<StaffMember | null>(null);
  const [confirming, setConfirming] = useState<Confirming>(null);
  const lock = useLockStaff();
  const remove = useRemoveStaff();
  const resend = useResendStaffInvitation();

  const run = (action: StaffAction, member: StaffMember) => {
    switch (action) {
      case 'edit':
        return; // a link to the member's page
      case 'rename':
        setRenaming(member);
        return;
      case 'lock':
      case 'remove':
        setConfirming({kind: action, member});
        return;
      case 'unlock':
        lock.mutate(
          {userId: member.id, isLocked: false},
          {onSuccess: () => notify.success(copy.unlocked), onError: notify.error},
        );
        return;
      case 'resend':
        resend.mutate(member.id, {
          onSuccess: () => notify.success(copy.resent(member.email)),
          onError: notify.error,
        });
        return;
    }
  };

  const confirm = async () => {
    if (!confirming) return;
    const {kind, member} = confirming;
    try {
      if (kind === 'remove') {
        await remove.mutateAsync(member.id);
        notify.success(copy.confirmRemove.success(member.full_name));
        onRemoved?.(member);
      } else {
        await lock.mutateAsync({userId: member.id, isLocked: true});
        notify.success(copy.confirmLock.success);
      }
    } catch (error) {
      notify.error(error);
    } finally {
      setConfirming(null);
    }
  };

  const confirmCopy = confirming?.kind === 'remove' ? copy.confirmRemove : copy.confirmLock;

  const dialogs = (
    <>
      <RenameStaffDialog member={renaming} onClose={() => setRenaming(null)} />
      <ConfirmDialog
        isOpen={confirming !== null}
        onOpenChange={isOpen => !isOpen && setConfirming(null)}
        title={confirming ? confirmCopy.title(confirming.member.full_name) : ''}
        description={confirmCopy.description}
        actionLabel={confirmCopy.action}
        onConfirm={confirm}
        isLoading={remove.isPending || lock.isPending}
      />
    </>
  );

  return {run, dialogs};
}
