import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FoxFace } from "@/components/FoxFace";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMessages } from "@/lib/i18n";
import {
  cancelSubscription,
  listSubscriptions,
  saveSubscription,
  type PlanName,
  type Subscription,
} from "@/lib/flight-api";

const PLANS: PlanName[] = ["tokyo", "seoul"];

const formatTwd = (value: number) => `NT$${value.toLocaleString("en-US")}`;

function PlanCard({
  email,
  plan,
  subscription,
}: {
  email: string; // only separates the query cache per account
  plan: PlanName;
  subscription: Subscription | undefined;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const t = useMessages().dashboard;
  const { title, hint } = t.plans[plan];
  const inputId = `target-${plan}`;

  const mutation = useMutation({
    mutationFn: saveSubscription,
    onSuccess: async (_data, variables) => {
      setValue("");
      toast.success(t.saved(title, formatTwd(variables.target_price)));
      await queryClient.invalidateQueries({ queryKey: ["subscriptions", email] });
    },
    onError: () => toast.error(t.saveFailed),
  });

  const cancellation = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: async () => {
      toast.success(t.cancelled(title));
      await queryClient.invalidateQueries({ queryKey: ["subscriptions", email] });
    },
    onError: () => toast.error(t.cancelFailed),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const target = Number(value);
    if (!Number.isInteger(target) || target < 1 || target > 1_000_000) {
      toast.error(t.invalidTarget);
      return;
    }
    mutation.mutate({ plan_name: plan, target_price: target });
  }

  return (
    <article className="rounded-2xl border border-border bg-background p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {subscription ? <FoxFace mood="watching" className="h-11 w-auto" /> : null}
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
        </div>
        {subscription && (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
            {t.subscribed}
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {subscription ? t.currentTarget(formatTwd(subscription.target_price)) : hint}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3">
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          {t.targetLabel(title)}
        </label>
        <Input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t.placeholder}
        />
        <Button
          type="submit"
          className="w-full font-bold"
          disabled={mutation.isPending || value === ""}
        >
          {mutation.isPending ? t.saving : subscription ? t.update : t.start}
        </Button>
      </form>

      {subscription ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="mt-2 w-full text-muted-foreground"
              disabled={cancellation.isPending}
            >
              {cancellation.isPending ? t.cancelling : t.cancel}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t.cancelTitle(title)}</AlertDialogTitle>
              <AlertDialogDescription>{t.cancelText}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t.cancelKeep}</AlertDialogCancel>
              <AlertDialogAction onClick={() => cancellation.mutate(plan)}>
                {t.cancel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </article>
  );
}

export function RoutePlans({ email }: { email: string }) {
  const t = useMessages().dashboard;
  const { data, isError } = useQuery({
    queryKey: ["subscriptions", email],
    queryFn: listSubscriptions,
    retry: 1,
  });

  return (
    <div className="px-6 py-8 sm:px-8">
      <p className="text-sm leading-6 text-muted-foreground">{t.explain}</p>
      {isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t.loadFailed}
        </p>
      )}
      {data?.length === 0 ? (
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-panel p-4">
          <FoxFace mood="sleeping" className="h-20 w-auto" />
          <div>
            <p className="font-bold text-foreground">{t.emptyTitle}</p>
            <p className="text-sm text-muted-foreground">{t.emptyText}</p>
          </div>
        </div>
      ) : null}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan}
            email={email}
            plan={plan}
            subscription={data?.find((item) => item.plan_name === plan)}
          />
        ))}
      </div>
    </div>
  );
}
