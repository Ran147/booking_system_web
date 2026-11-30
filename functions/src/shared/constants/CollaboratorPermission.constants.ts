export const COLLABORATOR_PERMISSION = Object.freeze({
  MANAGE_BOOKINGS: "manage_bookings",
  MANAGE_CUSTOMERS: "manage_customers",
  MANAGE_SCHEDULE_BLOCKS: "manage_schedule_blocks",
  MANAGE_SERVICES: "manage_services",
  VIEW_REPORTS: "view_reports",
});

export type CollaboratorPermission =
  (typeof COLLABORATOR_PERMISSION)[keyof typeof COLLABORATOR_PERMISSION];
