export const FIRESTORE_COLLECTION = {
  AUDIT_LOG: "auditLog",
  BOOKINGS: "bookings",
  BUSINESS_SLUGS: "businessSlugs",
  BUSINESSES: "businesses",
  COLLABORATOR_INVITATIONS: "collaboratorInvitations",
  COLLABORATORS: "collaborators",
  CUSTOMER_INVITATIONS: "customerInvitations",
  CUSTOMER_PHONES: "customerPhones",
  CUSTOMERS: "customers",
  NOTES: "notes",
  NOTIFICATIONS: "notifications",
  PAYMENTS: "payments",
  PLAN_CHECKOUTS: "planCheckouts",
  PLANS: "plans",
  PLATFORM_SETTINGS: "platformSettings",
  SCHEDULE_BLOCKS: "scheduleBlocks",
  SERVICES: "services",
  SUBSCRIPTION: "subscription",
  SUPPORT_TICKETS: "supportTickets",
  USERS: "users",
} as const;

export type FirestoreCollection =
  (typeof FIRESTORE_COLLECTION)[keyof typeof FIRESTORE_COLLECTION];
