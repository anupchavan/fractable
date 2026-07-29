// Central state store, persistence, and state migrations
// All holds all the fucntions that modify or query the state
import { $ } from "./utils/dom.js";
import {
	SLOT_TIMES,
	SLOT_ORDER,
	SEGMENTS,
	COLOR_NAMES,
	DEFAULT_SLOT_COLOR,
	isCourseActiveInSegment,
} from "./constants.js";
import { renderAll } from "./ui/shell.js";

/* ---------- state ---------- */

export const STORE_KEY = "fractable.v2";

export let state = {
	courses: [],
	selectedId: null,
	view: "table", // "table" | "agenda"
	theme: null, // null = follow system, else "light" | "dark"
	sidebarCollapsed: false,
	segmentFilter: "all", // "all" | "1-2" | "1-4" | "1-6" | "3-4" | "3-6" | "5-6"
};

export let searchQuery = "";
export function setSearchQuery(q) {
	searchQuery = q;
}

export function save() {
	localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

export function load() {
	const raw = localStorage.getItem(STORE_KEY);
	if (raw) {
		try {
			state = Object.assign(state, JSON.parse(raw));
			return;
		} catch (e) {
			/* fall through to migration */
		}
	}
	migrateLegacy();
}

// migrate the old slot-centric localStorage format
export function migrateLegacy() {
	const raw = localStorage.getItem("slotData");
	if (!raw) return;
	try {
		const slots = JSON.parse(raw);
		slots.forEach(s => {
			if (!s.segments || s.segments.length === 0) return;
			state.courses.push(
				makeCourse({
					code: s.courseCode || "",
					name: s.courseName || "",
					instructors:
						typeof s.instructors === "string"
							? s.instructors
							: (s.instructors || []).join(", "),
					location: s.courseLocation || "",
					slot: s.slot,
					segment: s.segments[0] || "1-6",
				})
			);
		});
		save();
	} catch (e) {
		/* ignore corrupt legacy data */
	}
}

// text fields are never empty — defaults fill in and stick until replaced
export const FIELD_DEFAULTS = {
	code: "ID1063",
	name: "Intro to Programming",
	instructors: "Instructors",
	location: "LH 5",
};

export function normalizeCourse(c) {
	for (const k in FIELD_DEFAULTS) {
		if (!c[k] || !String(c[k]).trim()) c[k] = FIELD_DEFAULTS[k];
	}
	if (!SLOT_TIMES[c.slot] && c.slot !== "custom") c.slot = "a";
	if (
		c.slot === "custom" &&
		(!Array.isArray(c.customTimings) || c.customTimings.length === 0)
	) {
		c.customTimings = [
			["Monday", "09:00", "09:55"],
			["Wednesday", "09:00", "09:55"],
		];
	}
	if (!SEGMENTS.includes(c.segment)) c.segment = "1-6";
	if (!COLOR_NAMES.includes(c.color))
		c.color = DEFAULT_SLOT_COLOR[c.slot] || "cyan";
	return c;
}

export function makeCourse(partial = {}) {
	const slot = partial.slot || "a";
	return normalizeCourse(
		Object.assign(
			{
				id: "c" + Math.random().toString(36).slice(2, 10),
				code: "",
				name: "",
				instructors: "",
				location: "",
				slot,
				segment: "1-6",
				color: DEFAULT_SLOT_COLOR[slot] || "cyan",
				colorCustom: false,
				startDate: "",
				endDate: "",
				dateAdded: new Date().toISOString(),
			},
			partial
		)
	);
}

export const selectedCourse = () =>
	state.courses.find(c => c.id === state.selectedId) || null;

export function selectCourse(id) {
	state.selectedId = id;
	const c = selectedCourse();
	if (c && !isCourseActiveInSegment(c, state.segmentFilter)) {
		state.segmentFilter = "all";
		const segSelect = $("segment-filter-select");
		if (segSelect) segSelect.value = "all";
	}
	if (
		id &&
		state.detailsCollapsed &&
		typeof window.setDetailsCollapsed === "function"
	) {
		window.setDetailsCollapsed(false);
	}
	save();
	renderAll();
}

export function courseTitle(c) {
	return c.name || c.code || "Untitled course";
}

export function visibleCourses() {
	const q = searchQuery.trim().toLowerCase();
	return state.courses.filter(
		c =>
			!q ||
			[courseTitle(c), c.name, c.code, c.instructors, c.location, c.slot]
				.join(" ")
				.toLowerCase()
				.includes(q)
	);
}

export function addCourseFromCatalog(entry) {
	if (!entry || !entry.code) return;
	const cleanCode = entry.code.trim().toUpperCase();
	const existing = state.courses.find(
		c => (c.code || "").trim().toUpperCase() === cleanCode
	);
	if (existing) {
		selectCourse(existing.id);
		return;
	}
	const used = new Set(state.courses.map(c => c.slot));
	const normalizedSlot = (entry.slot || "").toLowerCase();
	const slotCandidate =
		normalizedSlot && SLOT_TIMES[normalizedSlot]
			? normalizedSlot
			: SLOT_ORDER.find(s => !used.has(s)) || "a";
	const course = makeCourse({
		code: entry.code,
		name: entry.name || "",
		instructors: entry.instructors || "",
		location: entry.location || "",
		slot: slotCandidate,
		segment:
			entry.segment && SEGMENTS.includes(entry.segment)
				? entry.segment
				: "1-6",
		color: DEFAULT_SLOT_COLOR[slotCandidate] || "cyan",
	});
	state.courses.push(course);
	selectCourse(course.id);
}
