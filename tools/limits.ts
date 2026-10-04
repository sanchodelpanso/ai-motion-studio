// A run that stops because the engine's plan has run out (Claude's usage limit on a subscription, a quota) is
// not a broken run: say so plainly, so the creator waits for the limit to reset rather than hunting for a bug.

const LIMIT = /usage limit|limit reached|hit your limit|rate limit|quota|out of credits|credit balance/i;

/** A run's error as the creator should read it. */
export function explainFailure(message: string): string {
  return LIMIT.test(message) ? `The engine's usage limit was reached, so the run stopped: ${message} What was saved before that is kept; run it again once the limit resets.` : message;
}
