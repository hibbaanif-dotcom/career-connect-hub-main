import { createFileRoute, useNavigate, Navigate } from "@tanstack/react-router";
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
import { Checkbox } from "@/components/ui/checkbox";
import { HELP_OPTIONS } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding/seeker")({
  component: SeekerOnboarding,
});

function SeekerOnboarding() {
  const { user, profile, seekerProfile, loading, refresh } = useAuth();
  const navigate = useNavigate();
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
    if (profile) {
      setForm((f) => ({
        ...f,
        full_name: profile.full_name ?? "",
        location: profile.location ?? "",
        linkedin_url: profile.linkedin_url ?? "",
      }));
    }
    if (seekerProfile) {
      setForm((f) => ({
        ...f,
        university: seekerProfile.university ?? "",
        degree: seekerProfile.degree ?? "",
        graduation_year: seekerProfile.graduation_year?.toString() ?? "",
        target_role: seekerProfile.target_role ?? "",
        target_industry: seekerProfile.target_industry ?? "",
        skills: (seekerProfile.skills ?? []).join(", "),
        cv_url: seekerProfile.cv_url ?? "",
        help_needed: seekerProfile.help_needed ?? [],
      }));
    }
  }, [profile, seekerProfile]);

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" />;
  if (!profile) return <Navigate to="/onboarding/role" />;
  if (profile.user_type !== "seeker") return <Navigate to="/dashboard" />;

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

    const skillsArr = form.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      profile_id: profile.id,
      university: form.university.trim() || null,
      degree: form.degree.trim() || null,
      graduation_year: form.graduation_year ? parseInt(form.graduation_year, 10) : null,
      target_role: form.target_role.trim(),
      target_industry: form.target_industry.trim(),
      skills: skillsArr,
      cv_url: form.cv_url.trim() || null,
      help_needed: form.help_needed,
      profile_complete: true,
    };
    const { error: spErr } = await supabase
      .from("seeker_profiles")
      .upsert(payload, { onConflict: "profile_id" });
    setSaving(false);
    if (spErr) return toast.error(spErr.message);
    toast.success("Profile saved");
    await refresh();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Create your seeker profile</h1>
        <p className="mt-1 text-muted-foreground">Tell helpers what you’re working toward.</p>
        <Card className="mt-8 p-6 shadow-[var(--shadow-soft)]">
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
// Textarea unused but kept available if desired
void Textarea;
