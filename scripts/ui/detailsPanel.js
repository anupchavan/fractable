/* ---------- rendering: details panel ---------- */
import { $, el } from "../utils/dom.js";
import { save, selectedCourse } from "../state.js";
import {
	DAYS,
	DAY_SHORT,
	SLOT_ORDER,
	SEGMENTS,
	COLOR_NAMES,
} from "../constants.js";
import { toMin, minToTimeStr } from "../utils/schedule.js";
import { renderCourseList } from "./courseList.js";
import { renderViews, renderAll } from "./shell.js";

export function fillSlotSelect() {
	const sel = $("f-slot");
	sel.replaceChildren();
	for (const s of SLOT_ORDER) {
		const label =
			s === "custom" ? "Custom Slot" : "Slot " + s.toUpperCase();
		const o = el("option", "", label);
		o.value = s;
		sel.append(o);
	}
}

export function fillSegmentSelect() {
	const sel = $("f-segment");
	sel.replaceChildren();
	for (const s of SEGMENTS) {
		const o = el("option", "", "Segment " + s.replace("-", "–"));
		o.value = s;
		sel.append(o);
	}
}

export function renderSwatches(course) {
	const wrap = $("swatches");
	wrap.replaceChildren();
	for (const name of COLOR_NAMES) {
		const b = el("button", `swatch swatch-${name}`);
		b.title = name;
		if (course.color === name) b.classList.add("selected");
		b.addEventListener("click", () => {
			course.color = name;
			course.colorCustom = true;
			save();
			renderAll();
		});
		wrap.append(b);
	}
}

export function renderCustomSlotBuilder(course) {
	const container = $("custom-slot-builder");
	if (!container) return;
	if (course.slot !== "custom") {
		container.hidden = true;
		return;
	}
	container.hidden = false;
	const list = $("custom-sessions-list");
	list.replaceChildren();

	if (!Array.isArray(course.customTimings)) {
		course.customTimings = [
			["Monday", "09:00", "09:55"],
			["Wednesday", "09:00", "09:55"],
		];
	}

	course.customTimings.forEach((session, idx) => {
		const [day, start, end] = session;
		const row = el("div", "custom-session-row");
		row.style.cssText =
			"display: flex; align-items: center; gap: 4px; border: 1px solid var(--f-stroke); border-radius: 5px; padding: 4px 6px; background: var(--f-ui-2);";

		const daySel = el("select", "prop-select");
		daySel.style.cssText =
			"flex: 1; height: 24px; font-size: 11px; padding: 0 4px; min-width: 0;";
		DAYS.forEach(d => {
			const opt = el("option", "", DAY_SHORT[d] || d);
			opt.value = d;
			if (d === day) opt.selected = true;
			daySel.append(opt);
		});
		daySel.addEventListener("change", () => {
			course.customTimings[idx][0] = daySel.value;
			save();
			renderCourseList();
			renderViews();
		});

		const startInput = el("input", "prop-input");
		startInput.type = "text";
		startInput.value = start;
		startInput.placeholder = "12:00";
		startInput.style.cssText =
			"width: 48px; height: 24px; font-size: 11px; text-align: center; padding: 0 2px; font-family: var(--font-mono);";

		const sep = el("span", "", "–");
		sep.style.cssText = "opacity: 0.6; font-size: 11px;";

		const endInput = el("input", "prop-input");
		endInput.type = "text";
		endInput.value = end;
		endInput.placeholder = "13:25";
		endInput.style.cssText =
			"width: 48px; height: 24px; font-size: 11px; text-align: center; padding: 0 2px; font-family: var(--font-mono);";

		const updateTimes = (isFinal = false) => {
			let sVal = startInput.value.trim();
			let eVal = endInput.value.trim();
			if (sVal.includes("-") || sVal.includes("to")) {
				const parts = sVal.split(/[-]|to/);
				if (parts.length >= 2) {
					sVal = parts[0].trim();
					eVal = parts[1].trim();
					startInput.value = sVal;
					endInput.value = eVal;
				}
			}
			if (isFinal) {
				sVal = minToTimeStr(toMin(sVal));
				eVal = minToTimeStr(toMin(eVal));
				startInput.value = sVal;
				endInput.value = eVal;
			}
			course.customTimings[idx][1] = sVal;
			course.customTimings[idx][2] = eVal;
			save();
			renderCourseList();
			renderViews();
		};

		startInput.addEventListener("input", () => updateTimes(false));
		startInput.addEventListener("change", () => updateTimes(true));
		endInput.addEventListener("input", () => updateTimes(false));
		endInput.addEventListener("change", () => updateTimes(true));

		const delBtn = el("button", "btn btn-ghost");
		delBtn.style.cssText =
			"width: 22px; height: 22px; padding: 0; display: inline-flex; align-items: center; justify-content: center; color: var(--f-danger); flex-shrink: 0;";
		delBtn.title = "Remove session";
		delBtn.type = "button";
		delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`;
		delBtn.addEventListener("click", () => {
			course.customTimings.splice(idx, 1);
			save();
			renderAll();
		});

		row.append(daySel, startInput, sep, endInput, delBtn);
		list.append(row);
	});
}

export function renderDetails() {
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

	renderCustomSlotBuilder(course);
	renderSwatches(course);
}
