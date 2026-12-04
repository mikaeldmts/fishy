import React from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

/** Web2 build: airdropping requires on-chain items. */
export const AirdropPlayer: React.FC<any> = () => {
  const { t } = useAppTranslation();

  return <div className="p-2 text-xs">{t("web2.unavailable")}</div>;
};
