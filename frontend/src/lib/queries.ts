/**
 * Query keys and hooks (ARCHITECTURE §4). Every hook uses a key from queryKeys, so mutations can
 * invalidate exactly the views they make stale. Feature hooks are added phase by phase.
 */
export const queryKeys = {
  session: ["session"] as const,
};
