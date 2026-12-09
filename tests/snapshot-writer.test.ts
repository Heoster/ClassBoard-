import { describe, expect, it } from "vitest";
import { SnapshotWriter } from "../lib/cloud/snapshot-writer";

const deferred = () => {
  let resolve!: (revision: number) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<number>((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
};

describe("cloud snapshot writer", () => {
  it("serialises saves using the revision returned by the previous save", async () => {
    const calls: Array<[string, number]> = [];
    const first = deferred();
    const writer = new SnapshotWriter<string>(3, async (snapshot, revision) => {
      calls.push([snapshot, revision]);
      return snapshot === "first" ? first.promise : revision + 1;
    });
    const a = writer.enqueue("first");
    const b = writer.enqueue("second");
    await Promise.resolve();
    expect(calls).toEqual([["first", 3]]);
    first.resolve(4);
    await Promise.all([a.done, b.done]);
    expect(calls).toEqual([["first", 3], ["second", 4]]);
    expect(writer.isLatest(a.sequence)).toBe(false);
    expect(writer.isLatest(b.sequence)).toBe(true);
  });

  it("stops after a failure and retries only the newest snapshot", async () => {
    const calls: Array<[string, number]> = [];
    const first = deferred();
    const writer = new SnapshotWriter<string>(1, async (snapshot, revision) => {
      calls.push([snapshot, revision]);
      return snapshot === "first" ? first.promise : revision + 1;
    });
    const a = writer.enqueue("first");
    const b = writer.enqueue("latest");
    const failures = Promise.allSettled([a.done, b.done]);
    await Promise.resolve();
    first.reject(new Error("network failed"));
    await failures;
    expect(calls).toEqual([["first", 1]]);
    const retry = await writer.retry();
    await retry.done;
    expect(calls).toEqual([["first", 1], ["latest", 1]]);
  });
});
