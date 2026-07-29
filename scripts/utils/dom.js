/* ---------- dom helpers ---------- */

export const $ = id => document.getElementById(id);

export function el(tag, className, text) {
	const n = document.createElement(tag);
	if (className) n.className = className;
	if (text !== undefined) n.textContent = text;
	return n;
}
