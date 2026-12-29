import { describe, expect, it } from "vitest";
import { createOAuthReturnHandler, oauthReturnPath, oauthSignInRedirectUri } from "./oauth-return-path";

describe("oauthReturnPath", () => {
  it("keeps the consent page with its authorization id", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc")).toBe("/.lovable/oauth/consent?authorization_id=abc");
  });
  it("rejects other sites", () => {
    expect(oauthReturnPath("https://evil.example/x")).toBe("/");
    expect(oauthReturnPath("//evil.example/x")).toBe("/");
    expect(oauthReturnPath("/\\evil.example/")).toBe("/");
    expect(oauthReturnPath(undefined)).toBe("/");
  });
});

describe("OAuth sign-in return", () => {
  it("carries the consent address through the Google redirect", () => {
    expect(oauthSignInRedirectUri(
      "https://keemoon.toolkas.cl",
      "/.lovable/oauth/consent?authorization_id=abc",
    )).toBe("https://keemoon.toolkas.cl/?auth_return=1&next=%2F.lovable%2Foauth%2Fconsent%3Fauthorization_id%3Dabc");
  });

  it("marks normal sign-in returns so the landing page can show loading immediately", () => {
    expect(oauthSignInRedirectUri("https://keemoon.toolkas.cl", undefined)).toBe("https://keemoon.toolkas.cl/?auth_return=1");
  });

  it("consumes duplicate sign-in signals only once", () => {
    const destinations: string[] = [];
    let stored = "/.lovable/oauth/consent?authorization_id=abc";
    const go = createOAuthReturnHandler(
      () => stored,
      () => { stored = ""; },
      (path) => destinations.push(path),
    );

    go();
    go();

    expect(destinations).toEqual(["/.lovable/oauth/consent?authorization_id=abc"]);
    expect(stored).toBe("");
  });
});
