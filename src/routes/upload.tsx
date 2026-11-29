import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FileText, Loader2, ScrollText, Sparkles, UploadCloud, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ConsentCheck, Notice } from "@/components/saarthi/notice";
import { Page } from "@/components/saarthi/site-chrome";
import { useExplain } from "@/hooks/use-explain";
import { fileToPayload } from "@/lib/file-payload";
import { pageHead } from "@/lib/page-head";
import { errorText, useSaarthi } from "@/lib/saarthi-context";
import { ALLOWED_UPLOAD_TYPES, checkUpload, isAllowedType } from "@/lib/upload-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/upload")({
  head: () =>
    pageHead(
      "Upload a document — Saarthi AI",
      "Upload a PDF, JPG or PNG of a form or notice and Saarthi will explain it in simple words.",
    ),
  component: Upload,
});

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Upload() {
  const { t } = useSaarthi();
  const navigate = useNavigate();
  const { run, pending, error, clearError } = useExplain();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<"type" | "size" | "read" | null>(null);
  const [consent, setConsent] = useState(false);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);

  const busy = reading || pending;

  const choose = (picked: File | undefined) => {
    if (!picked || busy) return;
    clearError();
    const result = checkUpload(picked);
    if (result === "ok") {
      setFile(picked);
      setProblem(null);
    } else {
      setFile(null);
      setProblem(result);
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  };

  const removeFile = () => {
    setFile(null);
    setProblem(null);
    clearError();
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async () => {
    if (!file || !consent || busy || !isAllowedType(file.type)) return;
    setProblem(null);
    setProgress(0);
    setReading(true);
    let payload;
    try {
      payload = await fileToPayload(file, file.type, setProgress);
    } catch {
      setReading(false);
      setProblem("read");
      return;
    }
    setReading(false);
    const ok = await run({ kind: "file", name: file.name.slice(0, 200), ...payload }, file.name);
    if (ok) void navigate({ to: "/explanation" });
  };

  const problemText =
    problem === "type" ? t.errType : problem === "size" ? t.errSize : problem ? t.errGeneric : null;

  return (
    <Page title={t.uploadHeading}>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center rounded-3xl border-2 border-dashed bg-card px-6 py-10 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-input",
        )}
      >
        <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UploadCloud className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-4 text-lg font-bold text-navy">{t.dropHere}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.fileTypes}</p>
        <input
          ref={inputRef}
          type="file"
          accept={[...ALLOWED_UPLOAD_TYPES, ".pdf", ".jpg", ".jpeg", ".png"].join(",")}
          className="sr-only"
          aria-label={t.browse}
          data-testid="file-input"
          tabIndex={-1}
          onChange={(event) => choose(event.target.files?.[0])}
        />
        <Button
          type="button"
          size="xl"
          variant="outline"
          className="mt-5 border-primary/40 text-primary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {t.browse}
        </Button>
      </div>

      {problemText && <Notice tone="error">{problemText}</Notice>}

      {file && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <FileText className="size-8 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-navy" data-testid="file-name">
                {file.name}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
                {reading ? (
                  <>{t.reading}</>
                ) : pending ? (
                  <>{t.analysing}</>
                ) : (
                  <>
                    <CheckCircle2 className="size-4 text-teal-strong" aria-hidden="true" />
                    {t.fileReady} · {formatSize(file.size)}
                  </>
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={t.remove}
              disabled={busy}
              onClick={removeFile}
            >
              <X />
            </Button>
          </div>
          {busy && (
            <Progress
              value={reading ? progress : 100}
              aria-label={reading ? t.reading : t.analysing}
              className={cn("mt-3", pending && "animate-pulse motion-reduce:animate-none")}
            />
          )}
        </div>
      )}

      <ConsentCheck checked={consent} onChange={setConsent} label={t.consent} disabled={busy} />

      {error && <Notice tone="error">{errorText(t, error)}</Notice>}

      <Button
        size="xl"
        className="w-full"
        disabled={!file || !consent || busy}
        onClick={() => void submit()}
      >
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {reading ? t.reading : pending ? t.analysing : t.understand}
      </Button>

      <Link
        to="/sample"
        className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ScrollText className="size-6 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-navy">{t.sampleTitle}</span>
          <span className="block text-sm text-muted-foreground">{t.sampleDesc}</span>
        </span>
        <span className="shrink-0 rounded-full bg-warning px-3 py-1 text-xs font-bold uppercase tracking-wide text-warning-foreground">
          {t.demoBadge}
        </span>
      </Link>
    </Page>
  );
}
