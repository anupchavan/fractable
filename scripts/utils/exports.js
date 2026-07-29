import { state } from "../state.js";
import { isCourseActiveInSegment } from "../constants.js";
import { dateRangeOf, timingsOf } from "./schedule.js";

export function firstOccurrence(startDateStr, dayName) {
	const dayIdx = {
		Sunday: 0,
		Monday: 1,
		Tuesday: 2,
		Wednesday: 3,
		Thursday: 4,
		Friday: 5,
		Saturday: 6,
	};
	const d = new Date(startDateStr + "T00:00:00");
	d.setDate(d.getDate() + ((dayIdx[dayName] - d.getDay() + 7) % 7));
	return d;
}

export function icsStamp(date, time) {
	const p = n => String(n).padStart(2, "0");
	return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}T${time.replace(":", "")}00`;
}

export function eachEvent(cb) {
	for (const c of state.courses) {
		if (!isCourseActiveInSegment(c, state.segmentFilter)) continue;
		const range = dateRangeOf(c);
		for (const [day, start, end] of timingsOf(c)) {
			const first = firstOccurrence(range.start, day);
			if (first > new Date(range.end + "T23:59:59")) continue;
			cb(c, first, start, end, range);
		}
	}
}

export const icsEscape = t =>
	String(t)
		.replace(/\\/g, "\\\\")
		.replace(/;/g, "\\;")
		.replace(/,/g, "\\,")
		.replace(/\r?\n/g, "\\n");

export function clipText(ctx, text, max) {
	if (ctx.measureText(text).width <= max) return text;
	let t = text;
	while (t.length > 1 && ctx.measureText(t + "…").width > max)
		t = t.slice(0, -1);
	return t + "…";
}
