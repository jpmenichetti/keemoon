// Validates a post-sign-in return path: same-origin relative paths only.
export function oauthReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  // A fixed parsing origin keeps route search validation safe during SSR.
  const origin = "https://app.invalid";
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || target.pathname.startsWith("//")) return "/";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/";
  }
}

export function oauthSignInRedirectUri(origin: string, value: unknown): string {
  const returnPath = oauthReturnPath(value);
  // Visible during SSR too: don't render the marketing page while tokens are restored.
  const callback = `${origin}/?auth_return=1`;
  return returnPath === "/" ? callback : `${callback}&next=${encodeURIComponent(returnPath)}`;
}

export function createOAuthReturnHandler(
  readPath: () => unknown,
  clearPath: () => void,
  navigate: (path: string) => void,
): () => void {
  let handled = false;
  return () => {
    // getSession and SIGNED_IN can both fire; never let the second send the user Home.
    if (handled) return;
    handled = true;
    const returnPath = oauthReturnPath(readPath());
    clearPath();
    navigate(returnPath);
  };
}
