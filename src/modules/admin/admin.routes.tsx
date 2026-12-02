import type { RouteObject } from "react-router";
import { RequireRole } from "@/modules/auth";
import { ROUTE_PATH } from "@/shared/constants";
import { USER_ROLE } from "@/shared/domain";
import { AdminLayout } from "./layout/AdminLayout";

const loadAdminDashboardPage = async (): Promise<
  Pick<RouteObject, "Component">
> => {
  const { AdminDashboardPage } = await import("./features/dashboard");
  return { Component: AdminDashboardPage };
};

export const adminRoutes: RouteObject[] = [
  {
    children: [
      {
        children: [
          {
            index: true,
            lazy: loadAdminDashboardPage,
          },
          {
            lazy: loadAdminDashboardPage,
            path: ROUTE_PATH.ADMIN.DASHBOARD,
          },
          {
            lazy: async (): Promise<Pick<RouteObject, "Component">> => {
              const { AuditLogPage } =
                await import("./features/audit-log/AuditLogPage");
              return { Component: AuditLogPage };
            },
            path: ROUTE_PATH.ADMIN.AUDIT_LOG,
          },
          {
            lazy: async (): Promise<Pick<RouteObject, "Component">> => {
              const { SupportTicketsPage } =
                await import("./features/support-tickets/SupportTicketsPage");
              return { Component: SupportTicketsPage };
            },
            path: ROUTE_PATH.ADMIN.SUPPORT_TICKETS,
          },
        ],
        element: <AdminLayout />,
      },
    ],
    element: <RequireRole allowedRoles={[USER_ROLE.SUPER_ADMIN]} />,
    path: ROUTE_PATH.ADMIN.ROOT,
  },
];
