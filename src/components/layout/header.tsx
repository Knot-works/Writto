import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useToken } from "@/contexts/token-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import { callCreateCheckoutSession, callDeleteAccount } from "@/lib/functions";
import { formatTokens, getUsagePercentage } from "@/lib/rate-limits";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogPortal } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FeedbackModal } from "@/components/feedback-modal";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  BookOpen,
  Check,
  ChevronRight,
  History,
  House,
  Loader2,
  LogOut,
  MessageSquare,
  NotebookPen,
  PenLine,
  Settings,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

const PRO_FEATURE_KEYS = ["tokens", "highAccuracy", "unlimitedHistory", "ocr"] as const;

// Shared modal styles
const MODAL_OVERLAY_CLASS =
  "fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";
const MODAL_CONTENT_CLASS =
  "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card shadow-[0_24px_64px_-16px_rgb(0_0_0/0.2)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:zoom-in-[0.97]";

const MENU_ITEM_CLASS = "h-10 gap-3 rounded-lg px-3 focus:bg-muted focus:text-foreground";

type NavItem = { to: string; labelKey: string; icon: LucideIcon; match: (path: string) => boolean };

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", labelKey: "navigation.home", icon: House, match: (p) => p === "/dashboard" },
  { to: "/write", labelKey: "navigation.writing", icon: PenLine, match: (p) => p === "/write" || p.startsWith("/write/") },
  { to: "/vocabulary", labelKey: "navigation.vocabulary", icon: BookOpen, match: (p) => p === "/vocabulary" || p.startsWith("/vocabulary/") },
  { to: "/mistakes", labelKey: "navigation.mistakes", icon: NotebookPen, match: (p) => p === "/mistakes" },
  { to: "/history", labelKey: "navigation.history", icon: History, match: (p) => p === "/history" },
];

export function Header() {
  const { t } = useTranslation("app");
  const { user, profile, signOut } = useAuth();
  const { tokenUsage, refresh: refreshTokenUsage } = useToken();
  const { isOpen: upgradeModalOpen, open: openUpgradeModal, close: closeUpgradeModal } = useUpgradeModal();
  const location = useLocation();
  const navigate = useNavigate();
  const plan = profile?.plan || "free";
  const isFreePlan = plan === "free";

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await callDeleteAccount();
      toast.success(t("header.accountDeleted"));
      setDeleteModalOpen(false);
      signOut();
    } catch (error) {
      console.error("Failed to delete account:", error);
      toast.error(t("header.accountDeleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  };

  // ローンチ価格（〜2026年5月末）
  const isLaunchPeriod = new Date() < new Date("2026-06-01");
  const launchMonthlyPrice = 980;
  const launchYearlyPrice = 9400;
  // 通常価格（2026年6月〜）
  const regularMonthlyPrice = 1280;
  const regularYearlyPrice = 9800;

  const monthlyPrice = isLaunchPeriod ? launchMonthlyPrice : regularMonthlyPrice;
  const yearlyPrice = isLaunchPeriod ? launchYearlyPrice : regularYearlyPrice;
  const yearlyMonthlyEquivalent = Math.floor(yearlyPrice / 12);
  // Derived from the current prices, so it stays true after the launch period
  const yearlyDiscount = Math.round((1 - yearlyPrice / (monthlyPrice * 12)) * 100);

  // Start Stripe checkout session
  const handleCheckout = async () => {
    if (!user) return;
    setIsUpdatingPlan(true);
    try {
      const { url } = await callCreateCheckoutSession(
        billingCycle,
        `${window.location.origin}/dashboard?checkout=success`,
        `${window.location.origin}/pricing?checkout=canceled`
      );
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error(t("header.checkoutFailed"));
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const usage = tokenUsage ? getUsagePercentage(tokenUsage.tokensUsed, tokenUsage.tokenLimit) : 0;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Logo */}
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2 rounded-md">
            <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
            <span className="text-xs text-muted-foreground">Beta</span>
          </Link>

          {/* Navigation (desktop) */}
          <nav className="hidden h-full items-stretch gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center px-3 text-sm font-medium transition-colors duration-150 ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(item.labelKey)}
                  {active && <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 bg-primary" />}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex shrink-0 items-center gap-3">
            {user &&
              (isFreePlan ? (
                <Button variant="outline" size="sm" onClick={() => openUpgradeModal()} className="hidden sm:inline-flex">
                  {t("header.upgradeToPro")}
                </Button>
              ) : (
                <span className="hidden text-xs font-medium text-muted-foreground sm:inline">{t("navigation.pro")}</span>
              ))}

            {/* User menu */}
            {user && (
              <DropdownMenu onOpenChange={(open) => open && refreshTokenUsage()}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("header.profile")}
                    className="rounded-full outline-none transition-opacity duration-150 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.photoURL || undefined} alt="" />
                      <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                        {user.displayName?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-72 rounded-xl border-border p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.16)]"
                >
                  {/* Account */}
                  <div className="px-3 pb-3 pt-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-medium">{user.displayName}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {isFreePlan ? t("header.freePlan") : t("navigation.pro")}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>

                    {/* Token usage */}
                    {tokenUsage && (
                      <div className="mt-4">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-muted-foreground">{t("header.tokenUsage")}</span>
                          <span className="text-muted-foreground">
                            {tokenUsage.plan === "free"
                              ? t("header.freeQuota")
                              : t("header.resetIn", { days: tokenUsage.daysUntilReset })}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${usage >= 90 ? "bg-destructive" : "bg-primary"}`}
                            style={{ width: `${usage}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between text-xs tabular-nums text-muted-foreground">
                          <span>{t("header.used", { tokens: formatTokens(tokenUsage.tokensUsed) })}</span>
                          <span>{t("header.limit", { tokens: formatTokens(tokenUsage.tokenLimit) })}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isFreePlan && (
                    <>
                      <DropdownMenuSeparator className="bg-border" />
                      <DropdownMenuItem onSelect={() => openUpgradeModal()} className={`${MENU_ITEM_CLASS} h-auto py-2`}>
                        <span className="flex-1">
                          <span className="block text-sm">{t("header.upgradeToPro")}</span>
                          <span className="block text-xs text-muted-foreground">
                            {t("header.fromMonthly", { price: yearlyMonthlyEquivalent.toLocaleString() })}
                          </span>
                        </span>
                        <ChevronRight strokeWidth={1.75} />
                      </DropdownMenuItem>
                    </>
                  )}

                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onSelect={() => navigate("/settings")} className={MENU_ITEM_CLASS}>
                    <Settings strokeWidth={1.75} />
                    {t("navigation.settings")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setFeedbackModalOpen(true)} className={MENU_ITEM_CLASS}>
                    <MessageSquare strokeWidth={1.75} />
                    {t("feedback.title")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onSelect={() => signOut()} className={MENU_ITEM_CLASS}>
                    <LogOut strokeWidth={1.75} />
                    {t("navigation.logout")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDeleteModalOpen(true)}
                    className={`${MENU_ITEM_CLASS} focus:bg-destructive/10 focus:text-destructive`}
                  >
                    <Trash2 strokeWidth={1.75} />
                    {t("header.deleteAccount")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      {/* Bottom tab bar (mobile) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid h-14 max-w-md grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const active = item.match(location.pathname);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none transition-colors duration-150 ${
                    active ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="max-w-full truncate px-1">{t(item.labelKey)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <FeedbackModal open={feedbackModalOpen} onOpenChange={setFeedbackModalOpen} />

      {/* Upgrade Modal */}
      <Dialog open={upgradeModalOpen} onOpenChange={(open) => (open ? openUpgradeModal() : closeUpgradeModal())}>
        <DialogPortal>
          <DialogPrimitive.Overlay className={MODAL_OVERLAY_CLASS} />
          <DialogPrimitive.Content
            className={MODAL_CONTENT_CLASS}
            aria-describedby="upgrade-subtitle"
            onOpenAutoFocus={(e) => {
              // Focus the dialog itself so no option starts with a focus ring
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
          >
            <div className="p-6 sm:p-8">
              <DialogPrimitive.Title className="font-serif text-2xl">{t("header.upgradeToPro")}</DialogPrimitive.Title>
              <p id="upgrade-subtitle" className="mt-1 text-sm text-muted-foreground">
                {t("header.upgradeSubtitle")}
              </p>

              {isLaunchPeriod && (
                <div className="mt-6 rounded-xl border border-border p-4 text-sm">
                  <p className="font-medium">
                    {t("header.launchPrice")}
                    <span className="ml-2 font-normal text-muted-foreground">{t("header.launchPeriod")}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("header.launchPriceNote")}</p>
                </div>
              )}

              {/* Billing toggle */}
              <div role="group" className="mt-6 inline-flex rounded-lg bg-muted p-1">
                {(["monthly", "yearly"] as const).map((cycle) => {
                  const selected = billingCycle === cycle;
                  return (
                    <button
                      key={cycle}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setBillingCycle(cycle)}
                      className={`h-9 rounded-md px-4 text-sm font-medium transition-[color,background-color,box-shadow] duration-150 ${
                        selected
                          ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cycle === "monthly" ? t("header.monthly") : t("header.yearly")}
                      {cycle === "yearly" && yearlyDiscount > 0 && (
                        <span className="ml-1.5 text-xs font-normal tabular-nums text-muted-foreground">
                          -{yearlyDiscount}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Price */}
              <div className="mt-6">
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-5xl tabular-nums">
                    ¥{(billingCycle === "yearly" ? yearlyMonthlyEquivalent : monthlyPrice).toLocaleString()}
                  </span>
                  <span className="text-muted-foreground">/ 月</span>
                  {isLaunchPeriod && (
                    <span className="text-muted-foreground line-through tabular-nums">
                      ¥
                      {(billingCycle === "yearly"
                        ? Math.floor(regularYearlyPrice / 12)
                        : regularMonthlyPrice
                      ).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm tabular-nums text-muted-foreground">
                  {billingCycle === "yearly" ? (
                    <>
                      {t("header.yearlyBilling", { price: yearlyPrice.toLocaleString() })}
                      {isLaunchPeriod && (
                        <span className="ml-2 line-through">¥{regularYearlyPrice.toLocaleString()}</span>
                      )}
                    </>
                  ) : (
                    t("header.monthlyBilling")
                  )}
                </p>
              </div>

              {/* Features */}
              <ul className="mt-6 divide-y divide-border border-y border-border">
                {PRO_FEATURE_KEYS.map((key) => (
                  <li key={key} className="flex items-center gap-3 py-3 text-sm">
                    <Check className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                    {t(`header.proFeatures.${key}`)}
                  </li>
                ))}
              </ul>

              <Button className="mt-6 h-11 w-full text-base" onClick={handleCheckout} disabled={isUpdatingPlan}>
                {isUpdatingPlan && <Loader2 className="size-4 animate-spin" />}
                {isUpdatingPlan ? t("common.processing") : t("header.startProPlan")}
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">{t("header.cancelAnytime")}</p>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>

      {/* Delete Account Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogPortal>
          <DialogPrimitive.Overlay className={MODAL_OVERLAY_CLASS} />
          <DialogPrimitive.Content className={MODAL_CONTENT_CLASS} aria-describedby="delete-account-note">
            <div className="p-6 sm:p-8">
              <DialogPrimitive.Title className="font-serif text-2xl">
                {t("header.deleteAccountConfirm")}
              </DialogPrimitive.Title>
              <p id="delete-account-note" className="mt-1 text-sm text-muted-foreground">
                {t("header.cannotUndo")}
              </p>

              <p className="mt-6 text-sm">{t("header.deleteWarning")}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
                <li>{t("header.deleteItems.history")}</li>
                <li>{t("header.deleteItems.vocabulary")}</li>
                <li>{t("header.deleteItems.profile")}</li>
                <li>{t("header.deleteItems.account")}</li>
              </ul>

              <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => setDeleteModalOpen(false)} disabled={isDeleting}>
                  {t("common.cancel")}
                </Button>
                <Button variant="destructive" onClick={handleDeleteAccount} disabled={isDeleting}>
                  {isDeleting && <Loader2 className="size-4 animate-spin" />}
                  {isDeleting ? t("header.deleting") : t("header.delete")}
                </Button>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </>
  );
}
