import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/LoadingState";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HELP_OPTIONS, type HelperWithProfile } from "@/lib/types";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/request/$helperProfileId")({
  component: RequestPage,
});

function RequestPage() {
  const { helperProfileId } = useParams({ from: "/request/$helperProfileId" });
  const { user, profile, seekerProfile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [helper, setHelper] = useState<HelperWithProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    request_type: "" as "" | "CV review" | "Company insight" | "Referral consideration",
    target_role: "",
    target_company: "",
    interest_reason: "",
    specific_help: "",
    fit_reason: "",
    cv_link: "",
    message: "",
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    let cancel = false;
    (async () => {
      const { data } = await supabase
        .from("helper_browse_profiles")
        .select("*")
        .eq("helper_profile_id", helperProfileId)
        .maybeSingle();
      if (cancel) return;
      setHelper((data as unknown as HelperWithProfile) ?? null);
      setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [helperProfileId, user, authLoading, navigate]);

  if (authLoading || loading) return <LoadingState />;

  const wrap = (children: React.ReactNode) => (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">{children}</div>
    </div>
  );

  if (!helper || !helper.profile_complete) {
    return wrap(
      <EmptyMsg
        title="This helper profile is not available."
        body="The helper has not finished setting up their profile yet."
      />,
    );
  }
  if (profile?.user_type === "helper") {
    return wrap(
      <EmptyMsg
        title="Only seekers can send requests"
        body="Helpers can manage their incoming requests from the dashboard."
      />,
    );
  }
  if (!seekerProfile?.profile_complete) {
    return wrap(
      <EmptyMsg
        title="Complete your seeker profile first"
        body="A complete profile helps helpers respond to your request."
        action={
          <Button asChild>
            <Link to="/onboarding/seeker">Complete profile</Link>
          </Button>
        }
      />,
    );
  }
  if (helper.availability_status !== "Available") {
    return wrap(
      <EmptyMsg
        title="This helper profile is not available."
        body={`Status: ${helper.availability_status}.`}
      />,
    );
  }
  const offered = (helper.help_offered ?? []) as (typeof HELP_OPTIONS)[number][];
  if (offered.length === 0) {
    return wrap(
      <EmptyMsg
        title="This helper profile is not available."
        body="They have not selected any help types yet."
      />,
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.request_type) return toast.error("Choose a request type");
    if (!offered.includes(form.request_type))
      return toast.error("This helper does not offer that type of help.");
    if (!form.target_role.trim()) return toast.error("Target role is required");
    if (!form.specific_help.trim()) return toast.error("Specific help is required");
    if (!form.message.trim()) return toast.error("Message is required");
    setBusy(true);

    // Pre-check duplicate active request
    const { data: dup, error: dupErr } = await supabase
      .from("requests")
      .select("id")
      .eq("seeker_profile_id", seekerProfile.id)
      .eq("helper_profile_id", helper.helper_profile_id)
      .in("status", ["pending", "accepted"])
      .limit(1);
    if (dupErr) {
      setBusy(false);
      return toast.error(dupErr.message);
    }
    if ((dup ?? []).length > 0) {
      setBusy(false);
      return toast.error("You already have an active request with this helper.");
    }

    const { data: recentCount, error: countErr } = await supabase.rpc(
      "helper_recent_request_count",
      { p_helper_profile_id: helper.helper_profile_id },
    );
    if (countErr) {
      setBusy(false);
      return toast.error(countErr.message);
    }
    if ((recentCount ?? 0) >= helper.weekly_request_limit) {
      setBusy(false);
      return toast.error("This helper has reached their weekly request limit.");
    }

    const { error } = await supabase.from("requests").insert({
      seeker_profile_id: seekerProfile.id,
      helper_profile_id: helper.helper_profile_id,
      request_type: form.request_type,
      target_role: form.target_role.trim(),
      target_company: form.target_company.trim() || null,
      interest_reason: form.interest_reason.trim() || null,
      specific_help: form.specific_help.trim(),
      fit_reason: form.fit_reason.trim() || null,
      cv_link: form.cv_link.trim() || null,
      message: form.message.trim(),
    });
    setBusy(false);
    if (error) {
      // Map db trigger / unique-index errors to friendly messages
      const m = error.message || "";
      if (m.includes("requests_unique_active_per_pair") || m.toLowerCase().includes("duplicate")) {
        return toast.error("You already have an active request with this helper.");
      }
      return toast.error(m);
    }
    toast.success("Request sent");
    navigate({ to: "/dashboard" });
  };

  return wrap(
    <>
      <h1 className="text-3xl font-bold tracking-tight">Send a request</h1>
      <p className="mt-1 text-muted-foreground">
        To <span className="font-medium text-foreground">{helper.full_name}</span>
        {helper.job_title ? ` · ${helper.job_title}` : ""}
        {helper.company ? ` at ${helper.company}` : ""}
      </p>
      <Card className="mt-6 p-6 shadow-[var(--shadow-soft)]">
        <div className="mb-4 rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground">
          Referrals are not guaranteed and are always at the helper’s discretion. A strong request
          is specific, respectful, and relevant.
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Request type *" full>
            <Select
              value={form.request_type}
              onValueChange={(v) =>
                setForm({ ...form, request_type: v as typeof form.request_type })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {offered.map((h) => (
                  <SelectItem key={h} value={h}>
                    {h}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Target role *">
            <Input
              value={form.target_role}
              onChange={(e) => setForm({ ...form, target_role: e.target.value })}
            />
          </Field>
          <Field label="Target company">
            <Input
              value={form.target_company}
              onChange={(e) => setForm({ ...form, target_company: e.target.value })}
            />
          </Field>
          <Field label="Why are you interested in this company or industry?" full>
            <Textarea
              rows={3}
              value={form.interest_reason}
              onChange={(e) => setForm({ ...form, interest_reason: e.target.value })}
            />
          </Field>
          <Field label="What specific help do you need? *" full>
            <Textarea
              rows={3}
              value={form.specific_help}
              onChange={(e) => setForm({ ...form, specific_help: e.target.value })}
            />
          </Field>
          <Field label="Why are you a good fit?" full>
            <Textarea
              rows={3}
              value={form.fit_reason}
              onChange={(e) => setForm({ ...form, fit_reason: e.target.value })}
            />
          </Field>
          <Field label="CV link" full>
            <Input
              placeholder="https://..."
              value={form.cv_link}
              onChange={(e) => setForm({ ...form, cv_link: e.target.value })}
            />
          </Field>
          <Field label="Message to helper *" full>
            <Textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send request"}
            </Button>
          </div>
        </form>
      </Card>
    </>,
  );
}

function Field({
  label,
  children,
  full,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}

function EmptyMsg({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center gap-3 p-10 text-center">
      <AlertTriangle className="h-8 w-8 text-warning" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{body}</p>
      {action}
    </Card>
  );
}
