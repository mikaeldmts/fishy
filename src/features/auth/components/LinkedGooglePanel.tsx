import React from "react";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

/** Web2 build: social account linking is not part of the username/password flow. */
export const LinkedGooglePanel: React.FC<any> = () => {
  const { t } = useAppTranslation();

  return <div className="p-2 text-xs">{t("web2.unavailable")}</div>;
};
