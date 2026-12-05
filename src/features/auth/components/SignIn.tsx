import React, { useContext, useState } from "react";

import { Context as AuthContext, useAuth } from "../lib/Provider";
import { ERRORS } from "lib/errors";

import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { Button } from "components/ui/Button";

const inputClassName =
  "w-full text-sm p-2 rounded-sm border-2 border-[#85714d] bg-[#f5e6c8] text-[#3d2b1f] outline-none focus:border-[#e4a445]";

const Login: React.FC<{ screen: "signin" | "signup" }> = ({ screen }) => {
  const { authService } = useContext(AuthContext);
  const { authState } = useAuth();
  const { t } = useAppTranslation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();

  const canSubmit = username.trim().length >= 3 && password.length >= 6;

  const errorCode = authState.context.errorCode;
  const serverError =
    errorCode === ERRORS.INVALID_CREDENTIALS
      ? t("login.invalidCredentials")
      : errorCode === ERRORS.USERNAME_TAKEN
        ? t("login.usernameTaken")
        : undefined;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);

    if (username.trim().length < 3) {
      setError(t("login.error.username"));
      return;
    }

    if (password.length < 6) {
      setError(t("login.error.password"));
      return;
    }

    authService.send("CONNECTED", {
      username: username.trim(),
      password,
    });
  };

  return (
    <form className="flex flex-col p-1" onSubmit={submit}>
      <p className="text-sm mb-2">
        {screen === "signin"
          ? t("login.title.signIn")
          : t("login.title.signUp")}
      </p>

      <label className="text-xs mb-1" htmlFor="login-username">
        {t("login.username")}
      </label>
      <input
        id="login-username"
        className={inputClassName}
        autoComplete="username"
        value={username}
        maxLength={20}
        onChange={(event) => setUsername(event.target.value)}
      />

      <label className="text-xs mb-1 mt-2" htmlFor="login-password">
        {t("login.password")}
      </label>
      <input
        id="login-password"
        className={inputClassName}
        type="password"
        autoComplete={screen === "signin" ? "current-password" : "new-password"}
        value={password}
        maxLength={72}
        onChange={(event) => setPassword(event.target.value)}
      />

      {(error || serverError) && (
        <p className="text-xs text-red-500 mt-2">{error ?? serverError}</p>
      )}

      <Button className="mt-3" type="submit" disabled={!canSubmit}>
        {screen === "signin"
          ? t("login.submit.signIn")
          : t("login.submit.signUp")}
      </Button>

      <div className="flex justify-between my-1 items-center mt-2">
        <button
          type="button"
          className="underline text-xs"
          onClick={() =>
            authService.send(screen === "signin" ? "SIGNUP" : "SIGN_IN")
          }
        >
          {screen === "signin"
            ? t("login.switchToSignUp")
            : t("login.switchToSignIn")}
        </button>
        <button
          type="button"
          className="underline text-xs"
          onClick={() => authService.send("BACK")}
        >
          {t("back")}
        </button>
      </div>
    </form>
  );
};

export const SignIn = () => <Login screen="signin" />;
export const SignUp = () => <Login screen="signup" />;
