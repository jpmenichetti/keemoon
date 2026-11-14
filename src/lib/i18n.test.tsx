import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider, LanguageSwitcher, useT } from "./i18n";

const mocks = vi.hoisted(() => ({ settings: vi.fn(), save: vi.fn(), user: vi.fn() }));
vi.mock("@/lib/api", () => ({ fetchSettings: mocks.settings, saveSettings: mocks.save }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getUser: mocks.user,
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
}, rpc: async () => ({ data: true }) } }));

function Probe() { const { language } = useT(); return <><output data-testid="language">{language}</output><LanguageSwitcher /></>; }
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({ data: { user: { id: "test-user" } } });
  mocks.save.mockResolvedValue(undefined);
});
afterEach(cleanup);
describe("account UI language", () => {
  it("saves the language currently in use on first login", async () => {
    localStorage.setItem("learning-agent-ui-language", "es");
    mocks.settings.mockResolvedValue(null);
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ ui_language: "es" }));
  });
  it("uses the saved account language instead of the local choice", async () => {
    localStorage.setItem("learning-agent-ui-language", "es");
    mocks.settings.mockResolvedValue({ ui_language: "en" });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(localStorage.getItem("learning-agent-ui-language")).toBe("en"));
    expect(screen.getByTestId("language").textContent).toBe("en");
  });
  it("saves switcher changes to both local storage and account settings", async () => {
    mocks.settings.mockResolvedValue({ ui_language: "en" });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(mocks.settings).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ ui_language: "es" }));
    expect(localStorage.getItem("learning-agent-ui-language")).toBe("es");
  });
});