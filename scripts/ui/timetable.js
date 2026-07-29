/* ---------- rendering: timetable ---------- */
import { $, el } from "../utils/dom.js";
import { state, selectCourse, courseTitle } from "../state.js";
import { DAYS, DAY_ABBR, DAY_SHORT, COLUMNS } from "../constants.js";
import {
	placementsByDay,
	dayBlocks,
	blockInfo,
	gridColumn,
} from "../utils/timetable.js";

export function renderTimetable() {
	const root = $("timetable-view");
	root.replaceChildren();
	const grid = el("div", "timetable");

	// header row
	grid.append(el("div", "tt-corner"));
	COLUMNS.forEach((c, i) => {
		const h = el("div", "tt-time");
		h.append(el("span", "", c.start), el("span", "", c.end));
		if (i === 4) {
			// insert lunch header gap before afternoon columns
			grid.append(el("div", "tt-corner"));
		}
		grid.append(h);
	});

	// lunch column spans all day rows
	const lunch = el("div", "tt-lunch", "Lunch");
	lunch.style.gridColumn = "6";
	lunch.style.gridRow = "2 / span 5";
	grid.append(lunch);

	const byDay = placementsByDay();

	DAYS.forEach(day => {
		grid.append(el("div", "tt-day", DAY_ABBR[day]));
		const placements = byDay[day];

		for (const [first, last] of dayBlocks(day, placements)) {
			grid.append(renderBlock(day, first, last, placements));
		}
	});

	root.append(grid);
}

export function renderBlock(day, first, last, placements) {
	const cell = el("div", "tt-cell");
	cell.style.gridColumn = `${gridColumn(first)} / span ${last - first + 1}`;

	const { label, entries } = blockInfo(day, first, last, placements);
	cell.append(el("span", "slot-letter", label));

	if (entries.length === 1) {
		const c = entries[0].p.course;
		cell.classList.add("occupied", `chip-${c.color}`);
		if (c.id === state.selectedId) cell.classList.add("selected");
		cell.addEventListener("click", e => {
			if (
				e.target === cell ||
				e.target.classList.contains("slot-letter")
			) {
				selectCourse(c.id);
			}
		});
	}

	for (const { p, conflict } of entries) {
		const c = p.course;
		const chip = el("button", `tt-chip chip-${c.color}`);
		if (c.id === state.selectedId) chip.classList.add("selected");
		if (conflict) chip.classList.add("conflict");
		if (c.name) {
			chip.append(el("span", "cname", c.name));
		} else {
			chip.append(el("span", "cname", c.code || "Untitled"));
		}
		if (c.location) chip.append(el("span", "cloc", c.location));
		if (
			c.slot === "custom" ||
			p.start !== COLUMNS[p.cols?.[0]]?.start ||
			p.end !== COLUMNS[p.cols?.[1]]?.end
		) {
			chip.append(el("span", "cloc", `${p.start}–${p.end}`));
		}
		if (c.name && c.code) chip.append(el("span", "code", c.code));
		chip.title =
			`${courseTitle(c)}\n${DAY_SHORT[day]} ${p.start}–${p.end}` +
			(c.location ? `\n${c.location}` : "") +
			(conflict ? "\n⚠ Overlaps another course" : "");
		chip.addEventListener("click", e => {
			e.stopPropagation();
			selectCourse(c.id);
		});
		cell.append(chip);
	}
	return cell;
}
