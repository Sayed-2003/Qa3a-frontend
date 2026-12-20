import test from "node:test";
import assert from "node:assert/strict";
import { commonSlots, timeOptions, weeklyDates } from "../src/utils/bookingSlots.js";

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
