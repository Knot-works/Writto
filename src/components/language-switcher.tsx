import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Globe, ChevronDown } from "lucide-react";

interface LanguageSwitcherProps {
  className?: string;
}

const languages = {
  ja: "日本語",
  ko: "한국어",
} as const;

export function LanguageSwitcher({ className = "" }: LanguageSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isKorean = location.pathname.startsWith("/ko");
  const currentLang = isKorean ? "ko" : "ja";

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Build the alternate language path
  const getAlternatePath = (targetLang: "ja" | "ko") => {
    if (targetLang === currentLang) return location.pathname;

    if (targetLang === "ja") {
      // Remove /ko prefix to get Japanese version
      return location.pathname.replace(/^\/ko/, "") || "/";
    } else {
      // Add /ko prefix for Korean version
      return `/ko${location.pathname === "/" ? "" : location.pathname}`;
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={languages[currentLang]}
        className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Globe className="h-4 w-4" strokeWidth={1.75} />
        <span className="hidden sm:inline">{languages[currentLang]}</span>
        <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-1 min-w-[120px] overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
          {(Object.keys(languages) as Array<"ja" | "ko">).map((lang) => (
            <Link
              key={lang}
              to={getAlternatePath(lang)}
              onClick={() => setIsOpen(false)}
              className={`block rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted ${
                lang === currentLang
                  ? "bg-muted/50 font-medium text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {languages[lang]}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
