import {content} from '@/content/vi';

export interface LearnerIdentity {
  email: string;
  /** The person's ID at their company, if they have one. */
  eid?: string | null;
}

/**
 * The line under a learner's name: employee code (when there is one), then email —
 * "Mã NV XYZ-1001 · an.nguyen@example.com".
 */
export function learnerContact({email, eid}: LearnerIdentity): string {
  return eid ? `${content.common.employeeCode.short(eid)} · ${email}` : email;
}
