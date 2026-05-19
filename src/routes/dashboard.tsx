import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { useAuth, isProfileComplete } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { HelperCard } from "@/components/HelperCard";
import { calcMatchScoreWithLocation } from "@/lib/match-score";
import {
  AVAILABILITY_OPTIONS,
  type HelperWithProfile,
  type RequestRow,
  type RequestWithHelper,
  type RequestWithSeeker,
} from "@/lib/types";
import { toast } from "sonner";
import { Inbox, Send } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user, profile, seekerProfile, helperProfile, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" />;
  if (!profile) return <Navigate to="/onboarding/role" />;
  if (!isProfileComplete(profile, seekerProfile, helperProfile)) {
    return (
      <Navigate to={profile.user_type === "seeker" ? "/onboarding/seeker" : "/onboarding/helper"} />
    );
  }
  return profile.user_type === "seeker" ? <SeekerDashboard /> : <HelperDashboard />;
}

function SeekerDashboard() {
  const { profile, seekerProfile } = useAuth();
  const [helpers, setHelpers] = useState<HelperWithProfile[]>([]);
  const [requests, setRequests] = useState<RequestWithHelper[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!seekerProfile) return;
    let cancel = false;
    (async () => {
      const [hRes, rRes] = await Promise.all([
        supabase.from("helper_browse_profiles").select("*").eq("availability_status", "Available"),
        supabase
          .from("requests")
          .select("*")
          .eq("seeker_profile_id", seekerProfile.id)
          .order("created_at", { ascending: false }),
      ]);
      if (cancel) return;
      if (hRes.error || rRes.error) {
        setErr(hRes.error?.message ?? rRes.error?.message ?? "Failed to load dashboard");
      } else {
        const requestRows = (rRes.data ?? []) as RequestRow[];
        const helperIds = Array.from(new Set(requestRows.map((r) => r.helper_profile_id)));
        const helperMap = new Map<string, HelperWithProfile>();

        if (helperIds.length > 0) {
          const { data: requestHelpers, error: requestHelpersError } = await supabase
            .from("helper_browse_profiles")
            .select("*")
            .in("helper_profile_id", helperIds);
          if (cancel) return;
          if (requestHelpersError) {
            setErr(requestHelpersError.message);
            setLoading(false);
            return;
          }
          (requestHelpers ?? []).forEach((h) =>
            helperMap.set(h.helper_profile_id, h as HelperWithProfile),
          );
        }

        setHelpers((hRes.data ?? []) as unknown as HelperWithProfile[]);
        setRequests(
          requestRows.map((r) => ({ ...r, helper: helperMap.get(r.helper_profile_id) ?? null })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [seekerProfile]);

  const top3 = [...helpers]
    .map((h) => ({ h, score: calcMatchScoreWithLocation(seekerProfile, profile?.location, h) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-1 text-muted-foreground">
              Track your career help requests and discover new helpers.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/profile">Edit profile</Link>
            </Button>
            <Button asChild>
              <Link to="/helpers">Browse helpers</Link>
            </Button>
          </div>
        </header>

        <Card className="flex flex-wrap items-center justify-between gap-3 p-5 shadow-[var(--shadow-soft)]">
          <div>
            <p className="text-sm font-semibold">Profile status</p>
            <p className="text-sm text-muted-foreground">
              Your seeker profile is complete and visible-ready for sending requests.
            </p>
          </div>
          <Badge className="bg-success/15 text-success border border-success/30">Complete</Badge>
        </Card>

        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">Recommended helpers</h2>
          {loading ? (
            <LoadingState label="Loading recommendations…" />
          ) : err ? (
            <EmptyState title="Something went wrong. Please try again." />
          ) : top3.length === 0 ? (
            <EmptyState
              title="No helpers available yet"
              description="Once helpers join CareerBridge, your best matches will appear here."
              action={
                <Button asChild variant="outline">
                  <Link to="/helpers">Browse helpers</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {top3.map(({ h, score }) => (
                <HelperCard key={h.helper_profile_id} helper={h} canRequest matchScore={score} />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">Your sent requests</h2>
          {loading ? (
            <LoadingState />
          ) : err ? (
            <EmptyState title="Something went wrong. Please try again." />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<Send className="h-8 w-8" />}
              title="You haven’t sent any requests yet"
              description="Browse helpers to send your first structured request."
              action={
                <Button asChild>
                  <Link to="/helpers">Browse helpers</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3">
              {requests.map((r) => (
                <Card
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 shadow-[var(--shadow-soft)]"
                >
                  <div>
                    <p className="font-medium">
                      {r.helper?.full_name ?? "Helper"}
                      {r.helper?.company ? ` · ${r.helper.company}` : ""}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {r.request_type}
                      {r.target_role ? ` · ${r.target_role}` : ""} ·{" "}
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function HelperDashboard() {
  const { profile, helperProfile, refresh } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestWithSeeker[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [limit, setLimit] = useState(helperProfile?.weekly_request_limit ?? 3);

  useEffect(() => {
    if (!helperProfile) return;
    let cancel = false;
    (async () => {
      const { data, error } = await supabase
        .from("requests")
        .select(
          "*, seeker_profiles(id, profile_id, university, degree, graduation_year, target_role, target_industry, skills, help_needed, cv_url, profile_complete, created_at, updated_at, profiles(id, full_name, location, linkedin_url, user_type))",
        )
        .eq("helper_profile_id", helperProfile.id)
        .order("created_at", { ascending: false });
      if (cancel) return;
      if (error) setErr(error.message);
      else setRequests((data ?? []) as RequestWithSeeker[]);
      setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [helperProfile]);

  const updateAvailability = async (status: string) => {
    if (!helperProfile) return;
    const { error } = await supabase
      .from("helper_profiles")
      .update({ availability_status: status })
      .eq("id", helperProfile.id);
    if (error) return toast.error(error.message);
    toast.success("Availability updated");
    await refresh();
  };

  const updateLimit = async () => {
    if (!helperProfile) return;
    if (limit < 1) return toast.error("Limit must be ≥ 1");
    const { error } = await supabase
      .from("helper_profiles")
      .update({ weekly_request_limit: limit })
      .eq("id", helperProfile.id);
    if (error) return toast.error(error.message);
    toast.success("Limit updated");
    await refresh();
  };

  const setStatus = async (id: string, status: RequestRow["status"]) => {
    const { data, error } = await supabase.rpc("update_request_status", {
      p_request_id: id,
      p_status: status,
    });
    if (error) return toast.error(error.message);
    setRequests((rs) =>
      rs.map((r) => (r.id === id ? { ...r, status: data.status, updated_at: data.updated_at } : r)),
    );
    toast.success(`Marked ${status}`);
  };

  if (!helperProfile) return <LoadingState />;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Helper dashboard</h1>
            <p className="mt-1 text-muted-foreground">
              Manage incoming requests on your own terms.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate({ to: "/profile" })}>
              Edit profile
            </Button>
            <Button variant="outline" onClick={() => navigate({ to: "/helpers" })}>
              Browse helpers
            </Button>
          </div>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5 shadow-[var(--shadow-soft)]">
            <p className="text-sm font-semibold">Availability</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You decide when to receive requests.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Select value={helperProfile.availability_status} onValueChange={updateAvailability}>
                <SelectTrigger className="w-56">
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
            </div>
          </Card>
          <Card className="p-5 shadow-[var(--shadow-soft)]">
            <p className="text-sm font-semibold">Weekly request limit</p>
            <p className="mt-1 text-sm text-muted-foreground">Soft cap shown to seekers.</p>
            <div className="mt-3 flex items-center gap-2">
              <Input
                type="number"
                min={1}
                className="w-24"
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value || "1", 10))}
              />
              <Button onClick={updateLimit}>Save</Button>
            </div>
          </Card>
        </div>

        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">Incoming requests</h2>
          {loading ? (
            <LoadingState />
          ) : err ? (
            <EmptyState title="Something went wrong. Please try again." />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-8 w-8" />}
              title="No incoming requests yet"
              description="When seekers request your help, they’ll appear here."
            />
          ) : (
            <div className="grid gap-3">
              {requests.map((r) => (
                <Card key={r.id} className="flex flex-col gap-3 p-5 shadow-[var(--shadow-soft)]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {r.seeker_profiles?.profiles?.full_name ?? "Seeker"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {r.request_type}
                        {r.target_role ? ` · ${r.target_role}` : ""}
                        {r.target_company ? ` @ ${r.target_company}` : ""} ·{" "}
                        {new Date(r.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  {r.message && (
                    <p className="rounded-md bg-muted/50 p-3 text-sm text-foreground/80">
                      {r.message}
                    </p>
                  )}
                  {r.specific_help && (
                    <p className="text-sm">
                      <span className="font-medium">Specific help:</span>{" "}
                      <span className="text-muted-foreground">{r.specific_help}</span>
                    </p>
                  )}
                  {r.cv_link && (
                    <a
                      href={r.cv_link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-primary underline"
                    >
                      View CV
                    </a>
                  )}
                  {r.status === "pending" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" onClick={() => setStatus(r.id, "accepted")}>
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStatus(r.id, "rejected")}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                  {r.status === "accepted" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStatus(r.id, "completed")}
                      >
                        Mark completed
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
