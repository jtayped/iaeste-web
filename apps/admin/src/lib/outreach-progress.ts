import { monthState, type MemberOutreach } from "./analytics";

export interface Milestone {
  label: string;
  value: number;
  goal: number;
}

/**
 * Months in a row at the target. A month that asked for nothing is skipped
 * rather than counted as a miss, and so is the last one until it's met: it
 * still has days left.
 */
function streaks(months: MemberOutreach["months"], target: number) {
  let current = 0;
  let longest = 0;
  months.forEach((month, index) => {
    const state = monthState(month, target);
    if (state === "met") current += 1;
    else if (state === "short" && index < months.length - 1) current = 0;
    longest = Math.max(longest, current);
  });
  return { current, longest };
}

/** One person's campaign as a game: the month to fill, the streak, the goals. */
export function outreachProgress(outreach: MemberOutreach) {
  const { months, target, total, withLog } = outreach;
  const streak = streaks(months, target);
  const best = months.reduce<(typeof months)[number] | null>(
    (top, month) => (month.contacts > (top?.contacts ?? 0) ? month : top),
    null,
  );
  const milestones: Milestone[] = [
    { goal: 1, label: "primera empresa", value: total },
    { goal: 1, label: "primera nota", value: withLog },
    { goal: target, label: "un mes complet", value: best?.contacts ?? 0 },
    { goal: 10, label: "10 empreses", value: total },
    { goal: 3, label: "3 mesos seguits", value: streak.longest },
    { goal: 25, label: "25 empreses", value: total },
  ];
  return {
    best,
    milestones,
    month: months.at(-1) ?? null,
    streak: streak.current,
  };
}
