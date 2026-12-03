import { ShieldCheck } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Security of this admin panel." />
      <div className="grid max-w-2xl gap-6">
        <Card title="How this panel is protected">
          <ul className="space-y-3 text-[13px] text-ink-soft">
            {[
              "Only accounts with the super admin role can sign in; the app's normal accounts are refused.",
              "The super admin cannot sign in to the parent app and cannot reset its password by e-mail.",
              "Sessions end after 8 hours and only last while this tab is open.",
              "Failed sign-ins are limited per e-mail address and per network.",
              "Every admin sign-in and action is recorded on the server.",
              "Messages, documents, BSN and medical details of families are never shown here.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{t}</li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
