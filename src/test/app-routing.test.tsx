import { QueryClient } from "@tanstack/react-query";
import { createRouter, defaultParseSearch, isRedirect, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as indexRoute } from "@/routes/index";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("recognizes the numeric OAuth callback marker parsed from the URL", () => {
    const validate = indexRoute.options.validateSearch as (search: Record<string, unknown>) => { auth_return?: boolean };
    expect(validate(defaultParseSearch("?auth_return=1")).auth_return).toBe(true);
    expect(validate({ auth_return: "1" }).auth_return).toBe(true);
    expect(validate({}).auth_return).toBeUndefined();
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("hands an OAuth reconnect authorization id to the consent page", () => {
    const beforeLoad = indexRoute.options.beforeLoad as unknown as (args: {
      search: { authorization_id: string };
    }) => unknown;
    let thrown: unknown;
    try {
      beforeLoad({ search: { authorization_id: "reconnect-123" } });
    } catch (error) {
      thrown = error;
    }

    expect(isRedirect(thrown)).toBe(true);
    if (isRedirect(thrown)) {
      expect(thrown.options.to).toBe("/.lovable/oauth/consent");
      expect(thrown.options.search).toEqual({ authorization_id: "reconnect-123" });
      expect(thrown.options.replace).toBe(true);
    }
  });
});
