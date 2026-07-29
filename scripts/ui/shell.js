/* ---------- shell wiring ---------- */
import { $, el } from "../utils/dom.js";
import {
	state,
	save,
	setSearchQuery,
	selectCourse,
	makeCourse,
	courseTitle,
	addCourseFromCatalog,
} from "../state.js";
import { systemDark, SLOT_ORDER } from "../constants.js";
import { renderTimetable } from "../ui/timetable.js";
import { renderAgenda } from "../ui/agenda.js";
import { renderCourseList } from "../ui/courseList.js";
import { renderDetails } from "../ui/detailsPanel.js";
import { renderCustomCatalogDropdown } from "../autocomplete/details.js";
import { exportICS } from "../exporters/ics.js";
import { exportGoogleCalendar } from "../exporters/googleCalender.js";
import { exportPNG } from "../exporters/png.js";
import { bookmarkletHref } from "../importers/aims.js";

export function renderViews() {
	$("timetable-view").hidden = state.view !== "table";
	$("agenda-view").hidden = state.view !== "agenda";
	$("view-table").classList.toggle("active", state.view === "table");
	$("view-agenda").classList.toggle("active", state.view === "agenda");
	if (state.view === "table") renderTimetable();
	else renderAgenda();
}

export function renderAll() {
	renderCourseList();
	renderViews();
	renderDetails();
}

export function applyTheme() {
	const dark = state.theme ? state.theme === "dark" : systemDark.matches;
	document.body.classList.toggle("dark", dark);
	document.body.classList.toggle("light", !dark);
}

export function toggleTheme() {
	const dark = document.body.classList.contains("dark");
	state.theme = dark ? "light" : "dark";
	save();
	applyTheme();
}

export function setupShell() {
	$("export-run").addEventListener("click", () => {
		if (state.courses.length === 0) return;
		const format = $("export-format").value;
		if (format === "ics") exportICS();
		else if (format === "gcal") exportGoogleCalendar();
		else if (format === "png-dark") exportPNG("dark");
		else if (format === "png-light") exportPNG("light");
		else window.print();
	});

	$("view-table").addEventListener("click", () => {
		state.view = "table";
		save();
		renderViews();
	});
	$("view-agenda").addEventListener("click", () => {
		state.view = "agenda";
		save();
		renderViews();
	});

	const segSelect = $("segment-filter-select");
	if (segSelect) {
		segSelect.value = state.segmentFilter || "all";
		segSelect.addEventListener("change", e => {
			state.segmentFilter = e.target.value;
			save();
			renderAll();
		});
	}

	const openAddCourseModal = () => {
		if (!$("find-row").hidden) $("find-close").click();
		const dlg = $("add-course-dialog");
		$("modal-course-code").value = "";
		$("modal-course-preview").replaceChildren();
		const hint = el(
			"span",
			"",
			"Start typing a course code to search the catalog..."
		);
		hint.style.opacity = "0.6";
		$("modal-course-preview").append(hint);
		dlg.showModal();
		$("modal-course-code").focus();
	};

	$("add-course").addEventListener("click", openAddCourseModal);
	$("add-course-close").addEventListener("click", () =>
		$("add-course-dialog").close()
	);
	$("add-course-cancel").addEventListener("click", () =>
		$("add-course-dialog").close()
	);

	const updateModalPreview = () => {
		const code = $("modal-course-code").value.trim().toUpperCase();
		const preview = $("modal-course-preview");
		const submitBtn = $("add-course-submit");
		preview.replaceChildren();

		if (!code) {
			const hint = el(
				"span",
				"",
				"Start typing a course code to search the catalog..."
			);
			hint.style.opacity = "0.6";
			preview.append(hint);
			if (submitBtn) submitBtn.disabled = true;
			return;
		}

		const dup = state.courses.find(
			c => (c.code || "").trim().toUpperCase() === code
		);
		if (dup) {
			const tag = el("div", "");
			tag.style.color = "var(--text-danger, #e74c3c)";
			tag.innerHTML = `<strong>⚠ ${code} is already in your timetable</strong><br><span style="opacity:0.85; font-size:12px;">"${courseTitle(dup)}" (Slot ${dup.slot.toUpperCase()}) is already added.</span>`;
			preview.append(tag);
			if (submitBtn) submitBtn.disabled = true;
			return;
		}

		if (submitBtn) submitBtn.disabled = false;

		const entry = window.COURSE_CATALOG
			? window.COURSE_CATALOG[code]
			: null;
		if (entry) {
			const tag = el("div", "");
			tag.style.color = "var(--text-success, #879a39)";
			tag.style.wordBreak = "break-word";
			tag.style.whiteSpace = "normal";
			tag.innerHTML = `<strong>✓ ${entry.code}</strong> — ${entry.name || "Untitled"}<br><span style="opacity:0.8; font-size:12px; display:inline-block; margin-top:2px;">Slot ${entry.slot ? entry.slot.toUpperCase() : "N/A"} • ${entry.location || "No location"} • ${entry.instructors || "No instructor listed"}</span>`;
			preview.append(tag);
		} else {
			const tag = el("div", "");
			tag.style.opacity = "0.7";
			tag.style.wordBreak = "break-word";
			tag.style.whiteSpace = "normal";
			tag.innerHTML = `<strong>+ ${code}</strong><br><span style="font-size:12px;">(Custom course code — details can be edited in the sidebar)</span>`;
			preview.append(tag);
		}
	};

	renderCustomCatalogDropdown(
		"modal-course-code",
		"modal-catalog-dropdown",
		cat => {
			$("modal-course-code").value = cat.code;
			updateModalPreview();
		}
	);

	$("modal-course-code").addEventListener("input", updateModalPreview);

	$("add-course-form").addEventListener("submit", e => {
		e.preventDefault();
		const code = $("modal-course-code").value.trim().toUpperCase();
		if (!code) return;

		const dup = state.courses.find(
			c => (c.code || "").trim().toUpperCase() === code
		);
		if (dup) {
			selectCourse(dup.id);
			$("add-course-dialog").close();
			return;
		}

		const entry = window.COURSE_CATALOG
			? window.COURSE_CATALOG[code]
			: null;
		if (entry) {
			addCourseFromCatalog(entry);
		} else {
			const used = new Set(state.courses.map(c => c.slot));
			const slot = SLOT_ORDER.find(s => !used.has(s)) || "a";
			const course = makeCourse({ slot, code });
			state.courses.push(course);
			selectCourse(course.id);
		}

		$("add-course-dialog").close();
	});

	const openFind = () => {
		$("courses-header").hidden = true;
		$("find-row").hidden = false;
		$("course-search-input").focus();
	};
	const closeFind = () => {
		setSearchQuery("");
		$("course-search-input").value = "";
		$("find-row").hidden = true;
		$("courses-header").hidden = false;
		renderCourseList();
	};
	$("search-toggle").addEventListener("click", openFind);
	$("find-close").addEventListener("click", closeFind);
	$("course-search-input").addEventListener("input", e => {
		setSearchQuery(e.target.value);
		renderCourseList();
	});
	$("course-search-input").addEventListener("keydown", e => {
		if (e.key === "Escape") {
			e.stopPropagation();
			closeFind();
		}
	});

	$("theme-toggle").addEventListener("click", toggleTheme);

	// morph panel toggles through the View Transitions API where supported
	const morph = apply => {
		if (
			document.startViewTransition &&
			!window.matchMedia("(prefers-reduced-motion: reduce)").matches
		) {
			document.startViewTransition(apply);
		} else {
			apply();
		}
	};
	const setCollapsed = v =>
		morph(() => {
			state.sidebarCollapsed = v;
			document.body.classList.toggle("sidebar-collapsed", v);
			save();
		});
	const setDetailsCollapsed = v =>
		morph(() => {
			state.detailsCollapsed = v;
			document.body.classList.toggle("details-collapsed", v);
			save();
		});
	window.setDetailsCollapsed = setDetailsCollapsed;
	$("collapse-sidebar").addEventListener("click", () => setCollapsed(true));
	$("expand-sidebar").addEventListener("click", () => setCollapsed(false));
	$("collapse-details").addEventListener("click", () =>
		setDetailsCollapsed(true)
	);
	$("expand-details").addEventListener("click", () =>
		setDetailsCollapsed(false)
	);
	document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
	document.body.classList.toggle(
		"details-collapsed",
		!!state.detailsCollapsed
	);

	// AIMS import dialog
	$("bookmarklet").href = bookmarkletHref();
	$("bookmarklet").addEventListener("click", e => e.preventDefault()); // drag it, don't click
	$("import-open").addEventListener("click", () =>
		$("import-dialog").showModal()
	);
	$("import-close").addEventListener("click", () =>
		$("import-dialog").close()
	);

	// shortcuts modal
	const isMac = /Mac|iPhone|iPad/.test(
		navigator.platform || navigator.userAgent
	);
	document.querySelectorAll(".mod-key").forEach(k => {
		k.textContent = isMac ? "⌘" : "Ctrl";
	});
	$("shortcuts-open").addEventListener("click", () =>
		$("shortcuts-dialog").showModal()
	);
	$("shortcuts-close").addEventListener("click", () =>
		$("shortcuts-dialog").close()
	);

	// print in light theme
	window.addEventListener("beforeprint", () => {
		document.body.dataset.wasDark = document.body.classList.contains("dark")
			? "1"
			: "";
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
