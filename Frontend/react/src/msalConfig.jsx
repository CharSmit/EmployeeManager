import { LogLevel } from "@azure/msal-browser";

export const msalConfig = {
  auth: {
    clientId: "c64b4fe3-65f0-4f98-bb6b-54451ca6efd0",
    authority: "https://login.microsoftonline.com/a40e5e14-500d-4e6d-b1e5-f1a463310856",
    redirectUri: "http://localhost:5173",
  },
  cache: {
    cacheLocation: "sessionStorage",
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      logLevel: LogLevel.Info,
      loggerCallback: () => {},
    },
  },
};

export const loginRequest = {
  scopes: ["openid", "profile", "email"],
};