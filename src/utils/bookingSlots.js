import { minutes } from './bookingTime.js'
export { weeklyDates } from './bookingTime.js'

// Each weekly occurrence must fit inside a single uninterrupted free period.
export function commonSlots(days) {
  return days.reduce((slots, day) => slots.flatMap((slot) =>
    day.filter((other) => other.startTime < slot.endTime && other.endTime > slot.startTime)
      .map((other) => ({
        startTime: slot.startTime > other.startTime ? slot.startTime : other.startTime,
        endTime: slot.endTime < other.endTime ? slot.endTime : other.endTime,
      }))
  ));
}

export function timeOptions({ startTime, endTime }) {
  const [hour, minute] = startTime.split(":").map(Number);
  const start = hour * 60 + minute;
  const options = [startTime];
  for (let t = start + 15 - start % 15; t < 1440; t += 15) {
    const time = String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
    if (time >= endTime) break;
    options.push(time);
  }
  return [...options, endTime];
}

// The calendar can supply exact minutes between the regular quarter-hour options.
export function bookingOptions(slots, earliest, startTime, endTime) {
  const starts = slots.flatMap((slot) => timeOptions(slot).slice(0, -1))
    .filter((time) => minutes(time) >= earliest)
  const selected = slots.find((slot) => slot.startTime <= startTime && startTime < slot.endTime)
  if (!selected || !(minutes(startTime) >= earliest)) return { starts, ends: [] }
  if (!starts.includes(startTime)) starts.push(startTime)
  const ends = timeOptions(selected).filter((time) => time > startTime)
  if (startTime < endTime && endTime <= selected.endTime && Number.isFinite(minutes(endTime)) && !ends.includes(endTime)) {
    ends.push(endTime)
  }
  return { starts: starts.sort(), ends: ends.sort() }
}
