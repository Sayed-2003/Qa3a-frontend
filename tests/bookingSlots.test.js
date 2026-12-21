import test from "node:test";
import assert from "node:assert/strict";
import { bookingOptions, commonSlots, timeOptions, weeklyDates } from "../src/utils/bookingSlots.js";
import { CONFLICT, rangeError } from "../src/utils/bookingTime.js";

const slot = (startTime, endTime) => ({ startTime, endTime });

test("weekly dates cross year boundaries", () => {
  assert.deepEqual(weeklyDates("2026-12-28", 2), ["2026-12-28", "2027-01-04"]);
});

test("repeating bookings keep gaps and exclude touching intervals", () => {
  assert.deepEqual(commonSlots([
    [slot("08:00", "10:00"), slot("11:00", "12:00")],
    [slot("09:00", "11:30"), slot("12:00", "15:00")],
  ]), [slot("09:00", "10:00"), slot("11:00", "11:30")]);
});

test("one fully booked week rules out a recurring booking", () => {
  assert.deepEqual(commonSlots([[slot("08:00", "22:00")], []]), []);
});

test("options preserve exact boundaries and include quarter hours only inside them", () => {
  assert.deepEqual(timeOptions(slot("09:07", "09:32")), ["09:07", "09:15", "09:30", "09:32"]);
  assert.deepEqual(timeOptions(slot("21:55", "22:00")), ["21:55", "22:00"]);
});

test("calendar selections keep exact minutes within a free period", () => {
  const slots = [slot("09:00", "09:45")];
  const { starts, ends } = bookingOptions(slots, 9 * 60 + 5, "09:07", "09:33");
  assert.deepEqual(starts, ["09:07", "09:15", "09:30"]);
  assert.deepEqual(ends, ["09:15", "09:30", "09:33", "09:45"]);
  assert.deepEqual(bookingOptions(slots, 9 * 60 + 8, "09:07", "09:33").ends, []);
});

test("the booking form and validation both reject a gap in a later week", () => {
  const freeSlots = commonSlots([
    [slot("09:00", "11:00")],
    [slot("09:00", "09:40"), slot("10:20", "11:00")],
  ]);
  const schedule = { freeSlots, classroom: { status: "active" }, operatingHours: slot("08:00", "22:00") };
  const { starts, ends } = bookingOptions(freeSlots, 0, "09:15", "10:30");
  assert.deepEqual(ends, ["09:30", "09:40"]);
  assert.equal(starts.includes("10:00"), false);
  assert.equal(rangeError(schedule, "09:15", "10:30"), CONFLICT);
  assert.equal(rangeError(schedule, "09:15", "09:40"), "");
});
