import { eachEvent, icsEscape, icsStamp } from "../utils/exports.js";
import { courseTitle } from "../state.js";

export function exportICS() {
	let ics =
		"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Fractable//Timetable//EN\r\n";
	let i = 0;
	eachEvent((c, date, start, end, range) => {
		const until = range.end.replace(/-/g, "") + "T235959";
		const desc = [
			c.code && `Course code: ${c.code}`,
			c.instructors && `Instructors: ${c.instructors}`,
		]
			.filter(Boolean)
			.map(icsEscape)
			.join("\\n");
		ics += "BEGIN:VEVENT\r\n";
		ics += `UID:fractable-${c.id}-${i++}@fractable\r\n`;
		ics += `SUMMARY:${icsEscape(courseTitle(c))}\r\n`;
		if (desc) ics += `DESCRIPTION:${desc}\r\n`;
		if (c.location) ics += `LOCATION:${icsEscape(c.location)}\r\n`;
		ics += `DTSTART;TZID=Asia/Kolkata:${icsStamp(date, start)}\r\n`;
		ics += `DTEND;TZID=Asia/Kolkata:${icsStamp(date, end)}\r\n`;
		ics += `RRULE:FREQ=WEEKLY;UNTIL=${until}Z\r\n`;
		ics += "END:VEVENT\r\n";
	});
	ics += "END:VCALENDAR\r\n";

	const blob = new Blob([ics], { type: "text/calendar" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = "fractable.ics";
	link.click();
	URL.revokeObjectURL(link.href);
}
