/* ---------- schedule constants (IITH fractal system) ---------- */
// Slot definitions, segment bounds, color palettes

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const DAY_ABBR = {
	Monday: "MON",
	Tuesday: "TUE",
	Wednesday: "WED",
	Thursday: "THU",
	Friday: "FRI",
};
export const DAY_SHORT = {
	Monday: "Mon",
	Tuesday: "Tue",
	Wednesday: "Wed",
	Thursday: "Thu",
	Friday: "Fri",
};

// grid columns (index 0..5; lunch sits between 3 and 4)
export const COLUMNS = [
	{ start: "09:00", end: "09:55" },
	{ start: "10:00", end: "10:55" },
	{ start: "11:00", end: "11:55" },
	{ start: "12:00", end: "12:55" },
	{ start: "14:30", end: "15:55" },
	{ start: "16:00", end: "17:25" },
];

export const SLOT_TIMES = {
	a: [
		["Monday", "09:00", "09:55"],
		["Wednesday", "11:00", "11:55"],
		["Thursday", "10:00", "10:55"],
	],
	b: [
		["Monday", "10:00", "10:55"],
		["Wednesday", "09:00", "09:55"],
		["Thursday", "11:00", "11:55"],
	],
	c: [
		["Monday", "11:00", "11:55"],
		["Wednesday", "10:00", "10:55"],
		["Thursday", "09:00", "09:55"],
	],
	d: [
		["Monday", "12:00", "12:55"],
		["Tuesday", "09:00", "09:55"],
		["Friday", "11:00", "11:55"],
	],
	e: [
		["Tuesday", "10:00", "10:55"],
		["Thursday", "12:00", "12:55"],
		["Friday", "09:00", "09:55"],
	],
	f: [
		["Tuesday", "11:00", "11:55"],
		["Wednesday", "14:30", "15:25"],
		["Friday", "10:00", "10:55"],
	],
	g: [
		["Tuesday", "12:00", "12:55"],
		["Wednesday", "12:00", "12:55"],
		["Friday", "12:00", "12:55"],
	],
	p: [
		["Monday", "14:30", "15:55"],
		["Thursday", "16:00", "17:25"],
	],
	q: [
		["Monday", "16:00", "17:25"],
		["Thursday", "14:30", "15:55"],
	],
	r: [
		["Tuesday", "14:30", "15:55"],
		["Friday", "16:00", "17:25"],
	],
	s: [
		["Tuesday", "16:00", "17:25"],
		["Friday", "14:30", "15:55"],
	],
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

export const SLOT_ORDER = [
	"a",
	"b",
	"c",
	"d",
	"e",
	"f",
	"g",
	"p",
	"q",
	"r",
	"s",
	"fn1",
	"fn2",
	"fn3",
	"fn4",
	"fn5",
	"an1",
	"an2",
	"an3",
	"an4",
	"an5",
	"custom",
];

// slot letters shown in empty cells: per day, base slot for each column
export const BASE_GRID = {
	Monday: ["a", "b", "c", "d", "p", "q"],
	Tuesday: ["d", "e", "f", "g", "r", "s"],
	Wednesday: ["b", "c", "a", "g", "f", ""],
	Thursday: ["c", "a", "b", "e", "q", "p"],
	Friday: ["e", "f", "d", "g", "s", "r"],
};

export const SEGMENTS = ["1-2", "1-4", "1-6", "3-4", "3-6", "5-6"];

// Segment boundaries from the institute schedule (Fall 2026)
export const SEGMENT_BOUNDS = {
	1: { start: "2026-07-27", end: "2026-08-11" },
	2: { start: "2026-08-12", end: "2026-08-28" },
	3: { start: "2026-08-31", end: "2026-09-16" },
	4: { start: "2026-09-17", end: "2026-10-05" },
	5: { start: "2026-10-06", end: "2026-10-28" },
	6: { start: "2026-10-29", end: "2026-11-13" },
};

export const COLOR_NAMES = [
	"red",
	"orange",
	"yellow",
	"green",
	"cyan",
	"blue",
	"purple",
	"magenta",
];

export const COLOR_HEX = {
	red: "#D14D41",
	orange: "#DA702C",
	yellow: "#D0A215",
	green: "#879A39",
	cyan: "#3AA99F",
	blue: "#4385BE",
	purple: "#8B7EC8",
	magenta: "#CE5D97",
};

export const DEFAULT_SLOT_COLOR = {
	a: "red",
	b: "green",
	c: "blue",
	d: "yellow",
	e: "purple",
	f: "orange",
	g: "magenta",
	p: "cyan",
	q: "red",
	r: "green",
	s: "blue",
	fn1: "red",
	fn2: "yellow",
	fn3: "green",
	fn4: "blue",
	fn5: "purple",
	an1: "cyan",
	an2: "green",
	an3: "orange",
	an4: "red",
	an5: "blue",
	custom: "cyan",
};

/* ---------- Constants for Export ---------- */
export const LOGO_GLYPH = [
	{
		d: "M5.46191 7.18591C8.16675 7.18609 10.3594 9.37947 10.3594 12.0844C10.3592 14.7891 8.16665 16.9816 5.46191 16.9818C2.75703 16.9818 0.56365 14.7892 0.563477 12.0844C0.563477 9.37936 2.75693 7.18591 5.46191 7.18591Z",
		s: "#313D07",
	},
	{
		d: "M6.30225 9.87463C9.00709 9.87481 11.1997 12.0682 11.1997 14.7731C11.1995 17.4778 9.00698 19.6704 6.30225 19.6705C3.59736 19.6705 1.40398 17.4779 1.40381 14.7731C1.40381 12.0681 3.59726 9.87463 6.30225 9.87463Z",
		s: "#3D4C07",
	},
	{
		d: "M8.31885 11.8912C11.032 11.8914 13.2163 14.0554 13.2163 16.7057C13.2161 19.3558 11.0318 21.519 8.31885 21.5192C5.60571 21.5192 3.42061 19.3559 3.42041 16.7057C3.42041 14.0553 5.60559 11.8912 8.31885 11.8912Z",
		s: "#485B06",
	},
	{
		d: "M11.0076 12.5635C13.7124 12.5637 15.905 14.757 15.905 17.4619C15.9049 20.1666 13.7123 22.3592 11.0076 22.3594C8.30269 22.3594 6.1093 20.1668 6.10913 17.4619C6.10913 14.7569 8.30258 12.5635 11.0076 12.5635Z",
		s: "#536907",
	},
	{
		d: "M13.6963 11.8912C16.4094 11.8914 18.5938 14.0554 18.5938 16.7057C18.5936 19.3558 16.4093 21.519 13.6963 21.5192C10.9832 21.5192 8.79805 19.3559 8.79785 16.7057C8.79785 14.0553 10.983 11.8912 13.6963 11.8912Z",
		s: "#536907",
	},
	{
		d: "M15.6289 9.87463C18.2791 9.87483 20.4424 12.0599 20.4424 14.7731C20.4422 17.4861 18.279 19.6703 15.6289 19.6705C12.9786 19.6705 10.8146 17.4862 10.8145 14.7731C10.8145 12.0598 12.9785 9.87463 15.6289 9.87463Z",
		s: "#5D7608",
	},
	{
		d: "M16.385 7.18591C19.0899 7.18609 21.2825 9.37947 21.2825 12.0844C21.2823 14.7891 19.0897 16.9816 16.385 16.9818C13.6801 16.9818 11.4867 14.7892 11.4866 12.0844C11.4866 9.37936 13.68 7.18591 16.385 7.18591Z",
		s: "#66800B",
	},
	{
		d: "M15.6289 4.49707C18.2791 4.49727 20.4424 6.68237 20.4424 9.39551C20.4422 12.1085 18.279 14.2928 15.6289 14.293C12.9786 14.293 10.8146 12.1086 10.8145 9.39551C10.8145 6.68225 12.9785 4.49707 15.6289 4.49707Z",
		s: "#6E8615",
	},
	{
		d: "M13.6963 2.48047C16.4011 2.48064 18.5938 4.67402 18.5938 7.37891C18.5936 10.0836 16.401 12.2762 13.6963 12.2764C10.9914 12.2764 8.79803 10.0837 8.79785 7.37891C8.79785 4.67392 10.9913 2.48047 13.6963 2.48047Z",
		s: "#7F932D",
	},
	{
		d: "M11.0076 1.64026C13.7124 1.64043 15.905 3.83381 15.905 6.5387C15.9049 9.24343 13.7123 11.436 11.0076 11.4362C8.30269 11.4362 6.1093 9.24354 6.10913 6.5387C6.10913 3.83371 8.30258 1.64026 11.0076 1.64026Z",
		s: "#879A39",
	},
	{
		d: "M8.31885 2.48047C11.0237 2.48064 13.2163 4.67402 13.2163 7.37891C13.2161 10.0836 11.0236 12.2762 8.31885 12.2764C5.61397 12.2764 3.42058 10.0837 3.42041 7.37891C3.42041 4.67392 5.61386 2.48047 8.31885 2.48047Z",
		s: "#93A343",
	},
];

export const FLEX = {
	red: {
		100: "#FFCABB",
		200: "#F89A8A",
		500: "#C03E35",
		600: "#AF3029",
		700: "#942822",
		800: "#6C201C",
	},
	orange: {
		100: "#FED3AF",
		200: "#F9AE77",
		500: "#CB6120",
		600: "#BC5215",
		700: "#9D4310",
		800: "#71320D",
	},
	yellow: {
		100: "#F6E2A0",
		200: "#ECCB60",
		500: "#BE9207",
		600: "#AD8301",
		700: "#8E6B01",
		800: "#664D01",
	},
	green: {
		100: "#DDE2B2",
		200: "#BEC97E",
		500: "#768D21",
		600: "#66800B",
		700: "#536907",
		800: "#3D4C07",
	},
	cyan: {
		100: "#BFE8D9",
		200: "#87D3C3",
		500: "#2F968D",
		600: "#24837B",
		700: "#1C6C66",
		800: "#164F4A",
	},
	blue: {
		100: "#C6DDE8",
		200: "#92BFDB",
		500: "#3171B2",
		600: "#205EA6",
		700: "#1A4F8C",
		800: "#163B66",
	},
	purple: {
		100: "#E2D9E9",
		200: "#C4B9E0",
		500: "#735EB5",
		600: "#5E409D",
		700: "#4F3685",
		800: "#3C2A62",
	},
	magenta: {
		100: "#FCCFDA",
		200: "#F4A4C2",
		500: "#B74583",
		600: "#A02F6F",
		700: "#87285E",
		800: "#641F46",
	},
};

/* ---------- Constants for Theme ---------- */

export const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

export function segmentRange(seg) {
	const [a, b] =
		SEGMENT_BOUNDS[seg?.[0]] && SEGMENT_BOUNDS[seg?.[2]]
			? seg.split("-")
			: ["1", "6"];
	return { start: SEGMENT_BOUNDS[a].start, end: SEGMENT_BOUNDS[b].end };
}

export function segmentOverlap(segA, segB) {
	const [aStart, aEnd] = (segA || "1-6").split("-").map(Number);
	const [bStart, bEnd] = (segB || "1-6").split("-").map(Number);
	return (aStart || 1) <= (bEnd || 6) && (bStart || 1) <= (aEnd || 6);
}

export function isCourseActiveInSegment(course, filter) {
	if (!filter || filter === "all") return true;
	const [cStart, cEnd] = (course?.segment || "1-6").split("-").map(Number);
	if (filter.includes("-")) {
		const [fStart, fEnd] = filter.split("-").map(Number);
		return (cStart || 1) <= (fEnd || 6) && (cEnd || 6) >= (fStart || 1);
	}
	const fNum = Number(filter);
	return fNum >= (cStart || 1) && fNum <= (cEnd || 6);
}
