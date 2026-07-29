/* ---------- rendering: agenda ---------- */
import { $, el } from "../utils/dom.js";
import { state, selectCourse, courseTitle } from "../state.js";
import { DAYS } from "../constants.js";
import { placementsByDay } from "../utils/timetable.js";
import { toMin } from "../utils/schedule.js";

export function renderAgenda() {
	const root = $("agenda-view");
	root.replaceChildren();
	const wrap = el("div", "agenda");
	const byDay = placementsByDay();

	DAYS.forEach(day => {
		const block = el("div", "agenda-day");
		block.append(el("h3", "", day));
		const items = byDay[day].sort(
			(x, y) => toMin(x.start) - toMin(y.start)
		);
		if (items.length === 0) {
			block.append(el("p", "agenda-empty", "No classes."));
		}
		for (const p of items) {
			const c = p.course;
			const item = el("button", `agenda-item chip-${c.color}`);
			if (c.id === state.selectedId) item.classList.add("selected");
			item.append(el("span", "a-time", `${p.start}–${p.end}`));
			item.append(el("span", "a-name", courseTitle(c)));
			const meta = [c.code && c.name ? c.code : "", c.location]
				.filter(Boolean)
				.join(" · ");
			if (meta) item.append(el("span", "a-meta", meta));
			item.addEventListener("click", () => {
				selectCourse(c.id);
			});
			block.append(item);
		}
		wrap.append(block);
	});
	root.append(wrap);
}
