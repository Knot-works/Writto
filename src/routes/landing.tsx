import { LandingView } from "@/components/landing/landing-view";
import { landingJa } from "@/components/landing/landing-copy";
import { useSEO } from "@/hooks/use-seo";

export default function LandingPage() {
  useSEO({
    canonical: "/",
    hreflang: [
      { lang: "ja", url: "/" },
      { lang: "ko", url: "/ko" },
      { lang: "x-default", url: "/" },
    ],
  });

  return <LandingView copy={landingJa} />;
}
