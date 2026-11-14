import { useT } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { fetchInvites, addInvite, removeInvite } from "@/lib/api";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGate } from "./route";

export const Route = createFileRoute("/_authenticated/invites")({
  head: () => ({ meta: [{ title: "Invites · Learning Agent" }, { name: "description", content: "Manage who can use Learning Agent." }, { property: "og:title", content: "Invites · Learning Agent" }, { property: "og:description", content: "Manage who can use Learning Agent." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: InvitesPage,
});

function InvitesPage() {
  const { t, label, errorMessage } = useT();
  const gate = useGate();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["invites"], queryFn: fetchInvites, enabled: !!gate.data?.isOwner });
  const [email, setEmail] = useState("");
  if (!gate.data?.isOwner) return <PageTitle title={t("Invites")}>{t("Only the owner can manage invites.")}</PageTitle>;

  const run = async (fn: () => Promise<void>, msg: string) => {
    try { await fn(); toast.success(msg); qc.invalidateQueries({ queryKey: ["invites"] }); } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <div>
      <PageTitle title={t("Invites")}>{t("People on this list can sign in with Google.")}</PageTitle>
      <form className="mb-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (email.includes("@")) run(async () => { await addInvite(email); setEmail(""); }, t("Invite added")); }}>
        <Input type="email" placeholder="name@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-card" />
        <Button type="submit">{t("Add")}</Button>
      </form>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
        {(q.data ?? []).map((i) => (
          <li key={i.id} className="flex items-center gap-3 p-4">
            <span className="flex-1 truncate">{i.email}</span>
            {i.email === gate.data?.email.toLowerCase() ? (
              <span className="text-xs text-muted-foreground">{t("you")}</span>
            ) : (
              <Button size="icon" variant="ghost" aria-label={`${t("Remove")} ${i.email}`} onClick={() => run(() => removeInvite(i.id), t("Removed"))}><X /></Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
