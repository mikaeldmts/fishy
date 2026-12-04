import React from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

/** Web2 build: farms are tied to a username/password account, not a wallet. */
export const TransferAccount: React.FC<any> = () => {
  const { t } = useAppTranslation();

  return <div className="p-2 text-xs">{t("web2.unavailable")}</div>;
};

export const TransferAccountWrapper: React.FC<any> = (props) => (
  <TransferAccount {...props} />
);
