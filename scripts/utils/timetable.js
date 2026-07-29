/* ---------- timetable grid math & placement calculations ---------- */
import { state } from "../state.js";
import { DAYS, BASE_GRID, isCourseActiveInSegment } from "../constants.js";
import { timingsOf, timingColumns, coursesOverlap } from "./schedule.js";

export function placementsByDay() {
	// day -> list of {course, start, end, cols:[first,last]|null}
	const byDay = Object.fromEntries(DAYS.map(d => [d, []]));
	for (const c of state.courses) {
		if (!isCourseActiveInSegment(c, state.segmentFilter)) continue;
		for (const [day, start, end] of timingsOf(c)) {
			if (!byDay[day]) continue;
			byDay[day].push({
				course: c,
				start,
				end,
				cols: timingColumns(start, end),
			});
		}
	}
	return byDay;
}

// merged blocks per side (morning cols 0..3, afternoon 4..5) as [first, last] pairs
export function dayBlocks(day, placements) {
	const blocks = [];
	for (const [lo, hi] of [
		[0, 3],
		[4, 5],
	]) {
		const group = [];
		for (let i = lo; i <= hi; i++) group[i] = i;
		const mergeRange = (a, b) => {
			const target = group[Math.max(a, lo)];
			for (let i = Math.max(a, lo); i <= Math.min(b, hi); i++)
				group[i] = target;
		};
		for (const p of placements) {
			if (!p.cols) continue;
			const [f, l] = p.cols;
			if (l < lo || f > hi) continue;
			mergeRange(f, l);
		}
		let i = lo;
		while (i <= hi) {
			let j = i;
			while (j + 1 <= hi && group[j + 1] === group[i]) j++;
			blocks.push([i, j]);
			i = j + 1;
		}
	}
	return blocks;
}

export function blockInfo(day, first, last, placements) {
	const here = placements.filter(
		p => p.cols && p.cols[1] >= first && p.cols[0] <= last
	);
	let label;
	if (here.length) {
		label = here[0].course.slot;
	} else {
		const letters = new Set();
		for (let i = first; i <= last; i++) letters.add(BASE_GRID[day][i]);
		label = [...letters].join("/");
	}
	const entries = here.map(p => ({
		p,
		conflict: here.some(o => o !== p && coursesOverlap(p.course, o.course)),
	}));
	return { label, entries };
}

// grid column index for a slot column (day col is 1, lunch sits at 6)
export const gridColumn = col => (col <= 3 ? col + 2 : col + 3);
