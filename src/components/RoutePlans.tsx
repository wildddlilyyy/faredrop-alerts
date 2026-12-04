import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listSubscriptions,
  saveSubscription,
  type PlanName,
  type Subscription,
} from "@/lib/flight-api";

const PLANS: { name: PlanName; title: string; hint: string }[] = [
  { name: "tokyo", title: "台北 ✈ 東京", hint: "參考：近期最低約 NT$9,200" },
  { name: "seoul", title: "台北 ✈ 首爾", hint: "參考：近期最低約 NT$7,100" },
];

const formatTwd = (value: number) => `NT$${value.toLocaleString("en-US")}`;

function PlanCard({
  email,
  plan,
  subscription,
}: {
  email: string; // only separates the query cache per account
  plan: (typeof PLANS)[number];
  subscription: Subscription | undefined;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const inputId = `target-${plan.name}`;

  const mutation = useMutation({
    mutationFn: saveSubscription,
    onSuccess: async (_data, variables) => {
      setValue("");
      toast.success(`${plan.title} 目標價已設為 ${formatTwd(variables.target_price)}`);
      await queryClient.invalidateQueries({ queryKey: ["subscriptions", email] });
    },
    onError: () => toast.error("儲存失敗，請稍後再試。"),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const target = Number(value);
    if (!Number.isInteger(target) || target < 1 || target > 1_000_000) {
      toast.error("請輸入 1 到 1,000,000 之間的整數金額。");
      return;
    }
    mutation.mutate({ plan_name: plan.name, target_price: target });
  }

  return (
    <article className="rounded-2xl border border-border bg-background p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-foreground">{plan.title}</h3>
        {subscription && (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
            已訂閱
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {subscription ? `目前目標價 ${formatTwd(subscription.target_price)}` : plan.hint}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3">
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          {plan.title} 目標價（TWD）
        </label>
        <Input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="例如 9000"
        />
        <Button
          type="submit"
          className="w-full font-bold"
          disabled={mutation.isPending || value === ""}
        >
          {mutation.isPending ? "儲存中…" : subscription ? "更新目標價" : "開始追蹤"}
        </Button>
      </form>
    </article>
  );
}

export function RoutePlans({ email }: { email: string }) {
  const { data, isError } = useQuery({
    queryKey: ["subscriptions", email],
    queryFn: listSubscriptions,
    retry: 1,
  });

  return (
    <div className="px-6 py-8 sm:px-8">
      <p className="text-sm leading-6 text-muted-foreground">
        票價降到目標價或更低時，我們會寄 email 通知你。
      </p>
      {isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          暫時讀不到你的訂閱狀態，請重新整理再試。
        </p>
      )}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.name}
            email={email}
            plan={plan}
            subscription={data?.find((item) => item.plan_name === plan.name)}
          />
        ))}
      </div>
    </div>
  );
}
