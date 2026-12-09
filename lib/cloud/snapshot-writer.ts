/** Serialises snapshots for one document and stops after any uncertain failure. */
export class SnapshotWriter<T> {
  private tail: Promise<void> = Promise.resolve();
  private failure: Error | null = null;
  private latest: T | undefined;
  private sequence = 0;

  constructor(private revision: number, private write: (snapshot: T, revision: number) => Promise<number>) {}

  enqueue(snapshot: T): { sequence: number; done: Promise<void> } {
    this.latest = snapshot;
    const sequence = ++this.sequence;
    const done = this.tail.then(async () => {
      if (this.failure) throw this.failure;
      try {
        this.revision = await this.write(snapshot, this.revision);
      } catch (error) {
        this.failure = error instanceof Error ? error : new Error("Cloud save failed");
        throw this.failure;
      }
    });
    // Keep the queue drainable, while returning the original rejection to callers.
    this.tail = done.catch(() => {});
    return { sequence, done };
  }

  isLatest(sequence: number) { return sequence === this.sequence; }

  async retry(): Promise<{ sequence: number; done: Promise<void> }> {
    await this.tail;
    if (this.latest === undefined) throw new Error("There is no snapshot to retry.");
    this.failure = null;
    return this.enqueue(this.latest);
  }
}
