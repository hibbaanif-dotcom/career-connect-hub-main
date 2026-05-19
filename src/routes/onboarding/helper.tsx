import { createFileRoute, useNavigate, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/LoadingState";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HELP_OPTIONS, AVAILABILITY_OPTIONS } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding/helper")({
  component: HelperOnboarding,
});

function HelperOnboarding() {
  const { user, profile, helperProfile, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    location: "",
    linkedin_url: "",
    company: "",
    job_title: "",
    industry: "",
    weekly_request_limit: 3,
    availability_status: "Available" as (typeof AVAILABILITY_OPTIONS)[number],
    help_offered: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile)
      setForm((f) => ({
        ...f,
        full_name: profile.full_name ?? "",
        location: profile.location ?? "",
        linkedin_url: profile.linkedin_url ?? "",
      }));
    if (helperProfile)
      setForm((f) => ({
        ...f,
        company: helperProfile.company ?? "",
        job_title: helperProfile.job_title ?? "",
        industry: helperProfile.industry ?? "",
        weekly_request_limit: helperProfile.weekly_request_limit ?? 3,
        availability_status:
          (helperProfile.availability_status as (typeof AVAILABILITY_OPTIONS)[number]) ??
          "Available",
        help_offered: helperProfile.help_offered ?? [],
      }));
  }, [profile, helperProfile]);

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" />;
  if (!profile) return <Navigate to="/onboarding/role" />;
  if (profile.user_type !== "helper") return <Navigate to="/dashboard" />;

  const toggleHelp = (h: string) => {
    setForm((f) => ({
      ...f,
      help_offered: f.help_offered.includes(h)
        ? f.help_offered.filter((x) => x !== h)
        : [...f.help_offered, h],
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) return toast.error("Full name is required");
    if (!form.company.trim()) return toast.error("Company is required");
    if (!form.job_title.trim()) return toast.error("Job title is required");
    if (!form.industry.trim()) return toast.error("Industry is required");
    if (!form.location.trim()) return toast.error("Location is required");
    if (form.help_offered.length === 0) return toast.error("Choose at least one help type");
    if (form.weekly_request_limit < 1) return toast.error("Weekly limit must be ≥ 1");

    setSaving(true);
    const { error: pErr } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name.trim(),
        location: form.location.trim(),
        linkedin_url: form.linkedin_url.trim() || null,
      })
      .eq("id", profile.id);
    if (pErr) {
      setSaving(false);
      return toast.error(pErr.message);
    }

    const { error: hErr } = await supabase.from("helper_profiles").upsert(
      {
        profile_id: profile.id,
        company: form.company.trim(),
        job_title: form.job_title.trim(),
        industry: form.industry.trim(),
        help_offered: form.help_offered,
        weekly_request_limit: form.weekly_request_limit,
        availability_status: form.availability_status,
        profile_complete: true,
      },
      { onConflict: "profile_id" },
    );
    setSaving(false);
    if (hErr) return toast.error(hErr.message);
    toast.success("Profile saved");
    await refresh();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Create your helper profile</h1>
        <p className="mt-1 text-muted-foreground">
          Choose what you’re happy to help with — you stay in control.
        </p>
        <Card className="mt-8 p-6 shadow-[var(--shadow-soft)]">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *" full>
              <Input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </Field>
            <Field label="Company *">
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </Field>
            <Field label="Job title *">
              <Input
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              />
            </Field>
            <Field label="Industry *">
              <Input
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
            </Field>
            <Field label="Location *">
              <Input
                placeholder="e.g. Abu Dhabi, UAE"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </Field>
            <Field label="LinkedIn URL" full>
              <Input
                value={form.linkedin_url}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
              />
            </Field>
            <Field label="Weekly request limit *">
              <Input
                type="number"
                min={1}
                value={form.weekly_request_limit}
                onChange={(e) =>
                  setForm({ ...form, weekly_request_limit: parseInt(e.target.value || "1", 10) })
                }
              />
            </Field>
            <Field label="Availability">
              <Select
                value={form.availability_status}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    availability_status: v as (typeof AVAILABILITY_OPTIONS)[number],
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABILITY_OPTIONS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Label className="text-sm">Help offered *</Label>
              <div className="mt-2 flex flex-wrap gap-3">
                {HELP_OPTIONS.map((h) => (
                  <label
                    key={h}
                    className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm"
                  >
                    <Checkbox
                      checked={form.help_offered.includes(h)}
                      onCheckedChange={() => toggleHelp(h)}
                    />
                    {h}
                  </label>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save & continue"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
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
