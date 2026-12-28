export const maxAttempts = 5;

export function nextState({ outcome, status }, attempts, now = Date.now()) {
  if (outcome === "success") return { state: "delivered", due: null };
  if (["removed", "inactive", "changed"].includes(outcome)) return { state: "skipped", due: null };
  const transient = ["timeout", "network_error"].includes(outcome) ||
    [408, 425, 429].includes(status) || (status >= 500 && status <= 599);
  if (!transient || attempts >= maxAttempts) return { state: "dead", due: null };
  return { state: "retrying", due: new Date(now + 5000 * 2 ** (attempts - 1)) };
}
