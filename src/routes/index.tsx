import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth, isProfileComplete } from "@/lib/auth-context";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
  FileText,
  Lightbulb,
  Building2,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, profile, seekerProfile, helperProfile } = useAuth();
  const navigate = useNavigate();

  const ctaTarget = () => {
    if (!user) return navigate({ to: "/auth" });
    if (!profile) return navigate({ to: "/onboarding/role" });
    if (!isProfileComplete(profile, seekerProfile, helperProfile)) {
      return navigate({
        to: profile.user_type === "seeker" ? "/onboarding/seeker" : "/onboarding/helper",
      });
    }
    return navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section
        className="relative overflow-hidden border-b border-border/60"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Built for UAE students & fresh grads
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Career help should not depend on awkward cold messages.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              CareerBridge connects students and fresh graduates with people who are open to
              offering CV reviews, company insights, and referral consideration.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={ctaTarget}>
                I need career help <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={ctaTarget}>
                I can help someone
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Referrals are never guaranteed. Helpers can accept, reject, pause, or ignore requests
              at their discretion.
            </p>
          </div>
        </div>
      </section>

      {/* Problem */}
      <Section title="The problem" eyebrow="Why CareerBridge">
        <p className="max-w-3xl text-muted-foreground">
          Students and fresh graduates often rely on cold LinkedIn messages, WhatsApp groups, and
          random connections to ask for career support. These requests are usually awkward, ignored,
          or low-quality — for both sides.
        </p>
      </Section>

      {/* How it works */}
      <Section title="How it works" eyebrow="Four simple steps" alt>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              n: "1",
              t: "Create a profile",
              d: "Tell us what you’re working toward or what you’re open to helping with.",
            },
            {
              n: "2",
              t: "Browse helpers",
              d: "Find people whose industry, company, or role fits what you’re after.",
            },
            {
              n: "3",
              t: "Send a structured request",
              d: "No cold messages — guided fields keep requests respectful and specific.",
            },
            {
              n: "4",
              t: "Track the response",
              d: "See what was accepted, completed, or declined. No follow-up anxiety.",
            },
          ].map((s) => (
            <Card key={s.n} className="p-5 shadow-[var(--shadow-soft)]">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {s.n}
              </div>
              <h3 className="mt-3 font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* For seekers / helpers */}
      <Section title="For everyone in the loop" eyebrow="Two sides, both protected">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-6 shadow-[var(--shadow-soft)]">
            <div className="mb-3 inline-flex items-center gap-2 text-primary">
              <Users className="h-5 w-5" />{" "}
              <span className="text-sm font-semibold uppercase tracking-wide">Seekers</span>
            </div>
            <h3 className="text-xl font-semibold">Send better requests</h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <Bullet icon={<FileText className="h-4 w-4" />}>CV review</Bullet>
              <Bullet icon={<Lightbulb className="h-4 w-4" />}>Company insight</Bullet>
              <Bullet icon={<Building2 className="h-4 w-4" />}>Referral consideration</Bullet>
            </ul>
          </Card>
          <Card className="p-6 shadow-[var(--shadow-soft)]">
            <div className="mb-3 inline-flex items-center gap-2 text-primary">
              <ShieldCheck className="h-5 w-5" />{" "}
              <span className="text-sm font-semibold uppercase tracking-wide">Helpers</span>
            </div>
            <h3 className="text-xl font-semibold">Help on your terms</h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <Bullet>Choose what support you offer</Bullet>
              <Bullet>Set a weekly request limit</Bullet>
              <Bullet>Pause your availability anytime</Bullet>
              <Bullet>Accept, reject, or mark requests completed</Bullet>
            </ul>
          </Card>
        </div>
      </Section>

      {/* Trust */}
      <Section title="Trust & safety" eyebrow="Built for respect" alt>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            "Structured requests reduce spam and low-effort messages.",
            "Helpers fully control their availability and request limits.",
            "Referrals are never guaranteed — only at the helper’s discretion.",
            "Verification status helps build trust over time.",
            "Quality of the request matters more than the volume sent.",
          ].map((t) => (
            <div
              key={t}
              className="flex items-start gap-3 rounded-lg border border-border/60 bg-background p-4"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted-foreground">{t}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Final CTA */}
      <section className="border-t border-border/60">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-4 py-20 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Start with a better career conversation.
          </h2>
          <p className="max-w-xl text-muted-foreground">
            Join CareerBridge — send respectful, structured requests to people who actually opted in
            to help.
          </p>
          <Button size="lg" onClick={ctaTarget}>
            Get started <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} CareerBridge. CareerBridge does not guarantee jobs, referrals,
        interviews, or employment.
      </footer>
    </div>
  );
}

function Section({
  title,
  eyebrow,
  children,
  alt,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  alt?: boolean;
}) {
  return (
    <section className={alt ? "bg-muted/30" : ""}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {eyebrow && (
          <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
            {eyebrow}
          </div>
        )}
        <h2 className="mb-8 text-3xl font-bold tracking-tight">{title}</h2>
        {children}
      </div>
    </section>
  );
}

function Bullet({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      {icon ?? <CheckCircle2 className="h-4 w-4 text-primary" />}
      <span>{children}</span>
    </li>
  );
}
