import type { AppData } from "../types";
import { formatMoney, projectBudget } from "../lib/finance";

interface EffectProps {
  data: AppData;
  /** What saving would change, or null while there is nothing to save. */
  patch: Partial<AppData> | null;
  /** The bill being saved is due after payday. */
  late?: boolean;
}

/** What saving will do to the number, said before you save. */
export default function Effect({ data, patch, late }: EffectProps) {
  const now = projectBudget(data).safeToSpend;
  const next = patch ? projectBudget({ ...data, ...patch }).safeToSpend : now;
  const short = next < 0;
  return (
    <p className="effect" role="status">
      <span>
        {next !== now ? (
          <>
            {short ? "You will be short by" : "Safe to spend becomes"} <b>{formatMoney(Math.abs(next))}</b>
          </>
        ) : patch && late ? (
          "It is due after payday, so it does not count yet."
        ) : short ? (
          `You are short by ${formatMoney(-next)} right now`
        ) : (
          `${formatMoney(next)} is safe to spend right now`
        )}
      </span>
    </p>
  );
}
