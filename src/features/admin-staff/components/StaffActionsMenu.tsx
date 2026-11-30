import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {availableStaffActions, STAFF_ACTIONS, type StaffAction} from '../config/staffActions';
import type {StaffMember} from '../model/types';

export interface StaffActionsMenuProps {
  member: StaffMember;
  onAction: (action: StaffAction, member: StaffMember) => void;
  /** The member's page: "edit" becomes a link to it. Omit to leave "edit" out. */
  editHref?: string;
}

/** "…" menu of the actions this member allows. */
export function StaffActionsMenu({member, onAction, editHref}: StaffActionsMenuProps) {
  const actions = availableStaffActions(member, editHref ? [] : ['edit']);
  return (
    <MoreMenu
      label={content.staff.rowActions(member.full_name)}
      alignment="end"
      items={actions.map(action => ({
        id: action,
        label: STAFF_ACTIONS[action].label,
        icon: <AppIcon icon={STAFF_ACTIONS[action].icon} />,
        variant: STAFF_ACTIONS[action].isDestructive ? 'destructive' : undefined,
        ...(action === 'edit' ? {href: editHref} : {onClick: () => onAction(action, member)}),
      }))}
    />
  );
}
