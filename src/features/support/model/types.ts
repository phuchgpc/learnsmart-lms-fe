/** Proposed `GET /me/contacts/`: who a learner asks for help, one row per group they are in. */
export type SupportContact = {
  group: {id: string; name: string};
  /** The group's admin; null while the group has none. */
  admin: {full_name: string; email: string} | null;
};
