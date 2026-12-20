export const FIRST_CODE_CREDITS = 14_000;
export const FOLLOWING_CODE_CREDITS = 20_000;
export const FIRST_CODE_MIN_CENTS = 100;
export const CREDITS_PER_STEP = 1000;
export const CENTS_PER_STEP = 5;
export const INVITE_BONUS_CREDITS = 900;
export const CREDITS_BY_REVIEW = { happy: 200, neutral: 100, angry: 0 };

export function codeCreditGoal(firstCode) {
  return firstCode ? FIRST_CODE_CREDITS : FOLLOWING_CODE_CREDITS;
}

export function discountCents(credits, firstCode = false) {
  const standard = Math.floor(credits / CREDITS_PER_STEP) * CENTS_PER_STEP;
  const minimum = firstCode && credits >= FIRST_CODE_CREDITS ? FIRST_CODE_MIN_CENTS : 0;
  return Math.max(standard, minimum);
}
