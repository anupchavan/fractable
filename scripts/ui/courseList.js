/* ---------- rendering: course list ---------- */
import { $, el } from "../utils/dom.js";
import {
	state,
	searchQuery,
	selectCourse,
	courseTitle,
	visibleCourses,
	addCourseFromCatalog,
} from "../state.js";

export function renderCourseList() {
	const list = $("course-list");
	list.replaceChildren();
	const courses = visibleCourses();

	if (courses.length === 0 && !searchQuery.trim()) {
		list.append(
			el("p", "course-empty", "No courses yet — add one with +.")
		);
		return;
	}

	for (const c of courses) {
		const row = el("button", `course-row chip-${c.color}`);
		if (c.id === state.selectedId) row.classList.add("selected");
		row.append(el("span", "name", courseTitle(c)));
		row.append(el("span", "slot-tag", c.slot));
		row.addEventListener("click", () => {
			selectCourse(c.id === state.selectedId ? null : c.id);
		});
		list.append(row);
	}

	const q = searchQuery.trim().toLowerCase();
	if (q && window.COURSE_CATALOG) {
		const existingCodes = new Set(
			state.courses.map(c => (c.code || "").toUpperCase())
		);
		const catalogMatches = Object.values(window.COURSE_CATALOG)
			.filter(entry => {
				if (existingCodes.has(entry.code.toUpperCase())) return false;
				const haystack = [
					entry.code,
					entry.name,
					entry.instructors,
					entry.location,
					entry.slot,
				]
					.join(" ")
					.toLowerCase();
				return haystack.includes(q);
			})
			.slice(0, 10);

		if (catalogMatches.length > 0) {
			const hdr = el("div", "catalog-search-header", "Add from catalog:");
			hdr.style.cssText =
				"font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.6; margin: 12px 4px 6px 4px;";
			list.append(hdr);

			for (const cat of catalogMatches) {
				const row = el("button", "course-row catalog-row");
				row.style.cssText =
					"border: 1px dashed var(--border, #ccc); opacity: 0.85;";
				const titleSpan = el(
					"span",
					"name",
					`${cat.code} — ${cat.name || "Untitled"}`
				);
				const slotSpan = el(
					"span",
					"slot-tag",
					cat.slot ? `+ ${cat.slot.toUpperCase()}` : "+ Add"
				);
				row.append(titleSpan);
				row.append(slotSpan);
				row.addEventListener("click", () => {
					addCourseFromCatalog(cat);
				});
				list.append(row);
			}
		} else if (courses.length === 0) {
			list.append(
				el(
					"p",
					"course-empty",
					"No matches found in timetable or course catalog."
				)
			);
		}
	}
}
