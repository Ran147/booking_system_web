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
        ],
        element: <AdminLayout />,
      },
    ],
    element: <RequireRole allowedRoles={[USER_ROLE.SUPER_ADMIN]} />,
    path: ROUTE_PATH.ADMIN.ROOT,
  },
];
