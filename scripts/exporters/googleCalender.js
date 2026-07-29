import { eachEvent, icsStamp } from "../utils/exports.js";
import { courseTitle } from "../state.js";
import { confirmDialog } from "../ui/dom.js";

export async function exportGoogleCalendar() {
	const urls = [];
	eachEvent((c, date, start, end, range) => {
		const until = range.end.replace(/-/g, "") + "T235959Z";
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
	if (
		urls.length > 1 &&
		!(await confirmDialog(
			`This opens ${urls.length} Google Calendar tabs — allow pop-ups if your browser blocks them.`
		))
	)
		return;
	urls.forEach(u => window.open(u, "_blank"));
}
