import { test } from "node:test";
import assert from "node:assert/strict";
import { activity, hit } from "../docs/assets/activity.js";
function fixture(at = "2026-12-13") {
  return {
    repos: 1,
    followers: 0,
    following: 0,
    at: at + "T12:00:00.000Z",
    days: Array.from({ length: 365 }, (_, i) => [
      new Date(Date.parse(at) + (i - 364) * 86400000)
        .toISOString()
        .slice(0, 10),
      0,
    ]),
  };
}
test("first and last day, leap year, Sunday and Saturday align", () => {
  for (const end of ["2026-12-13", "2026-12-12", "2024-06-07"]) {
    const d = fixture(end);
    d.days[0][1] = 5;
    d.days[364][1] = 3;
    const a = activity(d);
    assert.equal(a.total, 8);
    assert.equal(a.active, 2);
    assert.equal(a.last, 364);
    assert.equal(a.peak, 5);
    for (let j = 0; j < 371; j++) {
      const i = j - a.offset;
      assert.equal(
        hit(a, 70 + Math.floor(j / 7) * 20.8, 454 + (j % 7) * 17.6),
        i >= 0 && i < 365 ? i : -1,
      );
    }
  }
});
test("no activity, missing or duplicate days, negative counts", () => {
  const d = fixture();
  assert.equal(activity(d).last, -1);
  d.days[1][1] = -1;
  assert.throws(() => activity(d));
  d.days[1] = d.days[0];
  assert.throws(() => activity(d));
  d.days.pop();
  assert.throws(() => activity(d));
});
test("reject additional profile and calendar fields before rendering", () => {
  const d = fixture();
  assert.throws(() => activity({ ...d, repository: "fixture" }));
  assert.throws(() => activity({ ...d, at: "December 13, 2026" }));
  d.days[100].push("fixture");
  assert.throws(() => activity(d));
});
