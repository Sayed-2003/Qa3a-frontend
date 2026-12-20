export function weeklyDates(date, weeks) {
  const day = new Date(date);
  return Array.from({ length: weeks }, () => {
    const value = day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 7);
    return value;
  });
}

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
