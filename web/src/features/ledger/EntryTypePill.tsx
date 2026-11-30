import { useT } from "../../lib/i18n/LocalizationProvider";
import { StatusPill } from "../../shared/ui/StatusPill";
import type { LedgerEntry } from "./ledgerMath";

const TONE = { adjustment: "neutral", charge: "warn", claim: "good", credit: "good" } as const;
const LABEL = { adjustment: "balance.adjustment", charge: "balance.mealCharge", claim: "balance.claim", credit: "balance.credit" } as const;

export function EntryTypePill({ entry }: { entry: LedgerEntry }) {
  const { t } = useT();
  const type = entry.EntryType && entry.EntryType in LABEL ? entry.EntryType : "credit";
  return <StatusPill tone={TONE[type]}>{t(LABEL[type])}</StatusPill>;
}
