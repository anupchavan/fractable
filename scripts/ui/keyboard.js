/* ---------- keyboard (Figma bindings + Flexoki's D for theme) ----------
   Cmd/Ctrl+\  toggle sidebar (Figma: show/hide UI)
   Cmd/Ctrl+F  find courses    Cmd/Ctrl+Shift+E  export
   Esc  close find / deselect  ⌫/Delete  remove selection
   ↑/↓  walk the course list   Enter  edit selection  D  theme */
import { $ } from "../utils/dom.js";
import { state, save, selectCourse, visibleCourses } from "../state.js";
import { toggleTheme, renderViews, renderAll } from "./shell.js";

export function setupKeyboardShortcuts() {
	document.addEventListener("keydown", e => {
		const target = e.target instanceof Element ? e.target : document.body;
		const typing = !!target.closest("input, textarea, select"); // covers options inside open pickers
		const onControl = !typing && !!target.closest("button, a, summary");
		const dialogOpen =
			$("confirm-dialog").open ||
			$("shortcuts-dialog").open ||
			$("import-dialog").open ||
			$("add-course-dialog").open;
		const mod = e.metaKey || e.ctrlKey;

		if (mod && e.key === "/") {
			e.preventDefault();
			const dlg = $("shortcuts-dialog");
			dlg.open
				? dlg.close()
				: !$("confirm-dialog").open && dlg.showModal();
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
			document.body.classList.contains("sidebar-collapsed")
				? $("expand-sidebar").click()
				: $("collapse-sidebar").click();
			return;
		}
		if (mod && !e.shiftKey && (e.key === "f" || e.key === "F")) {
			e.preventDefault();
			if (document.body.classList.contains("sidebar-collapsed"))
				$("expand-sidebar").click();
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

		if (e.key === "d") {
			toggleTheme();
			return;
		}
		if (e.key === "n") {
			e.preventDefault();
			$("add-course").click();
			return;
		}
		if (e.key === "v") {
			state.view = state.view === "table" ? "agenda" : "table";
			save();
			renderViews();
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
				const sw =
					document.querySelector("#swatches .swatch.selected") ||
					document.querySelector("#swatches .swatch");
				if (sw) sw.focus();
				return;
			}
		}
		if (e.key === "Escape" && state.selectedId) {
			state.selectedId = null;
			save();
			renderAll();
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
			const next =
				e.key === "ArrowDown"
					? Math.min(idx + 1, list.length - 1)
					: Math.max(idx <= 0 ? 0 : idx - 1, 0);
			selectCourse(list[next].id);
			return;
		}
		if (e.key === "Enter" && state.selectedId && !onControl) {
			e.preventDefault();
			$("f-code").focus();
		}
	});
}
