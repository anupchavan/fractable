/* ---------- catalog auto-lookup & field wiring ---------- */
import { $, el } from "../utils/dom.js";
import { confirmDialog } from "../ui/dom.js";
import { state, save, selectedCourse, courseTitle } from "../state.js";
import { SLOT_TIMES, SEGMENTS, DEFAULT_SLOT_COLOR } from "../constants.js";
import {
	fillSlotSelect,
	fillSegmentSelect,
	renderDetails,
} from "../ui/detailsPanel.js";
import { renderCourseList } from "../ui/courseList.js";
import { renderViews, renderAll } from "../ui/shell.js";

export function lookupAndFillCourseCode(code) {
	if (!window.COURSE_CATALOG) return false;
	const cleanCode = (code || "").trim().toUpperCase();
	const entry = window.COURSE_CATALOG[cleanCode];
	if (!entry) return false;

	const c = selectedCourse();
	if (!c) return false;

	c.code = entry.code || cleanCode;
	if (entry.name) c.name = entry.name;
	if (entry.instructors !== undefined) c.instructors = entry.instructors;
	if (entry.location !== undefined) c.location = entry.location;
	const normSlot = (entry.slot || "").toLowerCase();
	if (normSlot && (SLOT_TIMES[normSlot] || normSlot === "custom")) {
		c.slot = normSlot;
		if (!c.colorCustom) c.color = DEFAULT_SLOT_COLOR[c.slot] || c.color;
	}
	if (entry.segment && SEGMENTS.includes(entry.segment)) {
		c.segment = entry.segment;
	}
	c.dateModified = new Date().toISOString();
	save();
	renderDetails();
	renderCourseList();
	renderViews();
	return true;
}

export function fillCourseCatalogDatalist() {
	const datalist = $("course-catalog-list");
	if (!datalist || !window.COURSE_CATALOG) return;
	datalist.replaceChildren();
	for (const code in window.COURSE_CATALOG) {
		const entry = window.COURSE_CATALOG[code];
		const opt = document.createElement("option");
		opt.value = entry.code;
		opt.label = `${entry.code} — ${entry.name}${entry.instructors ? " (" + entry.instructors + ")" : ""}`;
		datalist.appendChild(opt);
	}
}

export function bindField(id, key) {
	const input = $(id);
	input.addEventListener("input", () => {
		const c = selectedCourse();
		if (!c || input.value.trim() === "") return; // model keeps the last present value
		c[key] = input.value;
		c.dateModified = new Date().toISOString();

		if (key === "code") {
			lookupAndFillCourseCode(input.value);
		}

		save();
		renderCourseList();
		renderViews();
	});
	input.addEventListener("blur", () => {
		const c = selectedCourse();
		if (c && input.value.trim() === "") input.value = c[key];
		if (key === "code") {
			lookupAndFillCourseCode(input.value);
		}
	});
}

export function setupDetails() {
	fillSlotSelect();
	fillSegmentSelect();
	fillCourseCatalogDatalist();

	bindField("f-code", "code");
	bindField("f-name", "name");
	bindField("f-instructors", "instructors");
	bindField("f-location", "location");

	$("f-slot").addEventListener("change", () => {
		const c = selectedCourse();
		if (!c) return;
		const oldSlot = c.slot;
		c.slot = $("f-slot").value;
		if (
			c.slot === "custom" &&
			(!Array.isArray(c.customTimings) || c.customTimings.length === 0)
		) {
			const prevTimings = SLOT_TIMES[oldSlot];
			if (prevTimings && prevTimings.length > 0) {
				c.customTimings = JSON.parse(JSON.stringify(prevTimings));
			} else {
				c.customTimings = [
					["Monday", "09:00", "09:55"],
					["Wednesday", "09:00", "09:55"],
				];
			}
		}
		if (!c.colorCustom) c.color = DEFAULT_SLOT_COLOR[c.slot] || c.color;
		save();
		renderAll();
	});

	const addCustomBtn = $("add-custom-session");
	if (addCustomBtn) {
		addCustomBtn.addEventListener("click", () => {
			const c = selectedCourse();
			if (!c || c.slot !== "custom") return;
			if (!Array.isArray(c.customTimings)) c.customTimings = [];
			c.customTimings.push(["Monday", "14:30", "15:25"]);
			save();
			renderAll();
		});
	}

	$("f-segment").addEventListener("change", () => {
		const c = selectedCourse();
		if (!c) return;
		c.segment = $("f-segment").value;
		save();
		renderAll();
	});

	$("remove-course").addEventListener("click", async () => {
		const c = selectedCourse();
		if (!c) return;
		if (!(await confirmDialog(`Remove “${courseTitle(c)}”?`))) return;
		state.courses = state.courses.filter(x => x.id !== c.id);
		state.selectedId = null;
		save();
		renderAll();
	});

	renderCustomCatalogDropdown("f-code", "catalog-dropdown", cat => {
		const input = $("f-code");
		if (input) input.value = cat.code;
		lookupAndFillCourseCode(cat.code);
	});
}

export function renderCustomCatalogDropdown(inputId, dropdownId, onSelect) {
	const input = $(inputId);
	const dropdown = $(dropdownId);
	if (!input || !dropdown) return;

	const update = () => {
		if (!window.COURSE_CATALOG) return;
		const q = input.value.trim().toLowerCase();
		if (!q) {
			dropdown.hidden = true;
			return;
		}
		const matches = Object.values(window.COURSE_CATALOG)
			.filter(cat => {
				const haystack = [
					cat.code,
					cat.name,
					cat.instructors,
					cat.location,
					cat.slot,
				]
					.join(" ")
					.toLowerCase();
				return haystack.includes(q);
			})
			.slice(0, 10);

		if (matches.length === 0) {
			dropdown.hidden = true;
			return;
		}

		dropdown.replaceChildren();
		for (const cat of matches) {
			const item = el("div", "catalog-item");
			item.innerHTML = `
				<div class="code-title"><strong>${cat.code}</strong> — ${cat.name || "Untitled"}</div>
				${cat.instructors ? `<div class="prof-name">👤 ${cat.instructors}</div>` : ""}
			`;
			item.addEventListener("mousedown", e => {
				e.preventDefault();
				onSelect(cat);
				dropdown.hidden = true;
			});
			dropdown.append(item);
		}
		dropdown.hidden = false;
	};

	input.addEventListener("input", update);
	input.addEventListener("focus", update);
	input.addEventListener("blur", () => {
		setTimeout(() => {
			dropdown.hidden = true;
		}, 150);
	});
}
