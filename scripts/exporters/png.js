import { FLEX, COLUMNS, DAYS, DAY_ABBR, LOGO_GLYPH } from "../constants.js";
import { placementsByDay, dayBlocks, blockInfo } from "../utils/timetable.js";
import { clipText } from "../utils/exports.js";

export function exportPNG(theme) {
	const dark = theme === "dark";
	const T = dark
		? {
				paper: "#100F0F",
				border: "rgba(255, 252, 240, 0.14)",
				letter: "#575653",
				day: "#878580",
				time: "#6F6E69",
				conflict: "#D14D41",
				title: "#CECDC3",
				chip: c => ({
					bg: FLEX[c][800],
					tx: FLEX[c][200],
					tx2: FLEX[c][500],
					edge: FLEX[c][600],
				}),
			}
		: {
				paper: "#FFFCF0",
				border: "rgba(16, 15, 15, 0.14)",
				letter: "#B7B5AC",
				day: "#6F6E69",
				time: "#9F9D96",
				conflict: "#AF3029",
				title: "#100F0F",
				chip: c => ({
					bg: FLEX[c][100],
					tx: FLEX[c][700],
					tx2: FLEX[c][600],
					edge: FLEX[c][300],
				}),
			};

	const M = 56,
		DW = 64,
		LW = 32,
		G = 10,
		HH = 64,
		RH = 120,
		W1 = 200,
		W2 = 280;
	const TH = 56,
		FH = 64; // header (title) and footer (logo) bands
	const xs = [];
	let x = M + DW + G;
	for (let i = 0; i < 4; i++) {
		xs.push([x, W1]);
		x += W1 + G;
	}
	const lunchX = x;
	x += LW + G;
	for (let i = 0; i < 2; i++) {
		xs.push([x, W2]);
		x += W2 + G;
	}
	const W = x - G + M;
	const top = M + TH;
	const gridBottom = top + HH + 5 * (RH + G) - G;
	const H = gridBottom + FH + M;

	const canvas = document.createElement("canvas");
	canvas.width = W * 2;
	canvas.height = H * 2;
	const ctx = canvas.getContext("2d");
	ctx.scale(2, 2);
	const font = (size, weight = 450, mono = false) =>
		`${weight} ${size}px ${
			mono
				? 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
				: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Helvetica, sans-serif'
		}`;

	ctx.fillStyle = T.paper;
	ctx.fillRect(0, 0, W, H);

	// header
	ctx.textAlign = "center";
	ctx.fillStyle = T.title;
	ctx.font = font(28, 550);
	try {
		ctx.letterSpacing = "-0.8px";
	} catch (err) {
		/* older canvas */
	}
	ctx.fillText("Timetable", W / 2, M + 26);
	try {
		ctx.letterSpacing = "0px";
	} catch (err) {
		/* older canvas */
	}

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
			const single = entries.length === 1;

			ctx.beginPath();
			ctx.roundRect(bx, y, bw, RH, 10);
			if (single) {
				ctx.fillStyle = T.chip(entries[0].p.course.color).bg;
				ctx.fill();
			}
			ctx.strokeStyle = single
				? entries[0].conflict
					? T.conflict
					: T.chip(entries[0].p.course.color).edge
				: T.border;
			ctx.stroke();

			if (single) {
				const c = entries[0].p.course;
				const p = entries[0].p;
				const cc = T.chip(c.color);

				const cornerText =
					c.slot === "custom"
						? `${p.start}–${p.end}`
						: label.toUpperCase();
				ctx.textAlign = "left";
				ctx.font = font(12, 500, true);
				ctx.fillStyle = cc.tx2;
				ctx.fillText(cornerText, bx + 12, y + 22);

				ctx.font = font(16, 600);
				ctx.fillStyle = cc.tx;
				ctx.fillText(
					clipText(ctx, c.code || "Untitled", bw - 24),
					bx + 12,
					y + 54
				);

				ctx.font = font(13, 450);
				ctx.fillStyle = cc.tx2;
				ctx.fillText(clipText(ctx, c.name, bw - 24), bx + 12, y + 74);

				const sub = [
					c.location,
					c.slot === "custom" ? "" : `${p.start}–${p.end}`,
				]
					.filter(Boolean)
					.join(" · ");
				if (sub) {
					ctx.font = font(11, 550);
					ctx.fillStyle = cc.tx2;
					ctx.fillText(clipText(ctx, sub, bw - 24), bx + 12, y + 94);
				}
			} else if (entries.length > 1) {
				ctx.textAlign = "left";
				ctx.font = font(12, 400, true);
				ctx.fillStyle = T.letter;
				ctx.fillText(label.toUpperCase(), bx + 12, y + 22);

				const ch =
					(RH - 36 - 6 * (entries.length - 1)) / entries.length;
				entries.forEach(({ p, conflict }, k) => {
					const cy = y + 30 + k * (ch + 6);
					const cc = T.chip(p.course.color);
					ctx.beginPath();
					ctx.roundRect(bx + 6, cy, bw - 12, ch, 8);
					ctx.fillStyle = cc.bg;
					ctx.fill();
					ctx.strokeStyle = conflict ? T.conflict : cc.edge;
					ctx.stroke();
					ctx.font = font(13, 550);
					ctx.fillStyle = cc.tx;
					const str =
						p.course.slot === "custom"
							? `${p.course.code} (${p.start}–${p.end})`
							: p.course.code;
					ctx.fillText(
						clipText(ctx, str, bw - 36),
						bx + 16,
						cy + ch / 2 + 5
					);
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
