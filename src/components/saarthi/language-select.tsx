import { Globe } from "lucide-react";
import { LANGS, NATIVE_NAMES, isLang } from "@/lib/languages";
import { useSaarthi } from "@/lib/saarthi-context";
import { cn } from "@/lib/utils";

/** Compact selector for the header. */
export function LanguageSelect() {
  const { lang, setLang, t } = useSaarthi();
  return (
    <label className="inline-flex h-11 items-center gap-2 rounded-full border border-input bg-card pl-3 pr-1 text-sm font-medium text-navy shadow-xs focus-within:ring-2 focus-within:ring-ring">
      <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="sr-only">{t.language}</span>
      <select
        value={lang}
        onChange={(event) => {
          const value = event.target.value;
          if (isLang(value)) setLang(value);
        }}
        className="h-9 cursor-pointer rounded-full bg-transparent pr-2 outline-hidden"
      >
        {LANGS.map((code) => (
          <option key={code} value={code}>
            {NATIVE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Large tap targets for the welcome screen. */
export function LanguagePills() {
  const { lang, setLang, t } = useSaarthi();
  return (
    <div>
      <p id="language-pills-label" className="text-sm font-semibold text-muted-foreground">
        {t.chooseLanguage}
      </p>
      <div
        role="radiogroup"
        aria-labelledby="language-pills-label"
        className="mt-3 flex flex-wrap justify-center gap-2"
      >
        {LANGS.map((code) => (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={lang === code}
            onClick={() => setLang(code)}
            className={cn(
              "h-12 min-w-24 cursor-pointer rounded-full border px-5 text-base font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              lang === code
                ? "border-primary bg-primary text-primary-foreground shadow-soft"
                : "border-input bg-card text-navy hover:bg-secondary",
            )}
          >
            {NATIVE_NAMES[code]}
          </button>
        ))}
      </div>
    </div>
  );
}
