export interface DistributionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  flush(): Promise<void>;
}

let installed: DistributionStorage | undefined;
export const installDistributionStorage = (storage: DistributionStorage) => { installed = storage; };
export const distributionStorage = () => installed;

/** Serial writes retain the newest value after failures and cannot finish out of order. */
export async function createHostStorage(host: { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> }, key: string): Promise<DistributionStorage> {
  let value = await host.getItem(key);
  let revision = 0, savedRevision = 0;
  let active: Promise<void> | undefined;
  const flush = (): Promise<void> => {
    if (active) return active;
    active = (async () => {
      while (savedRevision < revision) {
        const writing = revision;
        await host.setItem(key, value!);
        savedRevision = writing;
      }
    })().finally(() => { active = undefined; });
    return active;
  };
  return { getItem: requested => requested === key ? value : null,
    setItem(requested, next) {
      if (requested !== key) throw new Error('Unexpected save key');
      value = next; revision++;
      void flush().catch(() => { /* Retain dirty state for the next flush. */ });
    }, flush };
}
