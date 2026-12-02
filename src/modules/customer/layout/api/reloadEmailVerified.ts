import { auth } from "@/services/firebase";
import type { Nullable } from "@/types";

// Firebase does not notify when the email is verified in another tab, so the
// banner reloads the user when the tab is shown again (review of #109).
// Returns null when nobody is signed in.
export const reloadEmailVerified = async (): Promise<Nullable<boolean>> => {
  const { currentUser } = auth;
  if (!currentUser) return null;
  await currentUser.reload();
  return currentUser.emailVerified;
};
