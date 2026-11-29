import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSearch, Languages, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguagePills } from "@/components/saarthi/language-select";
import { Logo } from "@/components/saarthi/logo";
import { pageHead } from "@/lib/page-head";
import { useSaarthi } from "@/lib/saarthi-context";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Saarthi AI — Speak. Understand. Take the next step.",
      "Saarthi helps you understand official documents, see what is missing and know what to do next, in your own language.",
    ),
  component: Welcome,
});

function Welcome() {
  const { t } = useSaarthi();
  const values = [
    { icon: FileSearch, title: t.vp1Title, desc: t.vp1Desc },
    { icon: Languages, title: t.vp2Title, desc: t.vp2Desc },
    { icon: ListChecks, title: t.vp3Title, desc: t.vp3Desc },
  ];
  return (
    <div>
      <section className="bg-hero">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-14 text-center sm:py-20">
          <Logo large />
          <p className="mt-5 rounded-full bg-teal-soft px-4 py-1.5 text-sm font-semibold text-teal-strong">
            {t.productLine}
          </p>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
            {t.tagline}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {t.landingDesc}
          </p>
          <div className="mt-9">
            <LanguagePills />
          </div>
          <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="xl">
              <Link to="/dashboard">{t.getStarted}</Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="border-primary/40 text-primary">
              <Link to="/sample">{t.tryDemo}</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 py-10 sm:grid-cols-3">
        {values.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            <span className="inline-flex size-12 items-center justify-center rounded-xl bg-teal-soft text-teal-strong">
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-navy">{title}</h2>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
