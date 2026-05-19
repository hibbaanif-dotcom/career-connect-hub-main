import { createFileRoute, useNavigate, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import { LoadingState } from "@/components/LoadingState";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Users, Heart } from "lucide-react";

export const Route = createFileRoute("/onboarding/role")({
  component: RolePage,
});

function RolePage() {
  const { user, profile, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"seeker" | "helper" | null>(null);

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" />;
  if (profile) {
    return (
      <Navigate to={profile.user_type === "seeker" ? "/onboarding/seeker" : "/onboarding/helper"} />
    );
  }

  const choose = async (role: "seeker" | "helper") => {
    if (!user) return;
    setBusy(role);
    const { error } = await supabase.from("profiles").insert({
      auth_user_id: user.id,
      email: user.email ?? "",
      user_type: role,
    });
    if (error) {
      toast.error(error.message);
      setBusy(null);
      return;
    }
    await refresh();
    toast.success("Role saved");
    navigate({ to: role === "seeker" ? "/onboarding/seeker" : "/onboarding/helper" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h1 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">
          How do you want to use CareerBridge?
        </h1>
        <p className="mt-2 text-center text-muted-foreground">
          You can pick one role to start. Your account stays in this role for the MVP.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <RoleCard
            icon={<Users className="h-6 w-6" />}
            title="I am looking for help"
            description="Create a seeker profile, browse helpers, and send structured requests for CV reviews, company insights, or referral consideration."
            cta="Continue as seeker"
            loading={busy === "seeker"}
            disabled={busy !== null}
            onClick={() => choose("seeker")}
          />
          <RoleCard
            icon={<Heart className="h-6 w-6" />}
            title="I can help someone"
            description="Create a helper profile, choose what support you offer, and manage incoming requests on your own terms."
            cta="Continue as helper"
            loading={busy === "helper"}
            disabled={busy !== null}
            onClick={() => choose("helper")}
          />
        </div>
      </div>
    </div>
  );
}

function RoleCard({
  icon,
  title,
  description,
  cta,
  onClick,
  loading,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  cta: string;
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <Card className="flex flex-col gap-4 p-6 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-card)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
        {icon}
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
      <Button onClick={onClick} disabled={disabled} className="mt-2 w-fit">
        {loading ? "Saving…" : cta}
      </Button>
    </Card>
  );
}
