/* ---------- schedule helpers ---------- */
import {
	SLOT_TIMES,
	COLUMNS,
	segmentRange,
	segmentOverlap,
} from "../constants.js";

export const toMin = t => {
	if (!t || typeof t !== "string") return 540;
	let str = t.trim().toLowerCase();
	if (str.includes("-")) str = str.split("-")[0].trim();
	if (str.includes("to")) str = str.split("to")[0].trim();

	const isPM = str.includes("pm");
	const isAM = str.includes("am");
	str = str.replace(/am|pm/g, "").trim();

	const parts = str.split(":").map(x => parseInt(x, 10));
	let h = isNaN(parts[0]) ? 9 : parts[0];
	let m = isNaN(parts[1]) ? 0 : parts[1];

	if (isPM && h < 12) h += 12;
	if (isAM && h === 12) h = 0;
	if (!isPM && !isAM && h >= 1 && h <= 7) h += 12;

	return h * 60 + m;
};

export const minToTimeStr = mins => {
	if (isNaN(mins)) mins = 540;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export const timingsOf = course => {
	if (
		course &&
		course.slot === "custom" &&
		Array.isArray(course.customTimings)
	) {
		return course.customTimings;
	}
	return (course && SLOT_TIMES[course.slot]) || [];
};

export function dateRangeOf(course) {
	const seg = segmentRange(course.segment);
	return {
		start: course.startDate || seg.start,
		end: course.endDate || seg.end,
	};
}

export function coursesOverlap(a, b) {
	if (!segmentOverlap(a.segment, b.segment)) return false;
	const ra = dateRangeOf(a),
		rb = dateRangeOf(b);
	if (ra.start > rb.end || rb.start > ra.end) return false;
	for (const [da, sa, ea] of timingsOf(a)) {
		for (const [db, sb, eb] of timingsOf(b)) {
			if (da !== db) continue;
			if (toMin(sa) < toMin(eb) && toMin(sb) < toMin(ea)) return true;
		}
	}
	return false;
}

// map a timing to grid columns; returns [firstCol, lastCol]
export function timingColumns(start, end) {
	const s = toMin(start),
		e = toMin(end);
	let first = -1,
		last = -1;
	COLUMNS.forEach((c, i) => {
		if (toMin(c.start) < e && s < toMin(c.end)) {
			if (first === -1) first = i;
			last = i;
		}
	});
	if (first !== -1) return [first, last];

	let minDiff = Infinity,
		best = 0;
	COLUMNS.forEach((c, i) => {
		const diff = Math.abs(toMin(c.start) - s);
		if (diff < minDiff) {
			minDiff = diff;
			best = i;
		}
	});
	return [best, best];
}
