export const cartStorageKey = 'phinix.spatial.testcart.v1';
const recoveryKey = 'phinix.spatial.previous-receipt.v1';

type PreviousReceipt = { attemptId: string; reference: string };

function receiptProof(value: unknown): PreviousReceipt | undefined {
  if (!value || typeof value !== 'object') return;
  const { attemptId, reference } = value as Partial<PreviousReceipt>;
  if (typeof attemptId === 'string' && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(attemptId) &&
      typeof reference === 'string' && /^TEST-[a-f\d]{16}$/i.test(reference)) return { attemptId, reference };
}

// The old cart kept just the latest receipt. Copy its proof before the next checkout replaces it.
export function rememberPreviousReceipt(): PreviousReceipt | undefined {
  try {
    const saved = localStorage.getItem(recoveryKey);
    if (saved !== null) return receiptProof(JSON.parse(saved));
    const cart = JSON.parse(localStorage.getItem(cartStorageKey) ?? 'null');
    const previous = receiptProof(cart?.receipt);
    localStorage.setItem(recoveryKey, JSON.stringify(previous ?? null));
    return previous;
  } catch {
    // History itself is loaded from the account even if local storage is unavailable.
    return;
  }
}

export async function recoverSavedOrder(): Promise<void> {
  const proof = rememberPreviousReceipt();
  if (!proof) return;
  const response = await fetch('/api/checkout/orders/recover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proof),
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 401) return;
  if (!response.ok && response.status !== 404) throw new Error('Bestätigung konnte nicht übernommen werden.');
  try { localStorage.setItem(recoveryKey, 'null'); } catch { /* Safe to retry on the next visit. */ }
}
