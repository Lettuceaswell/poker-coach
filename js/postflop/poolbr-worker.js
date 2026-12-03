// Worker for the pool best-response engine. In: {id, spot, opts}. Out: {id, progress} ... {id, result} | {id, error}.
// opts must be plain data (no policy function): toy mode is synchronous only.
import { brAnswerAsync } from './poolbr.js';
self.onmessage = async (ev) => {
  const { id, spot, opts } = ev.data || {};
  try {
    const result = await brAnswerAsync(spot, { ...(opts || {}), onProgress: (f) => self.postMessage({ id, progress: f }) });
    self.postMessage({ id, result });
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e) });
  }
};
