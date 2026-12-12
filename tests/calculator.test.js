const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calculate } = require("../lib/calculator");
const { validate } = require("../lib/validate");

function plan(episodes, episodeLength, hoursPerDay, startDate = "2026-12-11") {
    return calculate({ episodes, episodeLength, hoursPerDay, startDate });
}

test("24 episodes of 45 minutes at 3 hours per day", () => {
    assert.deepEqual(plan(24, 45, 3), { totalMinutes: 1080, hours: 18, minutes: 0, days: 6, finishDate: "2026-12-16", category: "week" });
});
test("5 episodes of 35 minutes at 1 hour per day", () => {
    assert.deepEqual(plan(5, 35, 1), { totalMinutes: 175, hours: 2, minutes: 55, days: 3, finishDate: "2026-12-13", category: "week" });
});
test("one day finishes on the start date", () => {
    assert.equal(plan(1, 45, 1).finishDate, "2026-12-11");
    assert.equal(plan(1, 45, 1).category, "weekend");
});
test("exactly two days is weekend", () => {
    assert.equal(plan(4, 60, 2).days, 2);
    assert.equal(plan(4, 60, 2).category, "weekend");
});
test("three days is week", () => assert.equal(plan(5, 60, 2).category, "week"));
test("seven days is week", () => assert.equal(plan(7, 60, 1).category, "week"));
test("eight days is long run", () => assert.equal(plan(8, 60, 1).category, "long run"));
test("date crosses month and year", () => assert.equal(plan(3, 60, 1, "2026-12-31").finishDate, "2027-01-02"));
test("leap day and fractional daily hours", () => assert.equal(plan(3, 30, 0.5, "2028-02-28").finishDate, "2028-03-01"));
test("validation converts valid form fields", () => {
    assert.deepEqual(validate({ episodes: "24", episodeLength: "45", hoursPerDay: "3", startDate: "2026-12-11" }), { ok: true, values: { episodes: 24, episodeLength: 45, hoursPerDay: 3, startDate: "2026-12-11" }, errors: {} });
});
test("validation returns all invalid fields together", () => {
    const result = validate({ episodes: "", episodeLength: "-1", hoursPerDay: "25", startDate: "2026-02-30" });
    assert.equal(result.ok, false);
    assert.deepEqual(Object.keys(result.errors), ["episodes", "episodeLength", "hoursPerDay", "startDate"]);
});
