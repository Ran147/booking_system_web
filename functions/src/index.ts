// Cloud Functions entry point. Each domain folder (audit, auth, billing,
// bookings, exports, notifications) exports its functions from here as its
// spec is implemented.
export { completeCustomerSignUp } from "./auth/completeCustomerSignUp.js";
export { requestPasswordReset } from "./auth/requestPasswordReset.js";
export { verifyRecaptcha } from "./auth/verifyRecaptcha.js";
export { checkBusinessSlug } from "./billing/checkBusinessSlug.js";
export { completeSubscriberSignUp } from "./billing/completeSubscriberSignUp.js";
export { createBooking } from "./bookings/createBooking.js";
export { createSupportTicket } from "./supportTickets/createSupportTicket.js";
export { getAvailability } from "./bookings/getAvailability.js";
export { changeCustomerStatus } from "./customers/changeCustomerStatus.js";
export { createCustomer } from "./customers/createCustomer.js";
export { deleteCustomer } from "./customers/deleteCustomer.js";
export { updateCustomer } from "./customers/updateCustomer.js";
export { getPlatformMetrics } from "./dashboard/getPlatformMetrics.js";
export { getSubscriptionAlerts } from "./dashboard/getSubscriptionAlerts.js";
export { deleteService } from "./services/deleteService.js";
export { updateServiceCollaborators } from "./services/updateServiceCollaborators.js";
export { payPlanCheckout } from "./billing/payPlanCheckout.js";
export { sendContactMessage } from "./notifications/sendContactMessage.js";
export { replyToSupportTicket } from "./supportTickets/replyToSupportTicket.js";
export { resolveSupportTicket } from "./supportTickets/resolveSupportTicket.js";
export { validateSignUpLink } from "./billing/validateSignUpLink.js";
