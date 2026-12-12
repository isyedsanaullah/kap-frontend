// src/utils/offlineSyncReplay.js
export async function replayQueueSafely(queue, { fetchFn = fetch } = {}) {
  let anyFailed = false;
  let suspended = false;
  let statusReason = null;

  let entry;
  while ((entry = await queue.shiftRequest())) {
    try {
      const response = await fetchFn(entry.request.clone());
      if (response.status === 403) {
        try {
          const data = await response.clone().json();
          if (data?.statusReason || data?.message) {
            statusReason = data.statusReason || data.message;
          }
        } catch {
          // Non-JSON 403 body
        }
        await queue.unshiftRequest(entry);
        anyFailed = true;
        suspended = true;
        break;
      }
      if (response.status >= 500) {
        await queue.unshiftRequest(entry);
        anyFailed = true;
        break;
      }
    } catch {
      await queue.unshiftRequest(entry);
      anyFailed = true;
      break;
    }
  }

  return { anyFailed, suspended, statusReason };
}
