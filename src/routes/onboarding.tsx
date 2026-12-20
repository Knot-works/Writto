import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { saveUserProfile, saveWriting, updateStreak } from "@/lib/firestore";
import { callGradeWriting } from "@/lib/functions";
import {
  useTypeLabels,
  useInterestOptions,
  useOccupationOptions,
  useGradeOptions,
} from "@/lib/translations";
import { getDetectedLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/ui/tag-input";
import { GradingInProgress } from "@/components/writing/grading-in-progress";
import { Check, Loader2 } from "lucide-react";
import type { WritingFeedback, Rank } from "@/types";
import {
  type Goal,
  type Level,
  type UserType,
  type SchoolType,
  GOAL_LABELS,
  LEVEL_LABELS,
} from "@/types";

const STEP_KEYS = ["goal", "profile", "level", "interests", "practice"] as const;

const PRACTICE_RECOMMENDED_WORDS = 50;

export default function OnboardingPage() {
  const { t, i18n } = useTranslation("app");
  const { user, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const {
    getGoalLabel,
    getLevelLabel,
    getLevelDescription,
    getUserTypeLabel,
    getSchoolTypeLabel,
  } = useTypeLabels();
  const interestOptions = useInterestOptions();
  const occupationOptions = useOccupationOptions();

  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [toeicScore, setToeicScore] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterests, setCustomInterests] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  // Step 2: About You
  const [userType, setUserType] = useState<UserType | null>(null);
  const [schoolType, setSchoolType] = useState<SchoolType | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [clubActivity, setClubActivity] = useState("");
  const [major, setMajor] = useState("");
  const [occupation, setOccupation] = useState("");
  const [occupationCustom, setOccupationCustom] = useState("");
  const [personalContext, setPersonalContext] = useState("");
  // Step 5: Practice
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [gradingError, setGradingError] = useState<string | null>(null);

  // Get grade options for current school type
  const gradeOptions = useGradeOptions(schoolType ?? undefined);

  // Practice prompt
  const practicePrompt = t("onboarding.practice.practicePrompt");
  const practiceHint = t("onboarding.practice.practiceHint");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
    }
  }, [user, loading, navigate]);

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
  };

  // Reset grade if schoolType changes and grade is out of range
  useEffect(() => {
    if (schoolType && grade) {
      const maxGrade = gradeOptions.length;
      if (grade > maxGrade) setGrade(null);
    }
  }, [schoolType, grade, gradeOptions]);

  const handleComplete = async () => {
    if (!user || !goal || !level) return;
    setSaving(true);
    try {
      // Check if occupation is "other" (stored value is still Japanese for backward compatibility)
      const resolvedOccupation =
        userType === "working"
          ? (occupation === "その他" ? occupationCustom : occupation)
          : null;

      // Build profile object, excluding undefined/null values
      // Set language based on browser language detection
      const detectedLang = getDetectedLanguage();
      const profile: Record<string, unknown> = {
        displayName: user.displayName || "",
        email: user.email || "",
        goal,
        level,
        interests,
        targetExpressions: [],
        explanationLang: detectedLang === "ko" ? "ko" : "ja",
        uiLanguage: detectedLang,
        plan: "free",
      };

      // Add optional fields only if they have values
      if (user.photoURL) profile.photoURL = user.photoURL;
      if (toeicScore) profile.toeicScore = parseInt(toeicScore);
      if (userType) profile.userType = userType;
      if (userType === "student") {
        if (schoolType) profile.schoolType = schoolType;
        if (grade) profile.grade = grade;
        if (clubActivity) profile.clubActivity = clubActivity;
        if (major) profile.major = major;
      }
      if (resolvedOccupation) profile.occupation = resolvedOccupation;
      if (personalContext) profile.personalContext = personalContext;
      if (customInterests.length > 0) profile.customInterests = customInterests;

      await saveUserProfile(user.uid, profile as Parameters<typeof saveUserProfile>[1]);

      // Save the practice writing if we have feedback
      const hasCompletedWriting = feedback && practiceAnswer.trim();
      if (hasCompletedWriting) {
        await saveWriting(user.uid, {
          mode: "goal",
          prompt: practicePrompt,
          promptHint: practiceHint,
          recommendedWords: PRACTICE_RECOMMENDED_WORDS,
          userAnswer: practiceAnswer,
          feedback,
          wordCount,
        });
        await updateStreak(user.uid);
      }

      await refreshProfile();
      // Pass flag to show tooltip if user completed writing
      navigate(hasCompletedWriting ? "/dashboard?firstWriting=true" : "/dashboard");
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setSaving(false);
    }
  };

  const totalSteps = 5;
  const wordCount = practiceAnswer.trim().split(/\s+/).filter(Boolean).length;

  const handleSubmitPractice = async () => {
    if (!user || !goal || !level || wordCount < 3) return;
    setGrading(true);
    setGradingError(null);

    try {
      // Create a temporary profile for grading
      const detectedLang = getDetectedLanguage();
      const tempProfile = {
        displayName: user.displayName || "",
        email: user.email || "",
        goal,
        level,
        interests,
        targetExpressions: [],
        explanationLang: detectedLang === "ko" ? ("ko" as const) : ("ja" as const),
        plan: "free" as const,
        createdAt: new Date(),
      };

      const result = await callGradeWriting(
        tempProfile,
        practicePrompt,
        practiceAnswer,
        "ja"
      );

      setFeedback(result);
    } catch (error) {
      console.error("Grading failed:", error);
      setGradingError(t("onboarding.practice.gradingError"));
    } finally {
      setGrading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // When feedback is shown, use a scrollable layout instead of centered
  const showFeedbackLayout = step === 5 && feedback;

  const stepKey = STEP_KEYS[step - 1];
  const showNav = step < 5;
  const canProceed =
    (step === 1 && !!goal) ||
    (step === 2 && !!userType) ||
    (step === 3 && !!level) ||
    (step === 4 && interests.length > 0);

  return (
    <div lang={i18n.language === "ko" ? "ko" : "ja"} className="min-h-screen bg-background">
      <header className="mx-auto flex h-14 max-w-xl items-center px-6">
        <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
      </header>

      <main className="mx-auto max-w-xl px-6 pb-16 pt-6 sm:pt-10">
        {/* Step indicator */}
        {!showFeedbackLayout && (
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="font-sans text-sm font-semibold tracking-normal">{t("onboarding.pageTitle")}</h1>
              <p className="text-sm tabular-nums text-muted-foreground">
                <span className="sr-only">{t(`onboarding.steps.${stepKey}`)} </span>
                {step} / {totalSteps}
              </p>
            </div>
            <ol className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
              {STEP_KEYS.map((key, i) => (
                <li
                  key={key}
                  className={`h-1 rounded-full transition-colors duration-200 ${i < step ? "bg-primary" : "bg-border"}`}
                />
              ))}
            </ol>
          </div>
        )}

        <div
          key={showFeedbackLayout ? "feedback" : step}
          className="mt-10 animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none"
        >
          {/* Step 1: Goal */}
          {step === 1 && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.goal.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("onboarding.goal.subtitle")}</p>
              <div role="radiogroup" aria-label={t("onboarding.goal.title")} className="mt-6 grid gap-2">
                {(Object.keys(GOAL_LABELS) as Goal[]).map((g) => (
                  <ChoiceRow
                    key={g}
                    selected={goal === g}
                    onSelect={() => setGoal(g)}
                    title={getGoalLabel(g)}
                    description={t(`onboarding.goalDescriptions.${g}`)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Step 2: About You */}
          {step === 2 && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.profile.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("onboarding.profile.subtitle")}</p>

              <div role="radiogroup" aria-label={t("onboarding.profile.title")} className="mt-6 grid grid-cols-2 gap-2">
                {(["student", "working"] as UserType[]).map((type) => (
                  <ChoiceRow
                    key={type}
                    selected={userType === type}
                    onSelect={() => setUserType(type)}
                    title={getUserTypeLabel(type)}
                  />
                ))}
              </div>

              {userType === "student" && (
                <div className="mt-8 space-y-6">
                  <Field label={t("onboarding.student.school")}>
                    <ChipGroup>
                      {(["junior_high", "high_school", "university", "graduate"] as SchoolType[]).map((st) => (
                        <Chip key={st} selected={schoolType === st} onClick={() => setSchoolType(st)}>
                          {getSchoolTypeLabel(st)}
                        </Chip>
                      ))}
                    </ChipGroup>
                  </Field>

                  {schoolType && (
                    <Field label={t("onboarding.student.grade")}>
                      <ChipGroup>
                        {gradeOptions.map((opt) => (
                          <Chip key={opt.value} selected={grade === opt.value} onClick={() => setGrade(opt.value)}>
                            {opt.label}
                          </Chip>
                        ))}
                      </ChipGroup>
                    </Field>
                  )}

                  <Field label={t("onboarding.student.club")} htmlFor="club">
                    <Input
                      id="club"
                      placeholder={t("onboarding.student.clubPlaceholder")}
                      value={clubActivity}
                      onChange={(e) => setClubActivity(e.target.value)}
                      className="h-10"
                    />
                  </Field>

                  {(schoolType === "university" || schoolType === "graduate") && (
                    <Field label={t("onboarding.student.major")} htmlFor="major">
                      <Input
                        id="major"
                        placeholder={t("onboarding.student.majorPlaceholder")}
                        value={major}
                        onChange={(e) => setMajor(e.target.value)}
                        className="h-10"
                      />
                    </Field>
                  )}
                </div>
              )}

              {userType === "working" && (
                <div className="mt-8 space-y-6">
                  <Field label={t("onboarding.working.occupation")}>
                    <ChipGroup>
                      {occupationOptions.map((opt) => (
                        <Chip key={opt.value} selected={occupation === opt.value} onClick={() => setOccupation(opt.value)}>
                          {opt.label}
                        </Chip>
                      ))}
                    </ChipGroup>
                  </Field>

                  {occupation === "その他" && (
                    <Field label={t("onboarding.working.occupationCustomLabel")} htmlFor="occupation-custom">
                      <Input
                        id="occupation-custom"
                        placeholder={t("onboarding.working.occupationCustomPlaceholder")}
                        value={occupationCustom}
                        onChange={(e) => setOccupationCustom(e.target.value)}
                        className="h-10"
                      />
                    </Field>
                  )}
                </div>
              )}

              {userType && (
                <div className="mt-6">
                  <Field label={t("onboarding.working.personalContext")} htmlFor="personal-context">
                    <Textarea
                      id="personal-context"
                      placeholder={t("onboarding.working.personalContextPlaceholder")}
                      value={personalContext}
                      onChange={(e) => setPersonalContext(e.target.value.slice(0, 200))}
                      rows={2}
                      className="resize-none bg-card text-sm shadow-none"
                    />
                    <p className="mt-1.5 text-right text-xs tabular-nums text-muted-foreground">
                      {personalContext.length}/200
                    </p>
                  </Field>
                </div>
              )}
            </section>
          )}

          {/* Step 3: Level */}
          {step === 3 && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.level.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("onboarding.level.subtitle")}</p>
              <div role="radiogroup" aria-label={t("onboarding.level.title")} className="mt-6 grid gap-2">
                {(Object.keys(LEVEL_LABELS) as Level[]).map((l) => (
                  <ChoiceRow
                    key={l}
                    selected={level === l}
                    onSelect={() => setLevel(l)}
                    title={getLevelLabel(l)}
                    description={getLevelDescription(l)}
                  />
                ))}
              </div>

              <div className="mt-8">
                <Field label={t("onboarding.level.toeicScore")} htmlFor="toeic">
                  <Input
                    id="toeic"
                    type="number"
                    inputMode="numeric"
                    placeholder={t("onboarding.level.toeicPlaceholder")}
                    value={toeicScore}
                    onChange={(e) => setToeicScore(e.target.value)}
                    min={10}
                    max={990}
                    className="h-10 max-w-40 tabular-nums"
                  />
                </Field>
              </div>
            </section>
          )}

          {/* Step 4: Interests */}
          {step === 4 && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.interests.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("onboarding.interests.subtitle")}</p>

              <div className="mt-6">
                <ChipGroup>
                  {interestOptions.map((opt) => (
                    <Chip
                      key={opt.value}
                      selected={interests.includes(opt.value)}
                      onClick={() => toggleInterest(opt.value)}
                    >
                      {opt.label}
                    </Chip>
                  ))}
                </ChipGroup>
              </div>

              <div className="mt-8">
                <Field label={t("onboarding.interests.customInterests.label")}>
                  <TagInput
                    tags={customInterests}
                    onTagsChange={setCustomInterests}
                    placeholder={t("onboarding.interests.customInterests.placeholder")}
                    maxTags={5}
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("onboarding.interests.customInterests.hint")}
                  </p>
                </Field>
              </div>
            </section>
          )}

          {/* Step 1–4 navigation */}
          {showNav && (
            <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-5">
              {step > 1 ? (
                <Button variant="ghost" size="lg" onClick={() => setStep(step - 1)} className="-ml-3">
                  {t("onboarding.navigation.back")}
                </Button>
              ) : (
                <span />
              )}
              <Button size="lg" onClick={() => setStep(step + 1)} disabled={!canProceed} className="min-w-32">
                {t("onboarding.navigation.next")}
              </Button>
            </div>
          )}

          {/* Step 5: Practice Writing */}
          {step === 5 && !feedback && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.practice.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("onboarding.practice.subtitle")}</p>

              {grading ? (
                <div className="mt-6">
                  <GradingInProgress compact />
                </div>
              ) : (
                <>
                  <div className="mt-6 rounded-2xl border border-border bg-card p-5">
                    <p className="font-serif text-lg leading-relaxed">{practicePrompt}</p>
                    <p lang="en" className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {practiceHint}
                    </p>
                    <p className="mt-2 text-sm tabular-nums text-muted-foreground">
                      {t("onboarding.practice.recommendedWords", { count: PRACTICE_RECOMMENDED_WORDS })}
                    </p>
                  </div>

                  <div className="mt-4">
                    <Textarea
                      aria-label={t("onboarding.practice.title")}
                      placeholder={t("onboarding.practice.answerPlaceholder")}
                      value={practiceAnswer}
                      onChange={(e) => setPracticeAnswer(e.target.value)}
                      rows={5}
                      lang="en"
                      className="min-h-[160px] resize-none rounded-2xl bg-card px-4 py-3 text-base leading-[1.8] shadow-none focus-visible:border-primary/50 focus-visible:ring-primary/15"
                    />
                    <div className="mt-2 flex items-start justify-between gap-4 text-sm">
                      <span className="tabular-nums text-muted-foreground">
                        {t("common.wordCount", { count: wordCount })}
                      </span>
                      {gradingError && (
                        <span role="alert" className="text-right text-destructive">
                          {gradingError}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
                    <Button variant="ghost" size="lg" onClick={() => setStep(4)} className="-ml-3">
                      {t("onboarding.navigation.back")}
                    </Button>
                    <Button size="lg" onClick={handleSubmitPractice} disabled={wordCount < 3} className="min-w-32">
                      {t("onboarding.practice.submit")}
                    </Button>
                  </div>

                  <div className="mt-3 text-center">
                    <Button
                      variant={gradingError ? "outline" : "ghost"}
                      onClick={handleComplete}
                      disabled={saving}
                      className={gradingError ? "" : "text-muted-foreground"}
                    >
                      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                      {gradingError ? t("onboarding.practice.skipWithError") : t("onboarding.practice.skipPractice")}
                    </Button>
                  </div>
                </>
              )}
            </section>
          )}

          {/* Feedback */}
          {step === 5 && feedback && (
            <section>
              <h2 className="font-serif text-2xl">{t("onboarding.success.title")}</h2>
              <p className="mt-2 text-muted-foreground">{t("onboarding.success.message")}</p>

              <div className="mt-6 rounded-2xl border border-border bg-card">
                <div className="flex items-end gap-6 px-5 py-5 sm:gap-10">
                  <div>
                    <p className="text-xs text-muted-foreground">{t("writing.result.overall")}</p>
                    <p className="mt-1 font-serif text-[2.75rem] leading-none">{feedback.overallRank as Rank}</p>
                  </div>
                  <dl className="grid flex-1 grid-cols-4 gap-2">
                    {[
                      { label: t("types.skills.grammar"), rank: feedback.grammarRank },
                      { label: t("types.skills.vocabulary"), rank: feedback.vocabularyRank },
                      { label: t("types.skills.structure"), rank: feedback.structureRank },
                      { label: t("types.skills.content"), rank: feedback.contentRank },
                    ].map((item) => (
                      <div key={item.label}>
                        <dt className="text-xs text-muted-foreground">{item.label}</dt>
                        <dd className="mt-1 font-serif text-2xl leading-none">{item.rank}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                {feedback.summary && (
                  <p className="border-t border-border px-5 py-4 text-sm leading-relaxed">{feedback.summary}</p>
                )}
              </div>

              {feedback.improvements && feedback.improvements.length > 0 && (
                <div className="mt-8">
                  <h3 className="font-sans text-sm font-semibold tracking-normal">
                    {t("onboarding.success.corrections")}
                    <span className="ml-2 font-normal tabular-nums text-muted-foreground">
                      {t("onboarding.success.correctionsCount", { count: feedback.improvements.length })}
                    </span>
                  </h3>
                  <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
                    {feedback.improvements.map((imp, index) => {
                      const typeKey = ["grammar", "vocabulary", "structure", "content"].includes(imp.type)
                        ? imp.type
                        : "grammar";
                      return (
                        <li key={index} className="px-5 py-4">
                          <p className="text-xs text-muted-foreground">{t(`types.skills.${typeKey}`)}</p>
                          <p lang="en" className="mt-1.5 text-[15px] leading-relaxed">
                            <del className="text-muted-foreground decoration-pen decoration-[1.5px]">{imp.original}</del>
                          </p>
                          <p lang="en" className="text-[15px] font-medium leading-relaxed text-pen">
                            {imp.suggested}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{imp.explanation}</p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="sticky bottom-0 -mx-6 mt-8 border-t border-border bg-background px-6 py-4">
                <Button onClick={handleComplete} disabled={saving} className="w-full" size="lg">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("common.processing")}
                    </>
                  ) : (
                    t("onboarding.navigation.complete")
                  )}
                </Button>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

const choiceBase =
  "w-full rounded-xl border px-4 py-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function ChoiceRow({
  selected,
  onSelect,
  title,
  description,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`${choiceBase} flex items-center gap-4 ${
        selected ? "border-primary bg-primary/[0.04]" : "border-border bg-card hover:border-foreground/25"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {description && <span className="mt-0.5 block text-sm text-muted-foreground">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
          selected ? "border-primary bg-primary text-primary-foreground" : "border-border"
        }`}
      >
        {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
      </span>
    </button>
  );
}

function ChipGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

function Chip({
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
      className={`h-9 rounded-lg border px-3.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        selected
          ? "border-primary bg-primary/[0.06] font-medium text-primary"
          : "border-border bg-card hover:border-foreground/25"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">
          {label}
        </label>
      ) : (
        <p className="mb-2 text-sm font-medium">{label}</p>
      )}
      {children}
    </div>
  );
}
