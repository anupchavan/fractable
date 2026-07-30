"use strict";

/* =========================================================================
   Fractable app — course-centric model rendered into a Figma-style shell.
   ========================================================================= */

/* ---------- schedule constants (IITH fractal system) ---------- */

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const ALL_DAYS = [...DAYS, "Saturday", "Sunday"];
const DAY_ABBR = { Monday: "MON", Tuesday: "TUE", Wednesday: "WED", Thursday: "THU", Friday: "FRI" };
const DAY_SHORT = { Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu", Friday: "Fri" };

// grid columns (index 0..5; lunch sits between 3 and 4)
const COLUMNS = [
	{ start: "09:00", end: "09:55" },
	{ start: "10:00", end: "10:55" },
	{ start: "11:00", end: "11:55" },
	{ start: "12:00", end: "12:55" },
	{ start: "14:30", end: "15:55" },
	{ start: "16:00", end: "17:25" },
];

const SLOT_TIMES = {
	a: [["Monday", "09:00", "09:55"], ["Wednesday", "11:00", "11:55"], ["Thursday", "10:00", "10:55"]],
	b: [["Monday", "10:00", "10:55"], ["Wednesday", "09:00", "09:55"], ["Thursday", "11:00", "11:55"]],
	c: [["Monday", "11:00", "11:55"], ["Wednesday", "10:00", "10:55"], ["Thursday", "09:00", "09:55"]],
	d: [["Monday", "12:00", "12:55"], ["Tuesday", "09:00", "09:55"], ["Friday", "11:00", "11:55"]],
	e: [["Tuesday", "10:00", "10:55"], ["Thursday", "12:00", "12:55"], ["Friday", "09:00", "09:55"]],
	f: [["Tuesday", "11:00", "11:55"], ["Wednesday", "14:30", "17:25"], ["Friday", "10:00", "10:55"]],
	g: [["Tuesday", "12:00", "12:55"], ["Wednesday", "12:00", "12:55"], ["Friday", "12:00", "12:55"]],
	p: [["Monday", "14:30", "15:55"], ["Thursday", "16:00", "17:25"]],
	q: [["Monday", "16:00", "17:25"], ["Thursday", "14:30", "15:55"]],
	r: [["Tuesday", "14:30", "15:55"], ["Friday", "16:00", "17:25"]],
	s: [["Tuesday", "16:00", "17:25"], ["Friday", "14:30", "15:55"]],
	fn1: [["Monday", "09:00", "11:25"]],
	fn2: [["Tuesday", "09:00", "11:25"]],
	fn3: [["Wednesday", "09:00", "11:25"]],
	fn4: [["Thursday", "09:00", "11:25"]],
	fn5: [["Friday", "09:00", "11:25"]],
	an1: [["Monday", "14:30", "17:25"]],
	an2: [["Tuesday", "14:30", "17:25"]],
	an3: [["Wednesday", "14:30", "17:25"]],
	an4: [["Thursday", "14:30", "17:25"]],
	an5: [["Friday", "14:30", "17:25"]],
};

const SLOT_ORDER = [
	"a", "b", "c", "d", "e", "f", "g", "p", "q", "r", "s",
	"fn1", "fn2", "fn3", "fn4", "fn5", "an1", "an2", "an3", "an4", "an5",
];

// slot letters shown in empty cells: per day, base slot for each column
const BASE_GRID = {
	Monday: ["a", "b", "c", "d", "p", "q"],
	Tuesday: ["d", "e", "f", "g", "r", "s"],
	Wednesday: ["b", "c", "a", "g", "f", "f"],
	Thursday: ["c", "a", "b", "e", "q", "p"],
	Friday: ["e", "f", "d", "g", "s", "r"],
};

const SEGMENTS = ["1-2", "1-3", "1-4", "1-6", "3-4", "3-6", "4-6", "5-6"];

// segment-period filters shown as the second view row
const SEG_VIEWS = ["1-2", "3-4", "5-6"];

// Segment boundaries from the institute schedule (Fall 2026)
const SEGMENT_BOUNDS = {
	1: { start: "2026-07-27", end: "2026-08-11" },
	2: { start: "2026-08-12", end: "2026-08-28" },
	3: { start: "2026-08-31", end: "2026-09-16" },
	4: { start: "2026-09-17", end: "2026-10-05" },
	5: { start: "2026-10-06", end: "2026-10-28" },
	6: { start: "2026-10-29", end: "2026-11-13" },
};

function segmentRange(seg) {
	const [a, b] = (SEGMENT_BOUNDS[seg?.[0]] && SEGMENT_BOUNDS[seg?.[2]]) ? seg.split("-") : ["1", "6"];
	return { start: SEGMENT_BOUNDS[a].start, end: SEGMENT_BOUNDS[b].end };
}

const COLOR_NAMES = ["red", "orange", "yellow", "green", "cyan", "blue", "purple", "magenta"];

const COLOR_HEX = {
	red: "#D14D41", orange: "#DA702C", yellow: "#D0A215", green: "#879A39",
	cyan: "#3AA99F", blue: "#4385BE", purple: "#8B7EC8", magenta: "#CE5D97",
};

const DEFAULT_SLOT_COLOR = {
	a: "red", b: "green", c: "blue", d: "yellow", e: "purple", f: "orange", g: "magenta",
	p: "cyan", q: "red", r: "green", s: "blue",
	fn1: "red", fn2: "yellow", fn3: "green", fn4: "blue", fn5: "purple",
	an1: "cyan", an2: "green", an3: "orange", an4: "red", an5: "blue",
	custom: "cyan",
};

/* ---------- state ---------- */

const STORE_KEY = "fractable.v2";

let state = {
	courses: [],
	selectedId: null,
	view: "table",          // "table" | "agenda"
	segView: null,           // null = whole semester, else one of SEG_VIEWS
	theme: null,             // null = follow system, else "light" | "dark"
	sidebarCollapsed: false,
};

let searchQuery = "";

function save() {
	localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function load() {
	const raw = localStorage.getItem(STORE_KEY);
	if (raw) {
		try {
			state = Object.assign(state, JSON.parse(raw));
			return;
		} catch (e) { /* fall through to migration */ }
	}
	migrateLegacy();
}

// migrate the old slot-centric localStorage format
function migrateLegacy() {
	const raw = localStorage.getItem("slotData");
	if (!raw) return;
	try {
		const slots = JSON.parse(raw);
		slots.forEach(s => {
			if (!s.segments || s.segments.length === 0) return;
			state.courses.push(makeCourse({
				code: s.courseCode || "",
				name: s.courseName || "",
				instructors: typeof s.instructors === "string" ? s.instructors : (s.instructors || []).join(", "),
				location: s.courseLocation || "",
				slot: s.slot,
				segment: s.segments[0] || "1-6",
			}));
		});
		save();
	} catch (e) { /* ignore corrupt legacy data */ }
}

// text fields are never empty — defaults fill in and stick until replaced
const FIELD_DEFAULTS = { code: "ID1063", name: "Intro to Programming", instructors: "Instructors", location: "LH 5" };

const validTime = t => typeof t === "string" && /^\d{2}:\d{2}$/.test(t);

function normalizeCourse(c) {
	for (const k in FIELD_DEFAULTS) {
		if (!c[k] || !String(c[k]).trim()) c[k] = FIELD_DEFAULTS[k];
	}
	if (!Array.isArray(c.customTimes)) c.customTimes = [];
	c.customTimes = c.customTimes.filter(t => Array.isArray(t)
		&& ALL_DAYS.includes(t[0]) && validTime(t[1]) && validTime(t[2])
		&& toMin(t[1]) < toMin(t[2]));
	if (!SLOT_TIMES[c.slot] && c.slot !== "custom") c.slot = "a";
	if (!SEGMENTS.includes(c.segment)) c.segment = "1-6";
	if (!COLOR_NAMES.includes(c.color)) c.color = DEFAULT_SLOT_COLOR[c.slot] || "cyan";
	return c;
}

function makeCourse(partial = {}) {
	const slot = partial.slot || "a";
	return normalizeCourse(Object.assign({
		id: "c" + Math.random().toString(36).slice(2, 10),
		code: "",
		name: "",
		instructors: "",
		location: "",
		slot,
		segment: "1-6",
		customTimes: [],
		color: DEFAULT_SLOT_COLOR[slot] || "cyan",
		colorCustom: false,
		startDate: "",
		endDate: "",
		dateAdded: new Date().toISOString(),
	}, partial));
}

const selectedCourse = () => state.courses.find(c => c.id === state.selectedId) || null;

/* ---------- schedule helpers ---------- */

const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

// custom times (day/start/end triples) override the slot's canonical times
const hasCustomTimes = course => (course.customTimes || []).length > 0;
const timingsOf = course => hasCustomTimes(course) ? course.customTimes : (SLOT_TIMES[course.slot] || []);

function dateRangeOf(course) {
	const seg = segmentRange(course.segment);
	return {
		start: course.startDate || seg.start,
		end: course.endDate || seg.end,
	};
}

function coursesOverlap(a, b) {
	const ra = dateRangeOf(a), rb = dateRangeOf(b);
	if (ra.start > rb.end || rb.start > ra.end) return false;
	for (const [da, sa, ea] of timingsOf(a)) {
		for (const [db, sb, eb] of timingsOf(b)) {
			if (da !== db) continue;
			if (toMin(sa) < toMin(eb) && toMin(sb) < toMin(ea)) return true;
		}
	}
	return false;
}

// map a timing to grid columns; returns {first, last, snap} or null.
// snap=true renders as full columns (slot-derived times); custom times that
// don't line up with the column edges render proportionally instead.
function timingColumns(start, end, custom) {
	const s = toMin(start), e = toMin(end);
	let first = -1, last = -1;
	COLUMNS.forEach((c, i) => {
		if (toMin(c.start) < e && s < toMin(c.end)) {
			if (first === -1) first = i;
			last = i;
		}
	});
	if (first === -1) return null;
	if (!custom) {
		// slot times: only an exact-ish fit belongs in the grid
		if (COLUMNS[first].start !== start) return null;
		return { first, last, snap: true };
	}
	const snap = COLUMNS[first].start === start && COLUMNS[last].end === end;
	return { first, last, snap };
}

/* ---------- dom helpers ---------- */

const $ = id => document.getElementById(id);

function el(tag, className, text) {
	const n = document.createElement(tag);
	if (className) n.className = className;
	if (text !== undefined) n.textContent = text;
	return n;
}

function confirmDialog(message) {
	const dlg = $("confirm-dialog");
	$("confirm-text").textContent = message;
	dlg.showModal();
	$("confirm-ok").focus(); // Enter confirms, Esc cancels
	return new Promise(resolve => {
		const done = val => { dlg.close(); cleanup(); resolve(val); };
		const onOk = () => done(true);
		const onCancel = () => done(false);
		const onDismiss = () => { cleanup(); resolve(false); };
		function cleanup() {
			$("confirm-ok").removeEventListener("click", onOk);
			$("confirm-cancel").removeEventListener("click", onCancel);
			dlg.removeEventListener("cancel", onDismiss);
		}
		$("confirm-ok").addEventListener("click", onOk);
		$("confirm-cancel").addEventListener("click", onCancel);
		dlg.addEventListener("cancel", onDismiss);
	});
}

/* ---------- rendering: course list ---------- */

function courseTitle(c) {
	return c.name || c.code || "Untitled course";
}

function visibleCourses() {
	const q = searchQuery.trim().toLowerCase();
	return state.courses.filter(c =>
		!q || [courseTitle(c), c.name, c.code, c.instructors, c.location, c.slot]
			.join(" ").toLowerCase().includes(q));
}

function renderCourseList() {
	const list = $("course-list");
	list.replaceChildren();
	const courses = visibleCourses();

	if (courses.length === 0) {
		list.append(el("p", "course-empty", state.courses.length === 0
			? "No courses yet — add one with +."
			: "No matches."));
		return;
	}
	for (const c of courses) {
		const row = el("button", `course-row chip-${c.color}`);
		if (c.id === state.selectedId) row.classList.add("selected");
		if (!inSegView(c)) row.classList.add("dimmed");
		row.append(el("span", "name", courseTitle(c)));
		row.append(el("span", "slot-tag", c.slot));
		row.addEventListener("click", () => {
			state.selectedId = c.id === state.selectedId ? null : c.id;
			save(); renderAll();
		});
		list.append(row);
	}
}

/* ---------- rendering: timetable ---------- */

// does a course run at all during the current segment-view period?
function inSegView(course) {
	if (!state.segView) return true;
	const f = segmentRange(state.segView);
	const r = dateRangeOf(course);
	return r.start <= f.end && f.start <= r.end;
}

function placementsByDay() {
	// day -> list of {course, start, end, cols:{first,last,snap}|null}
	const byDay = Object.fromEntries(DAYS.map(d => [d, []]));
	for (const c of state.courses) {
		if (!inSegView(c)) continue;
		for (const [day, start, end] of timingsOf(c)) {
			if (!byDay[day]) continue;
			byDay[day].push({ course: c, start, end, cols: timingColumns(start, end, hasCustomTimes(c)) });
		}
	}
	return byDay;
}

// merged blocks per side (morning cols 0..3, afternoon 4..5) as [first, last] pairs
function dayBlocks(day, placements) {
	const blocks = [];
	for (const [lo, hi] of [[0, 3], [4, 5]]) {
		const group = [];
		for (let i = lo; i <= hi; i++) group[i] = i;
		const mergeRange = (a, b) => {
			const target = group[Math.max(a, lo)];
			for (let i = Math.max(a, lo); i <= Math.min(b, hi); i++) group[i] = target;
		};
		// Wednesday lab F occupies both afternoon columns
		if (day === "Wednesday" && lo === 4) mergeRange(4, 5);
		for (const p of placements) {
			if (!p.cols) continue;
			const { first: f, last: l } = p.cols;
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

function blockInfo(day, first, last, placements) {
	const here = placements.filter(p => p.cols && p.cols.last >= first && p.cols.first <= last);
	const baseLetters = () => {
		const letters = new Set();
		for (let i = first; i <= last; i++) letters.add(BASE_GRID[day][i]);
		return [...letters].join("/");
	};
	const slotted = here.find(p => p.course.slot !== "custom");
	const label = here.length ? (slotted ? slotted.course.slot : baseLetters()) : baseLetters();
	const entries = here.map(p => ({
		p,
		conflict: here.some(o => o !== p && coursesOverlap(p.course, o.course)),
	}));
	return { label, entries };
}

// fraction of the block's time span covered by [start, end] (for custom times)
function blockFraction(first, last, start, end) {
	const bs = toMin(COLUMNS[first].start), be = toMin(COLUMNS[last].end);
	const s = Math.max(toMin(start), bs), e = Math.min(toMin(end), be);
	return { left: (s - bs) / (be - bs), width: Math.max(e - s, 15) / (be - bs) };
}

function renderTimetable() {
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

// grid column index for a slot column (day col is 1, lunch sits at 6)
const gridColumn = col => col <= 3 ? col + 2 : col + 3;

function renderBlock(day, first, last, placements) {
	const cell = el("div", "tt-cell");
	cell.style.gridColumn = `${gridColumn(first)} / span ${last - first + 1}`;

	const { label, entries } = blockInfo(day, first, last, placements);
	cell.append(el("span", "slot-letter", label));

	const snapped = entries.filter(en => en.p.cols.snap);
	const partial = entries.filter(en => !en.p.cols.snap);

	if (entries.length === 1 && snapped.length === 1) {
		const c = entries[0].p.course;
		cell.classList.add("occupied", `chip-${c.color}`);
		if (c.id === state.selectedId) cell.classList.add("selected");
	}

	const makeChip = (p, conflict) => {
		const c = p.course;
		const chip = el("button", `tt-chip chip-${c.color}`);
		if (c.id === state.selectedId) chip.classList.add("selected");
		if (conflict) chip.classList.add("conflict");
		chip.append(el("span", "code", c.code || courseTitle(c)));
		if (c.name && c.code) chip.append(el("span", "cname", c.name));
		chip.title = `${courseTitle(c)}\n${DAY_SHORT[day]} ${p.start}–${p.end}`
			+ (c.location ? `\n${c.location}` : "")
			+ (conflict ? "\n⚠ Overlaps another course" : "");
		chip.addEventListener("click", () => {
			state.selectedId = c.id;
			save(); renderAll();
		});
		return chip;
	};

	for (const { p, conflict } of snapped) cell.append(makeChip(p, conflict));

	// custom times render at their true position and width within the block
	partial.forEach(({ p, conflict }, k) => {
		const chip = makeChip(p, conflict);
		chip.classList.add("partial");
		const { left, width } = blockFraction(first, last, p.start, p.end);
		chip.style.left = `${(left * 100).toFixed(2)}%`;
		chip.style.width = `${(width * 100).toFixed(2)}%`;
		chip.style.top = `calc(2px + (100% - 4px) * ${(k / partial.length).toFixed(4)})`;
		chip.style.height = `calc((100% - 4px) / ${partial.length} - ${partial.length > 1 ? 2 : 0}px)`;
		cell.append(chip);
	});
	return cell;
}

/* ---------- rendering: agenda ---------- */

function renderAgenda() {
	const root = $("agenda-view");
	root.replaceChildren();
	const wrap = el("div", "agenda");
	const byDay = placementsByDay();

	DAYS.forEach(day => {
		const block = el("div", "agenda-day");
		block.append(el("h3", "", day));
		const items = byDay[day].sort((x, y) => toMin(x.start) - toMin(y.start));
		if (items.length === 0) {
			block.append(el("p", "agenda-empty", "No classes."));
		}
		for (const p of items) {
			const c = p.course;
			const item = el("button", `agenda-item chip-${c.color}`);
			if (c.id === state.selectedId) item.classList.add("selected");
			item.append(el("span", "a-time", `${p.start}–${p.end}`));
			item.append(el("span", "a-name", courseTitle(c)));
			const meta = [c.code && c.name ? c.code : "", c.location].filter(Boolean).join(" · ");
			if (meta) item.append(el("span", "a-meta", meta));
			item.addEventListener("click", () => {
				state.selectedId = c.id;
				save(); renderAll();
			});
			block.append(item);
		}
		wrap.append(block);
	});
	root.append(wrap);
}

/* ---------- rendering: details panel ---------- */

function fillSlotSelect() {
	const sel = $("f-slot");
	sel.replaceChildren();
	for (const s of SLOT_ORDER) {
		const o = el("option", "", "Slot " + s.toUpperCase());
		o.value = s;
		sel.append(o);
	}
	const o = el("option", "", "Custom times");
	o.value = "custom";
	sel.append(o);
}

function fillSegmentSelect() {
	const sel = $("f-segment");
	sel.replaceChildren();
	for (const s of SEGMENTS) {
		const o = el("option", "", "Segment " + s.replace("-", "–"));
		o.value = s;
		sel.append(o);
	}
}

function renderSwatches(course) {
	const wrap = $("swatches");
	wrap.replaceChildren();
	for (const name of COLOR_NAMES) {
		const b = el("button", `swatch swatch-${name}`);
		b.title = name;
		if (course.color === name) b.classList.add("selected");
		b.addEventListener("click", () => {
			course.color = name;
			course.colorCustom = true;
			save(); renderAll();
		});
		wrap.append(b);
	}
}

/* ---------- rendering: class times editor ---------- */

// read the editor rows back into [day, start, end] triples
function readTimeRows() {
	return [...document.querySelectorAll("#times-list .time-row")].map(row => [
		row.querySelector(".t-day").value,
		row.querySelector(".t-start").value,
		row.querySelector(".t-end").value,
	]).filter(t => t[1] && t[2] && toMin(t[1]) < toMin(t[2]));
}

// commit the editor rows to the model. Chrome fires `change` on time inputs
// on every keystroke, so while an input is focused we must not rebuild the
// editor (it would destroy the input mid-edit) — only refresh the views.
function commitTimeRows(course, rebuild = false) {
	course.customTimes = readTimeRows();
	course.dateModified = new Date().toISOString();
	save();
	renderCourseList();
	renderViews();
	if (rebuild) renderDetails();
	else $("reset-times").hidden = !(hasCustomTimes(course) && course.slot !== "custom");
}

function renderTimes(course) {
	const list = $("times-list");
	list.replaceChildren();
	// plain slot courses keep the panel quiet: just the "+ Add custom time" row
	const editing = hasCustomTimes(course) || course.slot === "custom";
	$("times-title").hidden = !editing;
	list.hidden = !editing;
	$("reset-times").hidden = !(hasCustomTimes(course) && course.slot !== "custom");
	if (!editing) return;
	for (const [day, start, end] of timingsOf(course)) {
		const row = el("div", "prop-row time-row");
		const daySel = el("select", "prop-select t-day");
		for (const d of ALL_DAYS) {
			const o = el("option", "", DAY_SHORT[d] || d.slice(0, 3));
			o.value = d;
			daySel.append(o);
		}
		daySel.value = day;
		const s = el("input", "prop-input t-start");
		s.type = "time"; s.value = start;
		const e = el("input", "prop-input t-end");
		e.type = "time"; e.value = end;
		const x = el("button", "icon-btn time-remove", "×");
		x.type = "button";
		x.title = "Remove this time";
		[daySel, s, e].forEach(i => i.addEventListener("change", () => commitTimeRows(course)));
		x.addEventListener("click", () => { row.remove(); commitTimeRows(course, true); });
		row.append(daySel, s, e, x);
		list.append(row);
	}
}

function renderDetails() {
	const course = selectedCourse();
	$("details-empty").hidden = !!course;
	$("details-form").hidden = !course;
	if (!course) return;

	$("f-code").value = course.code;
	$("f-name").value = course.name;
	$("f-instructors").value = course.instructors;
	$("f-location").value = course.location;
	$("f-slot").value = course.slot;
	$("f-segment").value = course.segment;

	renderTimes(course);
	renderSwatches(course);
}

/* ---------- rendering: shell ---------- */

function renderViews() {
	$("timetable-view").hidden = state.view !== "table";
	$("agenda-view").hidden = state.view !== "agenda";
	$("view-table").classList.toggle("active", state.view === "table");
	$("view-agenda").classList.toggle("active", state.view === "agenda");
	document.querySelectorAll(".seg-view").forEach(b => {
		b.classList.toggle("active", (b.dataset.seg || null) === state.segView);
	});
	if (state.view === "table") renderTimetable(); else renderAgenda();
}

function renderAll() {
	renderCourseList();
	renderViews();
	renderDetails();
}

/* ---------- theme ---------- */

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
	const dark = state.theme ? state.theme === "dark" : systemDark.matches;
	document.body.classList.toggle("dark", dark);
	document.body.classList.toggle("light", !dark);
}

function toggleTheme() {
	const dark = document.body.classList.contains("dark");
	state.theme = dark ? "light" : "dark";
	save(); applyTheme();
}

systemDark.addEventListener("change", applyTheme);

/* ---------- keyboard (Figma bindings + Flexoki's D for theme) ----------
   Cmd/Ctrl+\  toggle sidebar (Figma: show/hide UI)
   Cmd/Ctrl+F  find courses    Cmd/Ctrl+Shift+E  export
   Esc  close find / deselect  ⌫/Delete  remove selection
   ↑/↓  walk the course list   Enter  edit selection  D  theme */
document.addEventListener("keydown", e => {
	const target = e.target instanceof Element ? e.target : document.body;
	const typing = !!target.closest("input, textarea, select"); // covers options inside open pickers
	const onControl = !typing && !!target.closest("button, a, summary");
	const dialogOpen = $("confirm-dialog").open || $("shortcuts-dialog").open || $("import-dialog").open;
	const mod = e.metaKey || e.ctrlKey;

	if (mod && e.key === "/") {
		e.preventDefault();
		const dlg = $("shortcuts-dialog");
		dlg.open ? dlg.close() : (!$("confirm-dialog").open && dlg.showModal());
		return;
	}
	if (dialogOpen) return;

	if (mod && e.shiftKey && (e.key === "\\" || e.key === "|")) {
		e.preventDefault();
		window.setDetailsCollapsed(!state.detailsCollapsed);
		return;
	}
	if (mod && e.key === "\\") {
		e.preventDefault();
		document.body.classList.contains("sidebar-collapsed") ? $("expand-sidebar").click() : $("collapse-sidebar").click();
		return;
	}
	if (mod && !e.shiftKey && (e.key === "f" || e.key === "F")) {
		e.preventDefault();
		if (document.body.classList.contains("sidebar-collapsed")) $("expand-sidebar").click();
		$("search-toggle").click();
		return;
	}
	if (mod && e.shiftKey && (e.key === "e" || e.key === "E")) {
		e.preventDefault();
		$("export-run").click();
		return;
	}

	if (e.key === "Escape" && typing) {
		document.activeElement.blur();
		return;
	}
	// never hijack browser combos (⌘C, ⌘D, …) or text entry
	if (typing || mod || e.altKey) return;

	if (e.key === "d") { toggleTheme(); return; }
	if (e.key === "n") { e.preventDefault(); $("add-course").click(); return; }
	if (e.key === "v") {
		state.view = state.view === "table" ? "agenda" : "table";
		save(); renderViews();
		return;
	}
	if (state.selectedId) {
		const focusField = id => {
			e.preventDefault();
			const f = $(id);
			f.focus();
			if (f.select) f.select();
		};
		if (e.key === "c") return focusField("f-code");
		if (e.key === "e") return focusField("f-name");
		if (e.key === "i") return focusField("f-instructors");
		if (e.key === "l") return focusField("f-location");
		if (e.key === "s") return focusField("f-slot");
		if (e.key === "g") return focusField("f-segment");
		if (e.key === "p") {
			e.preventDefault();
			const sw = document.querySelector("#swatches .swatch.selected") || document.querySelector("#swatches .swatch");
			if (sw) sw.focus();
			return;
		}
	}
	if (e.key === "Escape" && state.selectedId) {
		state.selectedId = null;
		save(); renderAll();
		return;
	}
	if ((e.key === "Delete" || e.key === "Backspace") && state.selectedId) {
		e.preventDefault();
		$("remove-course").click();
		return;
	}
	if (e.key === "ArrowDown" || e.key === "ArrowUp") {
		const list = visibleCourses();
		if (list.length === 0) return;
		e.preventDefault();
		const idx = list.findIndex(c => c.id === state.selectedId);
		const next = e.key === "ArrowDown"
			? Math.min(idx + 1, list.length - 1)
			: Math.max(idx <= 0 ? 0 : idx - 1, 0);
		state.selectedId = list[next].id;
		save(); renderAll();
		return;
	}
	if (e.key === "Enter" && state.selectedId && !onControl) {
		e.preventDefault();
		$("f-code").focus();
	}
});

/* ---------- exports ---------- */

function firstOccurrence(startDateStr, dayName) {
	const dayIdx = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
	const d = new Date(startDateStr + "T00:00:00");
	d.setDate(d.getDate() + ((dayIdx[dayName] - d.getDay() + 7) % 7));
	return d;
}

function icsStamp(date, time) {
	const p = n => String(n).padStart(2, "0");
	return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}T${time.replace(":", "")}00`;
}

function eachEvent(cb) {
	for (const c of state.courses) {
		const range = dateRangeOf(c);
		for (const [day, start, end] of timingsOf(c)) {
			const first = firstOccurrence(range.start, day);
			if (first > new Date(range.end + "T23:59:59")) continue;
			cb(c, first, start, end, range);
		}
	}
}

const icsEscape = t => String(t)
	.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// RFC 5545: content lines over 75 octets must be folded (CRLF + space)
function icsFold(line) {
	const out = [];
	while (line.length > 74) {
		out.push(line.slice(0, 74));
		line = " " + line.slice(74);
	}
	out.push(line);
	return out.join("\r\n");
}

// end-of-day IST expressed in UTC (23:59:59 IST = 18:29:59Z the same date),
// as RRULE UNTIL must be UTC when DTSTART carries a TZID
const untilUTC = endDate => endDate.replace(/-/g, "") + "T182959Z";

function buildICS() {
	const now = new Date();
	const p = n => String(n).padStart(2, "0");
	const dtstamp = `${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}`
		+ `T${p(now.getUTCHours())}${p(now.getUTCMinutes())}${p(now.getUTCSeconds())}Z`;

	const lines = [
		"BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fractable//Timetable//EN",
		"CALSCALE:GREGORIAN",
		"BEGIN:VTIMEZONE", "TZID:Asia/Kolkata",
		"BEGIN:STANDARD", "DTSTART:19700101T000000",
		"TZOFFSETFROM:+0530", "TZOFFSETTO:+0530", "TZNAME:IST",
		"END:STANDARD", "END:VTIMEZONE",
	];
	let i = 0;
	eachEvent((c, date, start, end, range) => {
		const desc = [c.code && `Course code: ${c.code}`, c.instructors && `Instructors: ${c.instructors}`]
			.filter(Boolean).map(icsEscape).join("\\n");
		lines.push("BEGIN:VEVENT");
		lines.push(`UID:fractable-${c.id}-${i++}@fractable`);
		lines.push(`DTSTAMP:${dtstamp}`);
		lines.push(`SUMMARY:${icsEscape(courseTitle(c))}`);
		if (desc) lines.push(`DESCRIPTION:${desc}`);
		if (c.location) lines.push(`LOCATION:${icsEscape(c.location)}`);
		lines.push(`DTSTART;TZID=Asia/Kolkata:${icsStamp(date, start)}`);
		lines.push(`DTEND;TZID=Asia/Kolkata:${icsStamp(date, end)}`);
		lines.push(`RRULE:FREQ=WEEKLY;UNTIL=${untilUTC(range.end)}`);
		lines.push("END:VEVENT");
	});
	lines.push("END:VCALENDAR");
	return lines.map(icsFold).join("\r\n") + "\r\n";
}

function exportICS() {
	const blob = new Blob([buildICS()], { type: "text/calendar" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = "fractable.ics";
	link.click();
	URL.revokeObjectURL(link.href);
}

async function exportGoogleCalendar() {
	const urls = [];
	eachEvent((c, date, start, end, range) => {
		const until = untilUTC(range.end);
		let url = "https://www.google.com/calendar/render?action=TEMPLATE";
		url += `&text=${encodeURIComponent(courseTitle(c))}`;
		url += `&dates=${icsStamp(date, start)}/${icsStamp(date, end)}`;
		url += `&ctz=Asia/Kolkata`;
		url += `&details=${encodeURIComponent([c.code && `Course code: ${c.code}`, c.instructors && `Instructors: ${c.instructors}`].filter(Boolean).join("\n"))}`;
		if (c.location) url += `&location=${encodeURIComponent(c.location)}`;
		url += `&recur=${encodeURIComponent(`RRULE:FREQ=WEEKLY;UNTIL=${until}`)}`;
		urls.push(url);
	});
	if (urls.length === 0) return;
	if (urls.length > 1 && !(await confirmDialog(
		`This opens ${urls.length} Google Calendar tabs — allow pop-ups if your browser blocks them.`))) return;
	urls.forEach(u => window.open(u, "_blank"));
}

const LOGO_GLYPH = [{"d": "M5.46191 7.18591C8.16675 7.18609 10.3594 9.37947 10.3594 12.0844C10.3592 14.7891 8.16665 16.9816 5.46191 16.9818C2.75703 16.9818 0.56365 14.7892 0.563477 12.0844C0.563477 9.37936 2.75693 7.18591 5.46191 7.18591Z", "s": "#313D07"}, {"d": "M6.30225 9.87463C9.00709 9.87481 11.1997 12.0682 11.1997 14.7731C11.1995 17.4778 9.00698 19.6704 6.30225 19.6705C3.59736 19.6705 1.40398 17.4779 1.40381 14.7731C1.40381 12.0681 3.59726 9.87463 6.30225 9.87463Z", "s": "#3D4C07"}, {"d": "M8.31885 11.8912C11.032 11.8914 13.2163 14.0554 13.2163 16.7057C13.2161 19.3558 11.0318 21.519 8.31885 21.5192C5.60571 21.5192 3.42061 19.3559 3.42041 16.7057C3.42041 14.0553 5.60559 11.8912 8.31885 11.8912Z", "s": "#485B06"}, {"d": "M11.0076 12.5635C13.7124 12.5637 15.905 14.757 15.905 17.4619C15.9049 20.1666 13.7123 22.3592 11.0076 22.3594C8.30269 22.3594 6.1093 20.1668 6.10913 17.4619C6.10913 14.7569 8.30258 12.5635 11.0076 12.5635Z", "s": "#536907"}, {"d": "M13.6963 11.8912C16.4094 11.8914 18.5938 14.0554 18.5938 16.7057C18.5936 19.3558 16.4093 21.519 13.6963 21.5192C10.9832 21.5192 8.79805 19.3559 8.79785 16.7057C8.79785 14.0553 10.983 11.8912 13.6963 11.8912Z", "s": "#536907"}, {"d": "M15.6289 9.87463C18.2791 9.87483 20.4424 12.0599 20.4424 14.7731C20.4422 17.4861 18.279 19.6703 15.6289 19.6705C12.9786 19.6705 10.8146 17.4862 10.8145 14.7731C10.8145 12.0598 12.9785 9.87463 15.6289 9.87463Z", "s": "#5D7608"}, {"d": "M16.385 7.18591C19.0899 7.18609 21.2825 9.37947 21.2825 12.0844C21.2823 14.7891 19.0897 16.9816 16.385 16.9818C13.6801 16.9818 11.4867 14.7892 11.4866 12.0844C11.4866 9.37936 13.68 7.18591 16.385 7.18591Z", "s": "#66800B"}, {"d": "M15.6289 4.49707C18.2791 4.49727 20.4424 6.68237 20.4424 9.39551C20.4422 12.1085 18.279 14.2928 15.6289 14.293C12.9786 14.293 10.8146 12.1086 10.8145 9.39551C10.8145 6.68225 12.9785 4.49707 15.6289 4.49707Z", "s": "#6E8615"}, {"d": "M13.6963 2.48047C16.4011 2.48064 18.5938 4.67402 18.5938 7.37891C18.5936 10.0836 16.401 12.2762 13.6963 12.2764C10.9914 12.2764 8.79803 10.0837 8.79785 7.37891C8.79785 4.67392 10.9913 2.48047 13.6963 2.48047Z", "s": "#7F932D"}, {"d": "M11.0076 1.64026C13.7124 1.64043 15.905 3.83381 15.905 6.5387C15.9049 9.24343 13.7123 11.436 11.0076 11.4362C8.30269 11.4362 6.1093 9.24354 6.10913 6.5387C6.10913 3.83371 8.30258 1.64026 11.0076 1.64026Z", "s": "#879A39"}, {"d": "M8.31885 2.48047C11.0237 2.48064 13.2163 4.67402 13.2163 7.37891C13.2161 10.0836 11.0236 12.2762 8.31885 12.2764C5.61397 12.2764 3.42058 10.0837 3.42041 7.37891C3.42041 4.67392 5.61386 2.48047 8.31885 2.48047Z", "s": "#93A343"}];

const FLEX = {
	red:     { 100: "#FFCABB", 200: "#F89A8A", 500: "#C03E35", 600: "#AF3029", 700: "#942822", 800: "#6C201C" },
	orange:  { 100: "#FED3AF", 200: "#F9AE77", 500: "#CB6120", 600: "#BC5215", 700: "#9D4310", 800: "#71320D" },
	yellow:  { 100: "#F6E2A0", 200: "#ECCB60", 500: "#BE9207", 600: "#AD8301", 700: "#8E6B01", 800: "#664D01" },
	green:   { 100: "#DDE2B2", 200: "#BEC97E", 500: "#768D21", 600: "#66800B", 700: "#536907", 800: "#3D4C07" },
	cyan:    { 100: "#BFE8D9", 200: "#87D3C3", 500: "#2F968D", 600: "#24837B", 700: "#1C6C66", 800: "#164F4A" },
	blue:    { 100: "#C6DDE8", 200: "#92BFDB", 500: "#3171B2", 600: "#205EA6", 700: "#1A4F8C", 800: "#163B66" },
	purple:  { 100: "#E2D9E9", 200: "#C4B9E0", 500: "#735EB5", 600: "#5E409D", 700: "#4F3685", 800: "#3C2A62" },
	magenta: { 100: "#FCCFDA", 200: "#F4A4C2", 500: "#B74583", 600: "#A02F6F", 700: "#87285E", 800: "#641F46" },
};

function clipText(ctx, text, max) {
	if (ctx.measureText(text).width <= max) return text;
	let t = text;
	while (t.length > 1 && ctx.measureText(t + "…").width > max) t = t.slice(0, -1);
	return t + "…";
}

function exportPNG(theme) {
	const dark = theme === "dark";
	const T = dark ? {
		paper: "#100F0F", border: "rgba(255, 252, 240, 0.14)", letter: "#575653",
		day: "#878580", time: "#6F6E69", conflict: "#D14D41", title: "#CECDC3",
		chip: c => ({ bg: FLEX[c][800], tx: FLEX[c][200], tx2: FLEX[c][500], edge: FLEX[c][600] }),
	} : {
		paper: "#FFFCF0", border: "rgba(16, 15, 15, 0.14)", letter: "#B7B5AC",
		day: "#6F6E69", time: "#9F9D96", conflict: "#AF3029", title: "#100F0F",
		chip: c => ({ bg: FLEX[c][100], tx: FLEX[c][700], tx2: FLEX[c][600], edge: FLEX[c][300] }),
	};

	const M = 56, DW = 64, LW = 32, G = 10, HH = 64, RH = 120, W1 = 200, W2 = 280;
	const TH = 56, FH = 64; // header (title) and footer (logo) bands
	const xs = [];
	let x = M + DW + G;
	for (let i = 0; i < 4; i++) { xs.push([x, W1]); x += W1 + G; }
	const lunchX = x;
	x += LW + G;
	for (let i = 0; i < 2; i++) { xs.push([x, W2]); x += W2 + G; }
	const W = x - G + M;
	const top = M + TH;
	const gridBottom = top + HH + 5 * (RH + G) - G;
	const H = gridBottom + FH + M;

	const canvas = document.createElement("canvas");
	canvas.width = W * 2;
	canvas.height = H * 2;
	const ctx = canvas.getContext("2d");
	ctx.scale(2, 2);
	const font = (size, weight = 450, mono = false) => `${weight} ${size}px ${mono
		? 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
		: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Helvetica, sans-serif'}`;

	ctx.fillStyle = T.paper;
	ctx.fillRect(0, 0, W, H);

	// header
	ctx.textAlign = "center";
	ctx.fillStyle = T.title;
	ctx.font = font(28, 550);
	try { ctx.letterSpacing = "-0.8px"; } catch (err) { /* older canvas */ }
	ctx.fillText(state.segView ? `Timetable · Segment ${state.segView.replace("-", "–")}` : "Timetable", W / 2, M + 26);
	try { ctx.letterSpacing = "0px"; } catch (err) { /* older canvas */ }

	ctx.textAlign = "center";
	ctx.fillStyle = T.time;
	ctx.font = font(14, 400, true);
	COLUMNS.forEach((c, i) => {
		const [cx, cw] = xs[i];
		ctx.fillText(c.start, cx + cw / 2, top + 22);
		ctx.fillText(c.end, cx + cw / 2, top + 42);
	});

	ctx.strokeStyle = T.border;
	ctx.setLineDash([4, 4]);
	ctx.beginPath();
	ctx.moveTo(lunchX + LW / 2, top + HH);
	ctx.lineTo(lunchX + LW / 2, gridBottom);
	ctx.stroke();
	ctx.setLineDash([]);

	const byDay = placementsByDay();
	DAYS.forEach((day, di) => {
		const y = top + HH + di * (RH + G);
		ctx.textAlign = "center";
		ctx.fillStyle = T.day;
		ctx.font = font(14, 550);
		ctx.fillText(DAY_ABBR[day], M + DW / 2, y + RH / 2 + 5);

		const placements = byDay[day];
		for (const [first, last] of dayBlocks(day, placements)) {
			const bx = xs[first][0];
			const bw = xs[last][0] + xs[last][1] - bx;
			const { label, entries } = blockInfo(day, first, last, placements);
			const snapped = entries.filter(en => en.p.cols.snap);
			const partial = entries.filter(en => !en.p.cols.snap);
			const single = entries.length === 1 && snapped.length === 1;

			ctx.beginPath();
			ctx.roundRect(bx, y, bw, RH, 10);
			if (single) {
				ctx.fillStyle = T.chip(entries[0].p.course.color).bg;
				ctx.fill();
			}
			ctx.strokeStyle = single
				? (entries[0].conflict ? T.conflict : T.chip(entries[0].p.course.color).edge)
				: T.border;
			ctx.stroke();

			ctx.textAlign = "left";
			ctx.font = font(12, 400, true);
			ctx.fillStyle = single ? T.chip(entries[0].p.course.color).tx2 : T.letter;
			ctx.fillText(label.toUpperCase(), bx + 12, y + 22);

			if (single) {
				const c = entries[0].p.course;
				const cc = T.chip(c.color);
				ctx.font = font(16, 550);
				ctx.fillStyle = cc.tx;
				ctx.fillText(clipText(ctx, c.code, bw - 24), bx + 12, y + 56);
				ctx.font = font(13, 450);
				ctx.fillStyle = cc.tx2;
				ctx.fillText(clipText(ctx, c.name, bw - 24), bx + 12, y + 78);
			} else if (entries.length === 1 && partial.length === 1) {
				// lone custom-time chip: styled like a full block, at its true width
				const { p, conflict } = partial[0];
				const c = p.course;
				const cc = T.chip(c.color);
				const { left: fx, width: fw } = blockFraction(first, last, p.start, p.end);
				const cx = bx + 6 + fx * (bw - 12);
				const cw = Math.max(fw * (bw - 12), 60);
				ctx.beginPath();
				ctx.roundRect(cx, y + 6, cw, RH - 12, 8);
				ctx.fillStyle = cc.bg;
				ctx.fill();
				ctx.strokeStyle = conflict ? T.conflict : cc.edge;
				ctx.stroke();
				if (fx < 0.05) {
					// chip covers the block's corner: repaint the slot letter inside it
					ctx.font = font(12, 400, true);
					ctx.fillStyle = cc.tx2;
					ctx.fillText(label.toUpperCase(), cx + 12, y + 26);
				}
				ctx.font = font(16, 550);
				ctx.fillStyle = cc.tx;
				ctx.fillText(clipText(ctx, c.code, cw - 24), cx + 12, y + 56);
				ctx.font = font(13, 450);
				ctx.fillStyle = cc.tx2;
				ctx.fillText(clipText(ctx, c.name, cw - 24), cx + 12, y + 78);
			} else if (entries.length) {
				const rows = [...snapped.map(en => ({ en, fx: 0, fw: 1 })),
					...partial.map(en => ({ en, ...(({ left, width }) => ({ fx: left, fw: width }))(
						blockFraction(first, last, en.p.start, en.p.end)) }))];
				const ch = (RH - 36 - 6 * (rows.length - 1)) / rows.length;
				rows.forEach(({ en: { p, conflict }, fx, fw }, k) => {
					const cy = y + 30 + k * (ch + 6);
					const cx = bx + 6 + fx * (bw - 12);
					const cw = Math.max(fw * (bw - 12), 40);
					const cc = T.chip(p.course.color);
					ctx.beginPath();
					ctx.roundRect(cx, cy, cw, ch, 8);
					ctx.fillStyle = cc.bg;
					ctx.fill();
					ctx.strokeStyle = conflict ? T.conflict : cc.edge;
					ctx.stroke();
					ctx.font = font(13, 550);
					ctx.fillStyle = cc.tx;
					ctx.fillText(clipText(ctx, p.course.code, cw - 24), cx + 10, cy + ch / 2 + 5);
				});
			}
		}
	});

	// logo glyph (no wordmark) in the footer band, bottom-right
	ctx.save();
	ctx.translate(W - M - 42, gridBottom + (FH - 40) / 2 + 8);
	ctx.scale(1.8, 1.8);
	ctx.lineWidth = 1.12755;
	for (const p of LOGO_GLYPH) {
		const path = new Path2D(p.d);
		ctx.fillStyle = T.paper;
		ctx.fill(path);
		ctx.strokeStyle = p.s;
		ctx.stroke(path);
	}
	ctx.restore();

	canvas.toBlob(blob => {
		const link = document.createElement("a");
		link.href = URL.createObjectURL(blob);
		link.download = `fractable-${theme}.png`;
		link.click();
		URL.revokeObjectURL(link.href);
	});
}

/* ---------- field wiring ---------- */

function bindField(id, key) {
	const input = $(id);
	input.addEventListener("input", () => {
		const c = selectedCourse();
		if (!c || input.value.trim() === "") return; // model keeps the last present value
		c[key] = input.value;
		c.dateModified = new Date().toISOString();
		save();
		renderCourseList();
		renderViews();
	});
	input.addEventListener("blur", () => {
		const c = selectedCourse();
		if (c && input.value.trim() === "") input.value = c[key];
	});
}

function setupDetails() {
	fillSlotSelect();
	fillSegmentSelect();

	bindField("f-code", "code");
	bindField("f-name", "name");
	bindField("f-instructors", "instructors");
	bindField("f-location", "location");

	$("f-slot").addEventListener("change", () => {
		const c = selectedCourse();
		if (!c) return;
		const prev = c.slot;
		c.slot = $("f-slot").value;
		if (c.slot === "custom") {
			// keep the times visible: seed the editor from the previous slot
			if (!hasCustomTimes(c)) c.customTimes = (SLOT_TIMES[prev] || []).map(t => [...t]);
		} else {
			c.customTimes = []; // an explicit slot choice restores its canonical times
		}
		if (!c.colorCustom) c.color = DEFAULT_SLOT_COLOR[c.slot] || c.color;
		save(); renderAll();
	});

	$("add-time").addEventListener("click", () => {
		const c = selectedCourse();
		if (!c) return;
		if (!hasCustomTimes(c) && c.slot !== "custom") {
			// first click on a plain slot course: reveal its times as editable rows
			c.customTimes = (SLOT_TIMES[c.slot] || []).map(t => [...t]);
			if (c.customTimes.length === 0) c.customTimes = [["Monday", "09:00", "09:55"]];
		} else {
			c.customTimes = [...timingsOf(c).map(t => [...t]), ["Monday", "09:00", "09:55"]];
		}
		save(); renderAll();
	});

	$("reset-times").addEventListener("click", () => {
		const c = selectedCourse();
		if (!c) return;
		c.customTimes = [];
		save(); renderAll();
	});

	$("f-segment").addEventListener("change", () => {
		const c = selectedCourse();
		if (!c) return;
		c.segment = $("f-segment").value;
		save(); renderAll();
	});


	$("remove-course").addEventListener("click", async () => {
		const c = selectedCourse();
		if (!c) return;
		if (!(await confirmDialog(`Remove “${courseTitle(c)}”?`))) return;
		state.courses = state.courses.filter(x => x.id !== c.id);
		state.selectedId = null;
		save(); renderAll();
	});

}

/* ---------- course suggestions (from scripts/catalog.js) ---------- */

function applyCatalogEntry(entry) {
	const c = selectedCourse();
	if (!c) return;
	c.code = entry.code;
	c.name = entry.name;
	if (entry.inst) c.instructors = entry.inst;
	if (entry.loc) c.location = entry.loc;
	c.slot = SLOT_TIMES[entry.slot] ? entry.slot : "custom";
	if (SEGMENTS.includes(entry.seg)) c.segment = entry.seg;
	c.customTimes = (entry.times || []).map(t => [...t]);
	if (!c.colorCustom) c.color = DEFAULT_SLOT_COLOR[c.slot] || "cyan";
	c.dateModified = new Date().toISOString();
	save(); renderAll();
}

function setupSuggest(inputId) {
	if (typeof CATALOG === "undefined") return;
	const input = $(inputId);
	const box = input.parentElement.querySelector(".suggest-list");
	let items = [], idx = -1;

	const close = () => { box.hidden = true; box.replaceChildren(); items = []; idx = -1; };

	const highlight = () => {
		[...box.children].forEach((n, i) => n.classList.toggle("active", i === idx));
		if (idx >= 0) box.children[idx].scrollIntoView({ block: "nearest" });
	};

	const update = () => {
		const q = input.value.trim().toLowerCase();
		if (q.length < 2 || !selectedCourse()) return close();
		items = CATALOG.filter(e =>
			e.code.toLowerCase().includes(q) || e.name.toLowerCase().includes(q)).slice(0, 12);
		box.replaceChildren();
		idx = -1;
		if (items.length === 0) return close();
		items.forEach(e => {
			const row = el("button", "suggest-item");
			row.type = "button";
			row.append(el("span", "s-code", e.code));
			row.append(el("span", "s-name", e.name));
			row.append(el("span", "s-tag", (e.slot ? e.slot : "✱") + (e.seg && e.seg !== "1-6" ? " · " + e.seg : "")));
			// mousedown fires before the input's blur closes the list
			row.addEventListener("mousedown", ev => { ev.preventDefault(); applyCatalogEntry(e); close(); });
			box.append(row);
		});
		box.hidden = false;
	};

	input.addEventListener("input", update);
	input.addEventListener("blur", () => setTimeout(close, 100));
	input.addEventListener("keydown", e => {
		if (box.hidden) return;
		if (e.key === "ArrowDown") { e.preventDefault(); idx = Math.min(idx + 1, items.length - 1); highlight(); }
		else if (e.key === "ArrowUp") { e.preventDefault(); idx = Math.max(idx - 1, 0); highlight(); }
		else if (e.key === "Enter" && idx >= 0) { e.preventDefault(); applyCatalogEntry(items[idx]); close(); }
		else if (e.key === "Escape") { e.stopPropagation(); close(); }
	});
}

/* ---------- shell wiring ---------- */

function setupShell() {
	$("export-run").addEventListener("click", () => {
		if (state.courses.length === 0) return;
		const format = $("export-format").value;
		if (format === "ics") exportICS();
		else if (format === "gcal") exportGoogleCalendar();
		else if (format === "png-dark") exportPNG("dark");
		else if (format === "png-light") exportPNG("light");
		else window.print();
	});

	$("view-table").addEventListener("click", () => { state.view = "table"; save(); renderViews(); });
	$("view-agenda").addEventListener("click", () => { state.view = "agenda"; save(); renderViews(); });

	document.querySelectorAll(".seg-view").forEach(b => {
		b.addEventListener("click", () => {
			state.segView = b.dataset.seg || null;
			save(); renderCourseList(); renderViews();
		});
	});

	$("add-course").addEventListener("click", () => {
		if (!$("find-row").hidden) $("find-close").click();
		const used = new Set(state.courses.map(c => c.slot));
		const slot = SLOT_ORDER.find(s => !used.has(s)) || "a";
		const course = makeCourse({ slot });
		state.courses.push(course);
		state.selectedId = course.id;
		save(); renderAll();
		$("f-code").focus();
	});

	const openFind = () => {
		$("courses-header").hidden = true;
		$("find-row").hidden = false;
		$("course-search-input").focus();
	};
	const closeFind = () => {
		searchQuery = "";
		$("course-search-input").value = "";
		$("find-row").hidden = true;
		$("courses-header").hidden = false;
		renderCourseList();
	};
	$("search-toggle").addEventListener("click", openFind);
	$("find-close").addEventListener("click", closeFind);
	$("course-search-input").addEventListener("input", e => {
		searchQuery = e.target.value;
		renderCourseList();
	});
	$("course-search-input").addEventListener("keydown", e => {
		if (e.key === "Escape") { e.stopPropagation(); closeFind(); }
	});

	$("theme-toggle").addEventListener("click", toggleTheme);

	// morph panel toggles through the View Transitions API where supported
	const morph = apply => {
		if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			document.startViewTransition(apply);
		} else {
			apply();
		}
	};
	const setCollapsed = v => morph(() => {
		state.sidebarCollapsed = v;
		document.body.classList.toggle("sidebar-collapsed", v);
		save();
	});
	const setDetailsCollapsed = v => morph(() => {
		state.detailsCollapsed = v;
		document.body.classList.toggle("details-collapsed", v);
		save();
	});
	window.setDetailsCollapsed = setDetailsCollapsed;
	$("collapse-sidebar").addEventListener("click", () => setCollapsed(true));
	$("expand-sidebar").addEventListener("click", () => setCollapsed(false));
	$("collapse-details").addEventListener("click", () => setDetailsCollapsed(true));
	$("expand-details").addEventListener("click", () => setDetailsCollapsed(false));
	document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
	document.body.classList.toggle("details-collapsed", !!state.detailsCollapsed);

	// AIMS import dialog
	$("bookmarklet").href = bookmarkletHref();
	$("bookmarklet").addEventListener("click", e => e.preventDefault()); // drag it, don't click
	$("import-open").addEventListener("click", () => $("import-dialog").showModal());
	$("import-close").addEventListener("click", () => $("import-dialog").close());

	// shortcuts modal
	const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
	document.querySelectorAll(".mod-key").forEach(k => { k.textContent = isMac ? "⌘" : "Ctrl"; });
	$("shortcuts-open").addEventListener("click", () => $("shortcuts-dialog").showModal());
	$("shortcuts-close").addEventListener("click", () => $("shortcuts-dialog").close());

	// print in light theme
	window.addEventListener("beforeprint", () => {
		document.body.dataset.wasDark = document.body.classList.contains("dark") ? "1" : "";
		document.body.classList.remove("dark");
		document.body.classList.add("light");
	});
	window.addEventListener("afterprint", () => {
		if (document.body.dataset.wasDark) {
			document.body.classList.add("dark");
			document.body.classList.remove("light");
		}
	});
}

/* ---------- AIMS import (bookmarklet -> #import= payload) ---------- */

// scrapes the latest semester on the AIMS "My Course History" page and
// sends {code, name, slot, segment, location}[] back here via the URL hash
function bookmarkletHref() {
	const target = new URL(".", location.href).href;
	const src = `(async()=>{
		const rows=[...document.querySelectorAll("li.hierarchyLi.dataLi")];
		if(!rows.length){alert("Open your AIMS course history page first, then click the bookmark.");return;}
		const groups=[];let cur=null;
		for(const li of rows){
			if(li.classList.contains("hierarchyHdr")){cur={rows:[]};groups.push(cur);}
			else{if(!cur){cur={rows:[]};groups.push(cur);}cur.rows.push(li);}
		}
		const g=groups.find(x=>x.rows.length);
		if(!g){alert("No courses found on this page.");return;}
		const out=[];
		for(const li of g.rows){
			const code=(li.querySelector(".col1")||{}).innerText||"";
			const name=(li.querySelector(".col2")||{}).innerText||"";
			const seg=(li.querySelector(".col6")||{}).innerText||"";
			const icon=li.querySelector(".time_tab_icon");
			let slot="",room="";
			if(icon){
				icon.click();
				for(let i=0;i<16;i++){
					await new Promise(r=>setTimeout(r,250));
					const cell=[...li.querySelectorAll("td")].find(td=>td.innerText.includes("----"));
					if(cell){
						slot=(cell.innerText.split("_")[0]||"").trim();
						const tr=cell.closest("tr");
						room=tr&&tr.cells.length>3?tr.cells[3].innerText.trim():"";
						break;
					}
				}
			}
			if(code.trim())out.push({code:code.trim(),name:name.trim(),slot:slot,segment:seg.trim(),location:room});
		}
		if(!out.length){alert("No courses found.");return;}
		location.href=${JSON.stringify(target)}+"#import="+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(out)))));
	})();`;
	return "javascript:" + encodeURIComponent(src);
}

function importFromHash() {
	const m = location.hash.match(/^#import=(.+)$/);
	if (!m) return;
	try {
		const data = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
		// place courses with real slots first so slotless ones take genuinely free slots
		data.sort((a, b) =>
			(SLOT_TIMES[String(b.slot || "").trim().toLowerCase()] ? 1 : 0) -
			(SLOT_TIMES[String(a.slot || "").trim().toLowerCase()] ? 1 : 0));
		let firstId = null;
		for (const item of data) {
			const code = String(item.code || "").trim();
			if (!code || state.courses.some(c => c.code === code)) continue;
			let slot = String(item.slot || "").trim().toLowerCase();
			// the running-course catalog fills what AIMS doesn't send
			const cat = typeof CATALOG !== "undefined"
				? (CATALOG.find(e => e.code === code && e.slot === slot) || CATALOG.find(e => e.code === code))
				: null;
			if (!SLOT_TIMES[slot]) {
				if (cat && SLOT_TIMES[cat.slot]) slot = cat.slot;
				else if (cat && cat.times.length) slot = "custom";
				else {
					const used = new Set(state.courses.map(c => c.slot));
					slot = SLOT_ORDER.find(x => !used.has(x)) || "a";
				}
			}
			const segment = String(item.segment || "").trim() || (cat ? cat.seg : "");
			const course = makeCourse({
				code,
				name: String(item.name || "").trim() || (cat ? cat.name : ""),
				location: String(item.location || "").trim() || (cat ? cat.loc : ""),
				instructors: cat ? cat.inst : "",
				slot,
				segment: SEGMENTS.includes(segment) ? segment : "1-6",
				customTimes: cat && (!SLOT_TIMES[slot] || cat.slot === slot) ? cat.times.map(t => [...t]) : [],
			});
			state.courses.push(course);
			if (!firstId) firstId = course.id;
		}
		if (firstId) { state.selectedId = firstId; save(); }
	} catch (err) { /* malformed payload — ignore */ }
	history.replaceState(null, "", location.pathname + location.search);
}

/* ---------- bookmarklet URL params (?CODE&slot?CODE2&slot2) ---------- */

function importFromURL() {
	const params = window.location.search;
	if (!params) return;
	const pairs = params.split("?").filter(Boolean);
	let added = false;
	for (const pair of pairs) {
		const [code, slotRaw] = pair.split("&");
		if (!code || !slotRaw) continue;
		const slot = decodeURIComponent(slotRaw).toLowerCase();
		if (!SLOT_TIMES[slot]) continue;
		if (state.courses.some(c => c.slot === slot && c.code === decodeURIComponent(code))) continue;
		state.courses.push(makeCourse({ code: decodeURIComponent(code), slot }));
		added = true;
	}
	if (added) save();
}

/* ---------- boot ---------- */

load();
if (location.protocol === "file:") {
	document.querySelector(".logo-link").href = "../index.html";
}
state.courses.forEach(normalizeCourse);
applyTheme();
setTimeout(() => document.body.classList.add("logo-static"), 2200);
setupDetails();
setupShell();
setupSuggest("f-code");
setupSuggest("f-name");
importFromURL();
importFromHash();
renderAll();
