import type { ReactElement } from "react";
import { Outlet, useParams } from "react-router";
import { SESSION_STATUS, useSession } from "@/modules/auth";
import { useBusinessPublicProfileBySlugQuery } from "@/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery";

import { ServiceSelectionDraftContext } from "../context/ServiceSelectionDraftContext";
import { useBookingServiceDraftState } from "../hooks/useBookingServiceDraftState";
const DraftProvider = (): ReactElement => {
  const value = useBookingServiceDraftState();
  return (
    <ServiceSelectionDraftContext.Provider value={value}>
      <Outlet />
    </ServiceSelectionDraftContext.Provider>
  );
};
/** Mounted below RequireRole; changing user or business discards all progress. */
export const BookingServiceDraftScope = (): ReactElement => {
  const session = useSession();
  const { businessSlug = "" } = useParams();
  const business = useBusinessPublicProfileBySlugQuery(businessSlug, {
    refetchOnMount: false,
  }).data;
  const key = JSON.stringify([
    business?.id,
    business?.status,
    businessSlug,
    session.status,
    session.status === SESSION_STATUS.SIGNED_IN ? session.userId : null,
  ]);
  return <DraftProvider key={key} />;
};
