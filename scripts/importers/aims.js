/* ---------- AIMS import (bookmarklet -> #import= payload) ---------- */
import { state, save, makeCourse } from "../state.js";
import { SLOT_TIMES, SLOT_ORDER, SEGMENTS } from "../constants.js";

// scrapes the latest semester on the AIMS "My Course History" page and
// sends {code, name, slot, segment, location}[] back here via the URL hash
export function bookmarkletHref() {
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

export function importFromHash() {
	const m = location.hash.match(/^#import=(.+)$/);
	if (!m) return;
	try {
		const data = JSON.parse(
			decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))
		);
		// place courses with real slots first so slotless ones take genuinely free slots
		data.sort(
			(a, b) =>
				(SLOT_TIMES[
					String(b.slot || "")
						.trim()
						.toLowerCase()
				]
					? 1
					: 0) -
				(SLOT_TIMES[
					String(a.slot || "")
						.trim()
						.toLowerCase()
				]
					? 1
					: 0)
		);
		let firstId = null;
		for (const item of data) {
			const code = String(item.code || "").trim();
			if (!code || state.courses.some(c => c.code === code)) continue;
			let slot = String(item.slot || "")
				.trim()
				.toLowerCase();
			if (!SLOT_TIMES[slot]) {
				const used = new Set(state.courses.map(c => c.slot));
				slot = SLOT_ORDER.find(x => !used.has(x)) || "a";
			}
			const course = makeCourse({
				code,
				name: String(item.name || "").trim(),
				location: String(item.location || "").trim(),
				slot,
				segment: SEGMENTS.includes(String(item.segment || "").trim())
					? String(item.segment).trim()
					: "1-6",
			});
			state.courses.push(course);
			if (!firstId) firstId = course.id;
		}
		if (firstId) {
			state.selectedId = firstId;
			save();
		}
	} catch (err) {
		/* malformed payload — ignore */
	}
	history.replaceState(null, "", location.pathname + location.search);
}

/* ---------- bookmarklet URL params (?CODE&slot?CODE2&slot2) ---------- */

export function importFromURL() {
	const params = window.location.search;
	if (!params) return;
	const pairs = params.split("?").filter(Boolean);
	let added = false;
	for (const pair of pairs) {
		const [code, slotRaw] = pair.split("&");
		if (!code || !slotRaw) continue;
		const slot = decodeURIComponent(slotRaw).toLowerCase();
		if (!SLOT_TIMES[slot]) continue;
		if (
			state.courses.some(
				c => c.slot === slot && c.code === decodeURIComponent(code)
			)
		)
			continue;
		state.courses.push(
			makeCourse({ code: decodeURIComponent(code), slot })
		);
		added = true;
	}
	if (added) save();
}
