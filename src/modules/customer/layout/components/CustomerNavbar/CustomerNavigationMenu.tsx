import { Menu, X } from "lucide-react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Button, Drawer } from "@/components/common";
import { I18N_NAMESPACE } from "@/constants";
import { useCustomerNavigationMenuViewModel } from "@/modules/customer/layout/hooks/useCustomerNavigationMenuViewModel";
import type { CustomerNavigationMenuProps } from "@/modules/customer/layout/models/CustomerNavigationMenu.model";

export const CustomerNavigationMenu = ({
  children,
}: CustomerNavigationMenuProps): ReactElement => {
  const { t } = useTranslation(I18N_NAMESPACE.CUSTOMER);
  const {
    isOpen,
    menuId,
    triggerReference,
    closeReference,
    panelReference,
    closeMenu,
    openMenu,
  } = useCustomerNavigationMenuViewModel();

  return (
    <>
      <Button
        aria-controls={menuId}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t("layout.navbar.mobileMenuAction")}
        className="md:hidden"
        onClick={openMenu}
        ref={triggerReference}
        variant="outline"
      >
        <Menu aria-hidden="true" className="size-5" />
        {t("layout.navbar.menuTitle")}
      </Button>
      <Drawer
        ariaLabel={t("layout.navbar.menuTitle")}
        className="max-w-sm"
        isOpen={isOpen}
        onClose={closeMenu}
      >
        <div
          className="flex h-full flex-col gap-4 overflow-y-auto p-6"
          id={menuId}
          ref={panelReference}
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">
              {t("layout.navbar.menuTitle")}
            </h2>
            <Button
              aria-label={t("layout.navbar.closeMenuAction")}
              onClick={closeMenu}
              ref={closeReference}
              variant="ghost"
            >
              <X aria-hidden="true" className="size-5" />
            </Button>
          </div>
          {children(closeMenu)}
        </div>
      </Drawer>
    </>
  );
};
