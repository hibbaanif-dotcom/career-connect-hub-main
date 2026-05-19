import { createFileRoute, Navigate } from "@tanstack/react-router";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  HELP_OPTIONS,
  AVAILABILITY_OPTIONS,
  type Profile,
  type SeekerProfile,
  type HelperProfile,
} from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user, profile, seekerProfile, helperProfile, loading, refresh } = useAuth();

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" />;
  if (!profile) return <Navigate to="/onboarding/role" />;

  const complete =
    profile.user_type === "seeker"
      ? !!seekerProfile?.profile_complete
      : !!helperProfile?.profile_complete;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit profile</h1>
            <p className="mt-1 text-muted-foreground">
              Review your profile details and keep them current.
            </p>
          </div>
          <Badge
            className={complete ? "border border-success/30 bg-success/15 text-success" : ""}
            variant={complete ? "default" : "outline"}
          >
            {complete ? "Complete" : "Incomplete"}
          </Badge>
        </header>

        <Card className="grid gap-3 p-5 shadow-[var(--shadow-soft)] sm:grid-cols-2">
          <Summary label="Role" value={profile.user_type === "seeker" ? "Seeker" : "Helper"} />
          <Summary label="Email" value={profile.email} />
          <Summary label="Name" value={profile.full_name ?? "Not set"} />
          <Summary label="Location" value={profile.location ?? "Not set"} />
        </Card>

        {profile.user_type === "seeker" ? (
          <SeekerProfileForm profile={profile} seekerProfile={seekerProfile} refresh={refresh} />
        ) : (
          <HelperProfileForm profile={profile} helperProfile={helperProfile} refresh={refresh} />
        )}
      </div>
    </div>
  );
}

function SeekerProfileForm({
  profile,
  seekerProfile,
  refresh,
}: {
  profile: Profile;
  seekerProfile: SeekerProfile | null;
  refresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    full_name: "",
    location: "",
    linkedin_url: "",
    university: "",
    degree: "",
    graduation_year: "",
    target_role: "",
    target_industry: "",
    skills: "",
    cv_url: "",
    help_needed: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      full_name: profile.full_name ?? "",
      location: profile.location ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      university: seekerProfile?.university ?? "",
      degree: seekerProfile?.degree ?? "",
      graduation_year: seekerProfile?.graduation_year?.toString() ?? "",
      target_role: seekerProfile?.target_role ?? "",
      target_industry: seekerProfile?.target_industry ?? "",
      skills: (seekerProfile?.skills ?? []).join(", "),
      cv_url: seekerProfile?.cv_url ?? "",
      help_needed: seekerProfile?.help_needed ?? [],
    });
  }, [profile, seekerProfile]);

  const toggleHelp = (h: string) => {
    setForm((f) => ({
      ...f,
      help_needed: f.help_needed.includes(h)
        ? f.help_needed.filter((x) => x !== h)
        : [...f.help_needed, h],
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) return toast.error("Full name is required");
    if (!form.location.trim()) return toast.error("Location is required");
    if (!form.target_role.trim()) return toast.error("Target role is required");
    if (!form.target_industry.trim()) return toast.error("Target industry is required");
    if (form.help_needed.length === 0) return toast.error("Choose at least one help type");

    setSaving(true);
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name.trim(),
        location: form.location.trim(),
        linkedin_url: form.linkedin_url.trim() || null,
      })
      .eq("id", profile.id);
    if (profileError) {
      setSaving(false);
      return toast.error(profileError.message);
    }

    const { error: seekerError } = await supabase.from("seeker_profiles").upsert(
      {
        profile_id: profile.id,
        university: form.university.trim() || null,
        degree: form.degree.trim() || null,
        graduation_year: form.graduation_year ? parseInt(form.graduation_year, 10) : null,
        target_role: form.target_role.trim(),
        target_industry: form.target_industry.trim(),
        skills: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        cv_url: form.cv_url.trim() || null,
        help_needed: form.help_needed,
        profile_complete: true,
      },
      { onConflict: "profile_id" },
    );

    setSaving(false);
    if (seekerError) return toast.error(seekerError.message);
    await refresh();
    toast.success("Profile updated");
  };

  return (
    <Card className="p-6 shadow-[var(--shadow-soft)]">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name *" full>
          <Input
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </Field>
        <Field label="Location *">
          <Input
            placeholder="e.g. Dubai, UAE"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </Field>
        <Field label="LinkedIn URL">
          <Input
            value={form.linkedin_url}
            onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
          />
        </Field>
        <Field label="University">
          <Input
            value={form.university}
            onChange={(e) => setForm({ ...form, university: e.target.value })}
          />
        </Field>
        <Field label="Degree">
          <Input
            value={form.degree}
            onChange={(e) => setForm({ ...form, degree: e.target.value })}
          />
        </Field>
        <Field label="Graduation year">
          <Input
            type="number"
            value={form.graduation_year}
            onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
          />
        </Field>
        <Field label="Target role *">
          <Input
            value={form.target_role}
            onChange={(e) => setForm({ ...form, target_role: e.target.value })}
          />
        </Field>
        <Field label="Target industry *">
          <Input
            value={form.target_industry}
            onChange={(e) => setForm({ ...form, target_industry: e.target.value })}
          />
        </Field>
        <Field label="Skills (comma separated)" full>
          <Input
            placeholder="React, SQL, Python"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
          />
        </Field>
        <Field label="CV link" full>
          <Input
            placeholder="https://..."
            value={form.cv_url}
            onChange={(e) => setForm({ ...form, cv_url: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Label className="text-sm">Help needed *</Label>
          <div className="mt-2 flex flex-wrap gap-3">
            {HELP_OPTIONS.map((h) => (
              <label
                key={h}
                className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <Checkbox
                  checked={form.help_needed.includes(h)}
                  onCheckedChange={() => toggleHelp(h)}
                />
                {h}
              </label>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2 flex justify-end pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function HelperProfileForm({
  profile,
  helperProfile,
  refresh,
}: {
  profile: Profile;
  helperProfile: HelperProfile | null;
  refresh: () => Promise<void>;
}) {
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
    setForm({
      full_name: profile.full_name ?? "",
      location: profile.location ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      company: helperProfile?.company ?? "",
      job_title: helperProfile?.job_title ?? "",
      industry: helperProfile?.industry ?? "",
      weekly_request_limit: helperProfile?.weekly_request_limit ?? 3,
      availability_status:
        (helperProfile?.availability_status as (typeof AVAILABILITY_OPTIONS)[number]) ??
        "Available",
      help_offered: helperProfile?.help_offered ?? [],
    });
  }, [profile, helperProfile]);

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
    if (form.weekly_request_limit < 1) return toast.error("Weekly limit must be >= 1");

    setSaving(true);
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name.trim(),
        location: form.location.trim(),
        linkedin_url: form.linkedin_url.trim() || null,
      })
      .eq("id", profile.id);
    if (profileError) {
      setSaving(false);
      return toast.error(profileError.message);
    }

    const { error: helperError } = await supabase.from("helper_profiles").upsert(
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
    if (helperError) return toast.error(helperError.message);
    await refresh();
    toast.success("Profile updated");
  };

  return (
    <Card className="p-6 shadow-[var(--shadow-soft)]">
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
              setForm({ ...form, availability_status: v as (typeof AVAILABILITY_OPTIONS)[number] })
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
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm text-foreground">{value}</p>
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
