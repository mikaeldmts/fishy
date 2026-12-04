import React from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

/** Web2 build: linking a crypto wallet does not exist. */
export const LinkWallet: React.FC<any> = () => {
  const { t } = useAppTranslation();

  return <div className="p-2 text-xs">{t("web2.unavailable")}</div>;
};
