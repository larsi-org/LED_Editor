// A sunflower head (Vogel's model): LED n turns the golden angle (137.5°) further round than
// LED n-1 and sits at radius sqrt(n), so the LEDs are spread evenly over the disc and number
// from the center outward in the order they grow. N is a Fibonacci number, which closes the
// outer edge cleanly.
//
// Wire lines follow the two families of spirals a sunflower shows, one turning each way. Within
// a family, LED n is joined to the nearest of n+1, n+3, n+8, n+21, ... (one way) or n+2, n+5,
// n+13, n+34, ... (the other): every other Fibonacci number, since F times the golden angle
// lands alternately just short of and just past a whole turn. The nearest one grows with the
// radius, so the number of spirals steps up from the center outward, as in a real flower.
//
// Symmetry can only use one family, since every LED lies on one spiral of each and a symmetry
// group must be a partition. It uses the offset the lines use most often (13 at N=89): LEDs n,
// n+13, n+26, ... form one spiral arm, and clicking an LED toggles its whole arm.
const GOLDEN_ANGLE = 180 * (3 - Math.sqrt(5)); // 137.507...°, 360° divided by φ²
const SUNFLOWER_COUNTS = [13, 21, 34, 55, 89, 144, 233, 377];
const SUNFLOWER_DEFAULT = 89;

function buildSunflower(n) {
	// any i, also past the last LED (see the lines below)
	const pos = (i) => {
		const r = Math.sqrt((i + 0.5) / n);
		const angle = (i * GOLDEN_ANGLE * Math.PI) / 180;
		return { x: r * Math.cos(angle), y: -r * Math.sin(angle) };
	};
	const sunLeds = [];
	for (let i = 0; i < n; i++) sunLeds.push(pos(i));
	const dist = (i, j) => {
		const a = pos(i), b = pos(j);
		return Math.hypot(a.x - b.x, a.y - b.y);
	};

	const fib = [1, 2];
	while (fib[fib.length - 1] < 2 * n) fib.push(fib[fib.length - 1] + fib[fib.length - 2]);
	const families = [fib.filter((_, k) => k % 2 === 0), fib.filter((_, k) => k % 2 === 1)];

	// The nearest is picked as if the flower went on past LED n, and the line is left out when
	// that LED isn't there: settling for a smaller offset at the rim would cut across it.
	const sunLines = [];
	const used = new Map(); // offset -> how many lines use it
	for (const offsets of families) {
		for (let i = 0; i < n; i++) {
			let best = 0;
			for (const o of offsets) {
				if (!best || dist(i, i + o) < dist(i, i + best)) best = o;
			}
			if (i + best < n) {
				sunLines.push([i, i + best]);
				used.set(best, (used.get(best) || 0) + 1);
			}
		}
	}

	// symmetry: the spiral arms of the most used offset, n -> n+F -> ... -> back to the arm's start
	let arm = 1;
	for (const [o, count] of used) if (count > (used.get(arm) || 0)) arm = o;
	const symmetry = sunLeds.map((_, i) => i);
	for (let start = 0; start < arm; start++) {
		let last = start;
		for (let i = start + arm; i < n; i += arm) {
			symmetry[last] = i;
			last = i;
		}
		symmetry[last] = start;
	}

	// LED size follows the spacing (the closest pair), capped at the other builders' 0.1
	let closest = Infinity;
	for (const [i, j] of sunLines) closest = Math.min(closest, dist(i, j));
	const r = Math.min(0.1, Math.round(0.7 * closest * 1000) / 1000);

	applyLayoutData(`sunflower ${n}`, { leds: sunLeds, r, lines: sunLines, symmetry });
}

registerBuilder({
	id: '__sunflower__',
	label: 'Sunflower (Custom)',

	createControls() {
		const divider = tbDivider('sunflower-divider');
		const group = tbGroup('sunflower-controls');
		const nSelect = tbSelect('sunflower-n', { options: SUNFLOWER_COUNTS, value: SUNFLOWER_DEFAULT });
		const buildBtn = tbButton('sunflower-build-btn', { icon: 'fa-hammer', text: 'Build' });
		group.append(tbLabel('sunflower-n', 'N'), nSelect, buildBtn);

		buildBtn.addEventListener('click', () => this.build());
		nSelect.addEventListener('change', () => this.build());

		return { divider, group };
	},

	// params (optional): { count } from a ?builder=sunflower&count=.. URL - see sketch.js's
	// parseBuilderParams()/selectBuilder(). A count that isn't on the list falls back to the
	// selected one.
	build(params) {
		const select = document.getElementById('sunflower-n');
		const asked = parseInt(params?.count, 10);
		if (SUNFLOWER_COUNTS.includes(asked)) select.value = asked;
		const n = parseInt(select.value, 10);
		buildSunflower(n);
		recordBuild('sunflower', { count: n });
	}
});
