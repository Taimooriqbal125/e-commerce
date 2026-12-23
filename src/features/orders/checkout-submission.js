/** Owns one checkout key and keeps an uncertain order unchanged for retry. */
export function createCheckoutSubmission({ createKey, submit }) {
  let key;
  let pendingPayload = null;
  let inFlight = false;
  let completed = false;

  return {
    async submit(payload) {
      if (inFlight || completed) return null;
      inFlight = true;
      try {
        key ??= createKey();
        const request = pendingPayload ?? JSON.parse(JSON.stringify({ ...payload, idempotencyKey: key }));
        try {
          const result = await submit(request);
          pendingPayload = null;
          completed = true;
          return result;
        } catch (error) {
          pendingPayload = error?.code === 'ORDER_TIMEOUT' ? request : null;
          throw error;
        }
      } finally {
        inFlight = false;
      }
    },
    hasPendingRetry() {
      return Boolean(pendingPayload);
    },
  };
}
