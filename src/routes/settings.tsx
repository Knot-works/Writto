import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useToken } from "@/contexts/token-context";
import { updateUserProfile } from "@/lib/firestore";
import { Analytics } from "@/lib/firebase";
import { callDeleteAccount, callCreatePortalSession, callGetSubscriptionDetails, type SubscriptionDetails } from "@/lib/functions";
import { formatTokens, getUsagePercentage } from "@/lib/rate-limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/ui/tag-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Check, Loader2, ExternalLink } from "lucide-react";
import {
  type Goal,
  type Level,
  type ExplanationLang,
  type UILanguage,
  type UserType,
  type SchoolType,
  UI_LANGUAGE_LABELS,
} from "@/types";
import {
  useTypeLabels,
  useInterestOptions,
  useOccupationOptions,
  useGradeOptions,
} from "@/lib/translations";

function SubscriptionManagement() {
  const { t, i18n } = useTranslation("app");
  const [loading, setLoading] = useState(false);
  const [subscriptionDetails, setSubscriptionDetails] = useState<SubscriptionDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const details = await callGetSubscriptionDetails();
        setSubscriptionDetails(details);
      } catch (error) {
        console.error("Failed to fetch subscription details:", error);
      } finally {
        setLoadingDetails(false);
      }
    };
    fetchDetails();
  }, []);

  const handleManageSubscription = async () => {
    setLoading(true);
    try {
      const { url } = await callCreatePortalSession(window.location.href);
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Portal error:", error);
      alert(t("settings.subscription.portalError"));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    const locale = i18n.language === "ko" ? "ko-KR" : "ja-JP";
    return date.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  };

  return (
    <div className="mt-6 space-y-4">
      {loadingDetails ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {t("settings.subscription.loading")}
        </p>
      ) : subscriptionDetails ? (
        <dl className="divide-y divide-border border-y border-border text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{t("navigation.pro")}</dt>
            <dd>
              {subscriptionDetails.billingCycle === "yearly"
                ? t("settings.subscription.yearly")
                : t("settings.subscription.monthly")}
            </dd>
          </div>
          {subscriptionDetails.cancelAtPeriodEnd ? (
            <div className="py-3">
              <dt className="font-medium">{t("settings.subscription.cancelScheduled")}</dt>
              <dd className="mt-1 text-muted-foreground">
                {t("settings.subscription.cancelNote", { date: formatDate(subscriptionDetails.currentPeriodEnd) })}
              </dd>
            </div>
          ) : (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{t("settings.subscription.nextRenewal").replace(/[:：]\s*$/, "")}</dt>
              <dd className="tabular-nums">{formatDate(subscriptionDetails.currentPeriodEnd)}</dd>
            </div>
          )}
        </dl>
      ) : null}

      <div>
        <Button variant="outline" onClick={handleManageSubscription} disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {t("settings.subscription.manage")}
          <ExternalLink className="size-3.5 text-muted-foreground" strokeWidth={1.75} />
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">{t("settings.subscription.manageLink")}</p>
      </div>
    </div>
  );
}

/** Settings section: sans heading, hairline on top */
function Section({ title, children, tone }: { title: string; children: React.ReactNode; tone?: "danger" }) {
  return (
    <section className="border-t border-border py-8">
      <h2 className={`font-sans text-base font-semibold tracking-normal ${tone === "danger" ? "text-destructive" : ""}`}>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A single selectable option in a group */
function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-9 rounded-lg border px-3.5 text-sm transition-[color,background-color,border-color] duration-150 ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-sm font-medium">{children}</p>;
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("app");
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { tokenUsage, loading: loadingTokens } = useToken();
  const { getGoalLabel, getLevelLabel, getSchoolTypeLabel } = useTypeLabels();
  const interestOptions = useInterestOptions();
  const occupationOptions = useOccupationOptions();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [goal, setGoal] = useState<Goal>(profile?.goal || "daily");
  const [level, setLevel] = useState<Level>(profile?.level || "intermediate");
  const [toeicScore, setToeicScore] = useState<string>(
    profile?.toeicScore?.toString() || ""
  );
  const [interests, setInterests] = useState<string[]>(
    profile?.interests || []
  );
  const [customInterests, setCustomInterests] = useState<string[]>(
    profile?.customInterests || []
  );
  const [explanationLang, setExplanationLang] = useState<ExplanationLang>(
    profile?.explanationLang || "ja"
  );
  const [uiLanguage, setUiLanguage] = useState<UILanguage>(
    profile?.uiLanguage || "ja"
  );
  const [userType, setUserType] = useState<UserType | undefined>(
    profile?.userType
  );
  const [schoolType, setSchoolType] = useState<SchoolType | undefined>(
    profile?.schoolType
  );
  const gradeOptions = useGradeOptions(schoolType);
  const [grade, setGrade] = useState<number | undefined>(profile?.grade);
  const [clubActivity, setClubActivity] = useState(
    profile?.clubActivity || ""
  );
  const [major, setMajor] = useState(profile?.major || "");
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [personalContext, setPersonalContext] = useState(
    profile?.personalContext || ""
  );

  // Handle UI language change - sync explanation language if it was native
  const handleUiLanguageChange = (newUiLang: UILanguage) => {
    // If explanation language was the native language, switch to new native language
    // If it was English, keep it as English
    if (explanationLang !== "en") {
      setExplanationLang(newUiLang);
    }
    setUiLanguage(newUiLang);
  };

  // Reset grade when school type changes
  useEffect(() => {
    if (schoolType && grade && gradeOptions.length > 0) {
      const maxGrade = gradeOptions.length;
      if (grade > maxGrade) setGrade(undefined);
    }
  }, [schoolType, grade, gradeOptions]);

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        goal,
        level,
        toeicScore: toeicScore ? parseInt(toeicScore) : undefined,
        interests,
        explanationLang,
        uiLanguage,
        userType: userType || undefined,
        schoolType: userType === "student" ? schoolType : undefined,
        grade: userType === "student" ? grade : undefined,
        clubActivity:
          userType === "student" && clubActivity ? clubActivity : undefined,
        major: userType === "student" && major ? major : undefined,
        occupation: userType === "working" && occupation ? occupation : undefined,
        personalContext: personalContext || undefined,
        customInterests: customInterests.length > 0 ? customInterests : undefined,
      });
      // Update i18n language if changed
      if (i18n.language !== uiLanguage) {
        void i18n.changeLanguage(uiLanguage);
      }
      await refreshProfile();
      Analytics.profileSetup({ userType, goal, level });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // silent fail for MVP
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== "DELETE") return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await callDeleteAccount();
      await signOut();
      navigate("/");
    } catch (error) {
      console.error("Delete account error:", error);
      setDeleteError(t("settings.danger.deleteFailed"));
      setDeleting(false);
    }
  };

  const usage = tokenUsage ? getUsagePercentage(tokenUsage.tokensUsed, tokenUsage.tokenLimit) : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-serif text-3xl">{t("settings.title")}</h1>
      <p className="mt-1 text-muted-foreground">{t("settings.subtitle")}</p>

      <div className="mt-8">
        {/* Account */}
        <Section title={t("settings.account")}>
          <div className="flex items-center gap-4">
            {profile?.photoURL && <img src={profile.photoURL} alt="" className="h-10 w-10 rounded-full" />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{profile?.displayName}</p>
              <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
            </div>
            <span className="shrink-0 text-sm text-muted-foreground">
              {profile?.plan === "pro" ? "Pro" : t("header.freePlan")}
            </span>
          </div>
          {profile?.plan === "pro" && <SubscriptionManagement />}
        </Section>

        {/* Token usage */}
        <Section title={t("settings.tokenUsage.title")}>
          {tokenUsage ? (
            <div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t("settings.tokenUsage.monthlyUsage")}</span>
                <span className="tabular-nums">
                  {formatTokens(tokenUsage.tokensUsed)} / {formatTokens(tokenUsage.tokenLimit)}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${usage >= 90 ? "bg-destructive" : "bg-primary"}`}
                  style={{ width: `${usage}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {tokenUsage.plan === "free"
                  ? t("settings.tokenUsage.freeQuota")
                  : tokenUsage.periodEnd
                    ? `${t("settings.tokenUsage.nextReset")} ${new Date(tokenUsage.periodEnd).toLocaleDateString(i18n.language === "ko" ? "ko-KR" : "ja-JP", { month: "long", day: "numeric" })}`
                    : null}
              </p>
              {tokenUsage.plan === "free" && (
                <p className="mt-3 text-sm text-muted-foreground">{t("settings.freePlanNotice")}</p>
              )}
            </div>
          ) : loadingTokens ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("settings.tokenUsage.fetchError")}</p>
          )}
        </Section>

        {/* Profile / About You */}
        <Section title={t("settings.profile")}>
          <div className="space-y-6">
            <div>
              <FieldLabel>{t("settings.userType.title")}</FieldLabel>
              <div className="flex flex-wrap gap-2">
                <Choice selected={userType === "student"} onClick={() => setUserType("student")}>
                  {t("settings.userType.student")}
                </Choice>
                <Choice selected={userType === "working"} onClick={() => setUserType("working")}>
                  {t("settings.userType.working")}
                </Choice>
              </div>
            </div>

            {/* Student fields */}
            {userType === "student" && (
              <>
                <div>
                  <FieldLabel>{t("settings.school.type")}</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    {(["junior_high", "high_school", "university", "graduate"] as SchoolType[]).map((st) => (
                      <Choice key={st} selected={schoolType === st} onClick={() => setSchoolType(st)}>
                        {getSchoolTypeLabel(st)}
                      </Choice>
                    ))}
                  </div>
                </div>

                {schoolType && (
                  <div>
                    <FieldLabel>{t("settings.school.grade")}</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                      {gradeOptions.map((opt) => (
                        <Choice key={opt.value} selected={grade === opt.value} onClick={() => setGrade(opt.value)}>
                          {opt.label}
                        </Choice>
                      ))}
                    </div>
                  </div>
                )}

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">{t("settings.school.club")}</span>
                  <Input
                    placeholder={t("settings.school.clubPlaceholder")}
                    value={clubActivity}
                    onChange={(e) => setClubActivity(e.target.value)}
                    className="max-w-xs"
                  />
                </label>

                {(schoolType === "university" || schoolType === "graduate") && (
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">{t("settings.school.major")}</span>
                    <Input
                      placeholder={t("settings.school.majorPlaceholder")}
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      className="max-w-xs"
                    />
                  </label>
                )}
              </>
            )}

            {/* Working fields */}
            {userType === "working" && (
              <div>
                <FieldLabel>{t("settings.work.occupation")}</FieldLabel>
                <div className="flex flex-wrap gap-2">
                  {occupationOptions.map((occ) => (
                    <Choice key={occ.value} selected={occupation === occ.value} onClick={() => setOccupation(occ.value)}>
                      {occ.label}
                    </Choice>
                  ))}
                </div>
              </div>
            )}

            {/* Personal context */}
            <label className="block">
              <span className="mb-2 block text-sm font-medium">{t("settings.work.personalContext")}</span>
              <Textarea
                placeholder={t("settings.work.personalContextPlaceholder")}
                value={personalContext}
                onChange={(e) => setPersonalContext(e.target.value.slice(0, 200))}
                rows={2}
                className="resize-none text-sm"
              />
              <span className="mt-1 block text-right text-xs tabular-nums text-muted-foreground">
                {personalContext.length}/200
              </span>
            </label>
          </div>
        </Section>

        {/* Goal */}
        <Section title={t("settings.learning.goal")}>
          <div className="flex flex-wrap gap-2">
            {(["business", "travel", "study_abroad", "daily", "exam"] as Goal[]).map((key) => (
              <Choice key={key} selected={goal === key} onClick={() => setGoal(key)}>
                {getGoalLabel(key)}
              </Choice>
            ))}
          </div>
        </Section>

        {/* Level */}
        <Section title={t("settings.learning.level")}>
          <div className="flex flex-wrap gap-2">
            {(["beginner", "intermediate", "advanced", "native"] as Level[]).map((key) => (
              <Choice key={key} selected={level === key} onClick={() => setLevel(key)}>
                {getLevelLabel(key)}
              </Choice>
            ))}
          </div>
          <label className="mt-6 block">
            <span className="mb-2 block text-sm font-medium">{t("onboarding.level.toeicScore")}</span>
            <Input
              type="number"
              inputMode="numeric"
              value={toeicScore}
              onChange={(e) => setToeicScore(e.target.value)}
              placeholder={t("onboarding.level.toeicPlaceholder")}
              className="max-w-[200px] tabular-nums"
            />
          </label>
        </Section>

        {/* Interests */}
        <Section title={t("settings.learning.interests")}>
          <div className="flex flex-wrap gap-2">
            {interestOptions.map((interest) => (
              <Choice
                key={interest.value}
                selected={interests.includes(interest.value)}
                onClick={() => toggleInterest(interest.value)}
              >
                {interest.label}
              </Choice>
            ))}
          </div>
          <div className="mt-6">
            <FieldLabel>{t("settings.learning.customInterests")}</FieldLabel>
            <TagInput
              tags={customInterests}
              onTagsChange={setCustomInterests}
              placeholder={t("settings.learning.customInterestsPlaceholder")}
              maxTags={5}
            />
            <p className="mt-2 text-xs text-muted-foreground">{t("settings.learning.customInterestsHint")}</p>
          </div>
        </Section>

        {/* Language */}
        <Section title={t("settings.language.title")}>
          <div>
            <FieldLabel>{t("settings.language.uiLanguage")}</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(UI_LANGUAGE_LABELS) as [UILanguage, string][]).map(([key, label]) => (
                <Choice key={key} selected={uiLanguage === key} onClick={() => handleUiLanguageChange(key)}>
                  {label}
                </Choice>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{t("settings.language.uiLanguageDescription")}</p>
          </div>

          {/* Explanation language — options depend on the UI language */}
          <div className="mt-6">
            <FieldLabel>{t("settings.language.explanationLanguage")}</FieldLabel>
            <div className="flex flex-wrap gap-2">
              <Choice selected={explanationLang === uiLanguage} onClick={() => setExplanationLang(uiLanguage)}>
                {uiLanguage === "ja" ? "日本語" : "한국어"}
              </Choice>
              <Choice selected={explanationLang === "en"} onClick={() => setExplanationLang("en")}>
                English
              </Choice>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("settings.language.explanationLanguageDescription")}
            </p>
          </div>
        </Section>

        {/* Save */}
        <div className="flex justify-end border-t border-border py-6">
          <Button onClick={handleSave} disabled={saving} className="h-11 min-w-32 px-6">
            {saved && <Check className="size-4" strokeWidth={2} />}
            {saved ? t("settings.save.saved") : saving ? t("settings.save.saving") : t("settings.save.button")}
          </Button>
        </div>

        {/* Danger zone */}
        <Section title={t("settings.danger.title")} tone="danger">
          <p className="font-medium">{t("settings.danger.deleteAccount")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.danger.deleteAccountDescription")}</p>

          <Dialog
            open={deleteDialogOpen}
            onOpenChange={(open) => {
              setDeleteDialogOpen(open);
              if (!open) {
                setDeleteConfirmation("");
                setDeleteError(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="mt-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                {t("settings.danger.deleteAccount")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl font-normal">
                  {t("settings.danger.deleteConfirmTitle")}
                </DialogTitle>
                <DialogDescription asChild>
                  <div className="space-y-2 pt-1 text-sm text-muted-foreground">
                    <p>{t("settings.danger.deleteConfirmDescription")}</p>
                    <ul className="list-disc pl-5 text-left marker:text-muted-foreground">
                      <li>{t("settings.danger.deleteItems.history")}</li>
                      <li>{t("settings.danger.deleteItems.vocabulary")}</li>
                      <li>{t("settings.danger.deleteItems.profile")}</li>
                      <li>{t("settings.danger.deleteItems.tokens")}</li>
                    </ul>
                  </div>
                </DialogDescription>
              </DialogHeader>

              <label className="block space-y-2 py-2">
                <span className="block text-sm">
                  {t("settings.danger.deleteInputLabel")}{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono">DELETE</code>{" "}
                  {t("settings.danger.deleteInputHint")}
                </span>
                <Input
                  placeholder={t("settings.danger.deleteInputPlaceholder")}
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  className="font-mono"
                  autoComplete="off"
                />
                {deleteError && <span className="block text-sm text-destructive">{deleteError}</span>}
              </label>

              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
                  {t("settings.danger.cancel")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={deleteConfirmation !== "DELETE" || deleting}
                >
                  {deleting && <Loader2 className="size-4 animate-spin" />}
                  {deleting ? t("settings.danger.deleting") : t("settings.danger.deleteButton")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Section>
      </div>
    </div>
  );
}
