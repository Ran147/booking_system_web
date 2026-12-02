import { useContext, useRef } from "react";
import {
  generatePath,
  useLocation,
  useNavigate,
  useNavigationType,
  useParams,
  useSearchParams,
} from "react-router";
import { z } from "zod";
import { ROUTE_PATH, STRING } from "@/constants";
import { BUSINESS_STATUS } from "@/domain";
import { SESSION_STATUS, useSession } from "@/modules/auth";
import { AVAILABILITY_SEARCH_PARAM } from "@/modules/customer/features/availability";
import { useBusinessPublicProfileBySlugQuery } from "@/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery";
import { SERVICE_SELECTION_ROUTE } from "../constants";
import { ServiceSelectionDraftContext } from "../context/ServiceSelectionDraftContext";
import type { ServiceSelectionStepProps } from "../models";

const returnStateSchema = z.object({
  serviceSelectionReturn: z.object({
    serviceId: z.string(),
    search: z.string(),
  }),
});
/** Connect the recovered step to the real routes; no collaborator selection is implemented here. */
export const useServiceSelectionRouteViewModel = (): {
  readonly isLoading: boolean;
  readonly step: ServiceSelectionStepProps;
} => {
  const { businessSlug = STRING.EMPTY } = useParams();
  const [search] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const session = useSession();
  const context = useContext(ServiceSelectionDraftContext);
  const invalidatedReturn = useRef(false);
  const businessQuery = useBusinessPublicProfileBySlugQuery(businessSlug, {
    refetchOnMount: false,
  });
  const business = businessQuery.data;
  const requestedId =
    search.get(SERVICE_SELECTION_ROUTE.SERVICE_ID) ?? STRING.EMPTY;
  const ownsDraft = Boolean(
    context?.draft &&
    context.draft.businessId === business?.id &&
    session.status === SESSION_STATUS.SIGNED_IN &&
    context.draft.userId === session.userId,
  );
  const initialSelection =
    ownsDraft &&
    (!requestedId || navigationType === SERVICE_SELECTION_ROUTE.NAVIGATION_POP)
      ? context?.draft
      : null;
  return {
    isLoading: businessQuery.isPending,
    step: {
      businessId: business?.id ?? STRING.EMPTY,
      businessStatus: business?.status ?? BUSINESS_STATUS.INACTIVE,
      currency: business?.currency ?? null,
      initialSelection,
      initialCursors: initialSelection ? context?.cursors : [],
      onCursorStackChange: context?.setCursors,
      initialServiceId: requestedId,
      onSelectionChange: (draft): void => {
        const returned = returnStateSchema.safeParse(location.state);
        if (
          returned.success &&
          draft?.serviceId !== returned.data.serviceSelectionReturn.serviceId
        )
          invalidatedReturn.current = true;
        context?.setDraft(draft);
      },
      onSelectionValidated: (serviceId): void => {
        if (!business || session.status !== SESSION_STATUS.SIGNED_IN) return;
        const returned = returnStateSchema.safeParse(location.state);
        const parameters = new URLSearchParams();
        if (
          !invalidatedReturn.current &&
          ownsDraft &&
          context?.draft?.serviceId === serviceId &&
          returned.success &&
          returned.data.serviceSelectionReturn.serviceId === serviceId
        ) {
          const previous = new URLSearchParams(
            returned.data.serviceSelectionReturn.search,
          );
          for (const key of [
            AVAILABILITY_SEARCH_PARAM.COLLABORATOR_ID,
            AVAILABILITY_SEARCH_PARAM.DATE,
          ]) {
            const value = previous.get(key);
            if (value) parameters.set(key, value);
          }
        }
        context?.setDraft({
          businessId: business.id,
          serviceId,
          userId: session.userId,
        });
        const destination = generatePath(
          ROUTE_PATH.CUSTOMER.ROOT + "/" + ROUTE_PATH.CUSTOMER.BOOK_SERVICE,
          { businessSlug, serviceId },
        );
        void navigate(
          parameters.size
            ? destination + "?" + parameters.toString()
            : destination,
        );
      },
    },
  };
};
