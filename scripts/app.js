"use strict";

/* =========================================================================
   Fractable app — ES Module Entry Point
   ========================================================================= */

import { systemDark } from "./constants.js";
import { state, load, normalizeCourse } from "./state.js";
import { setupDetails } from "./autocomplete/details.js";
import { setupShell, applyTheme, renderAll } from "./ui/shell.js";
import { importFromURL, importFromHash } from "./importers/aims.js";
import { setupKeyboardShortcuts } from "./ui/keyboard.js";

systemDark.addEventListener("change", applyTheme);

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
setupKeyboardShortcuts();
importFromURL();
importFromHash();
renderAll();
