import type { QueryKey } from "@tanstack/react-query";
import type { Nullable } from "@/types";

export const customerSignUpQueryKeys = {
  all: (): QueryKey => ["customer", "sign-up"] as const,
  invitation: (invitationToken: Nullable<string>): QueryKey =>
    [...customerSignUpQueryKeys.all(), "invitation", invitationToken] as const,
};
