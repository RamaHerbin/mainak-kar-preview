// A water tank whose walls are the letters of the name.
//
// Barotropic Euler system with p = rho^2 / 2 on a staggered grid: density r in
// the cells, u on the vertical faces, v on the horizontal faces. Upwind fluxes,
// pressure taken at the new time. A face touching a letter is closed.
(async () => {
	const water = document.getElementById("water"), letters = document.getElementById("letters");
	const pauseButton = document.getElementById("pause");
	const still = matchMedia("(prefers-reduced-motion: reduce)");
	const FONT = '"Red Hat Display"', REST = 1, FRICTION = 0.9988;
	await document.fonts.load(`900 100px ${FONT}`);

	let W, H, nx, ny, h, r, r2, u, v, u2, v2, fx, fy, openU, openV, solid, image, ctx, wet;
	let paused = false, visible = true, frame = 0;

	function drawName(c, w, hgt) {
		c.font = `900 100px ${FONT}`;
		c.letterSpacing = "-2px";
		const margin = Math.max(20, Math.min(56, w * 0.04));
		const size = Math.min(((w - 2 * margin) * 0.94 * 100) / c.measureText("Mainak").width, (hgt - 130) / 1.75);
		c.font = `900 ${size}px ${FONT}`;
		c.letterSpacing = `${-0.02 * size}px`;
		c.textBaseline = "alphabetic";
		const top = Math.max(24, (hgt - 90 - 1.6 * size) / 2);
		c.fillText("Mainak", margin - 0.05 * size, top + 0.74 * size);
		c.fillText("Kar", margin - 0.05 * size, top + 1.56 * size);
	}

	function setup() {
		W = water.clientWidth; H = water.clientHeight;
		h = Math.max(3, Math.sqrt((W * H) / 62000)); // about 62,000 cells on any screen
		nx = Math.round(W / h); ny = Math.round(H / h);
		water.width = nx; water.height = ny;
		ctx = water.getContext("2d");
		image = ctx.createImageData(nx, ny);

		const dpr = Math.min(2, devicePixelRatio || 1);
		letters.width = W * dpr; letters.height = H * dpr;
		const top = letters.getContext("2d");
		top.scale(dpr, dpr);
		top.fillStyle = "#ffc22e";
		drawName(top, W, H);

		const mask = Object.assign(document.createElement("canvas"), { width: nx, height: ny }).getContext("2d", { willReadFrequently: true });
		mask.scale(nx / W, ny / H);
		drawName(mask, W, H);
		const alpha = mask.getImageData(0, 0, nx, ny).data;

		const cells = nx * ny;
		solid = new Uint8Array(cells);
		wet = 0;
		for (let k = 0; k < cells; k++) { solid[k] = alpha[4 * k + 3] > 127 ? 1 : 0; wet += 1 - solid[k]; }
		// u[k] is the left face of cell k, v[k] its top face. Outer faces stay closed.
		[r, r2, u, v, u2, v2, fx, fy] = Array.from({ length: 8 }, () => new Float32Array(cells));
		openU = new Uint8Array(cells); openV = new Uint8Array(cells);
		for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
			const k = j * nx + i;
			openU[k] = i > 0 && !solid[k] && !solid[k - 1] ? 1 : 0;
			openV[k] = j > 0 && !solid[k] && !solid[k - nx] ? 1 : 0;
		}
		breakDam();
	}

	function breakDam() {
		u.fill(0); v.fill(0);
		const edge = nx * 0.12;
		for (let k = 0; k < r.length; k++) r[k] = k % nx < edge ? 1.7 : 0.97;
		level();
	}

	// Brings the mean density back to rest, so that drops do not fill the tank.
	function level() {
		let sum = 0;
		for (let k = 0; k < r.length; k++) if (!solid[k]) sum += r[k];
		const s = (REST * wet) / sum;
		for (let k = 0; k < r.length; k++) r[k] = solid[k] ? REST : r[k] * s;
	}

	function drop(x, y, amount) {
		const ci = (x / W) * nx, cj = (y / H) * ny, R = 5;
		for (let j = Math.max(0, Math.floor(cj - 3 * R)); j < Math.min(ny, cj + 3 * R); j++)
			for (let i = Math.max(0, Math.floor(ci - 3 * R)); i < Math.min(nx, ci + 3 * R); i++) {
				const k = j * nx + i;
				if (!solid[k]) r[k] = Math.min(2.2, r[k] + amount * Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / (R * R)));
			}
		level();
	}

	function step() {
		const n = nx * ny;
		let speed = 0;
		for (let k = 0; k < n; k++) { const s = Math.abs(u[k]) + Math.abs(v[k]) + Math.sqrt(r[k]); if (s > speed) speed = s; }
		const c = 0.35 / speed; // dt / dx
		for (let k = 0; k < n; k++) {
			fx[k] = openU[k] ? u[k] * (u[k] >= 0 ? r[k - 1] : r[k]) : 0;
			fy[k] = openV[k] ? v[k] * (v[k] >= 0 ? r[k - nx] : r[k]) : 0;
		}
		for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
			const k = j * nx + i;
			r2[k] = r[k] - c * ((i < nx - 1 ? fx[k + 1] : 0) - fx[k] + (j < ny - 1 ? fy[k + nx] : 0) - fy[k]);
		}
		const up = (f, a, b) => (f >= 0 ? f * a : f * b);
		for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
			const k = j * nx + i;
			if (openU[k]) {
				const e = 0.5 * (fx[k] + (i < nx - 1 ? fx[k + 1] : 0)), w = 0.5 * (fx[k - 1] + fx[k]);
				const s = j < ny - 1 ? 0.5 * (fy[k + nx] + fy[k + nx - 1]) : 0, t = 0.5 * (fy[k] + fy[k - 1]);
				const conv = up(e, u[k], i < nx - 1 ? u[k + 1] : 0) - up(w, u[k - 1], u[k]) + up(s, u[k], j < ny - 1 ? u[k + nx] : 0) - up(t, j > 0 ? u[k - nx] : 0, u[k]);
				const press = 0.5 * (r2[k] * r2[k] - r2[k - 1] * r2[k - 1]);
				u2[k] = (FRICTION * (0.5 * (r[k] + r[k - 1]) * u[k] - c * (conv + press))) / (0.5 * (r2[k] + r2[k - 1]));
			}
			if (openV[k]) {
				const s = 0.5 * (fy[k] + (j < ny - 1 ? fy[k + nx] : 0)), t = 0.5 * (fy[k - nx] + fy[k]);
				const e = i < nx - 1 ? 0.5 * (fx[k + 1] + fx[k + 1 - nx]) : 0, w = 0.5 * (fx[k] + fx[k - nx]);
				const conv = up(s, v[k], j < ny - 1 ? v[k + nx] : 0) - up(t, v[k - nx], v[k]) + up(e, v[k], i < nx - 1 ? v[k + 1] : 0) - up(w, i > 0 ? v[k - 1] : 0, v[k]);
				const press = 0.5 * (r2[k] * r2[k] - r2[k - nx] * r2[k - nx]);
				v2[k] = (FRICTION * (0.5 * (r[k] + r[k - nx]) * v[k] - c * (conv + press))) / (0.5 * (r2[k] + r2[k - nx]));
			}
		}
		[r, r2] = [r2, r]; [u, u2] = [u2, u]; [v, v2] = [v2, v];
	}

	// Low water is ink, water at rest cobalt, high water pale pink. Slopes catch light.
	const LOW = [16, 22, 110], MID = [37, 70, 224], HIGH = [255, 214, 236];
	function paint() {
		const px = image.data;
		let most = 0;
		for (let k = 0; k < r.length; k++) {
			let q = r[k];
			if (solid[k]) q = REST;
			else most = Math.max(most, Math.abs(q - REST));
			const a = openU[k] ? r[k] - r[k - 1] : 0, b = openV[k] ? r[k] - r[k - nx] : 0;
			const z = (q - REST) * 3.4 + (a + b) * 5;
			const m = Math.min(1, Math.abs(z)), to = z > 0 ? HIGH : LOW;
			for (let g = 0; g < 3; g++) px[4 * k + g] = MID[g] + (to[g] - MID[g]) * m;
			px[4 * k + 3] = 255;
		}
		ctx.putImageData(image, 0, 0);
		return most;
	}

	function loop() {
		frame = 0;
		if (paused || !visible) return;
		for (let i = 0; i < 5; i++) step();
		if (paint() > 0.004) frame = requestAnimationFrame(loop); // stops once the water is calm
	}
	const wake = () => {
		if (still.matches) { for (let i = 0; i < 220; i++) step(); paint(); return; } // one still picture
		if (!frame) frame = requestAnimationFrame(loop);
	};
	const resume = () => { paused = false; pauseButton.textContent = "Pause"; wake(); };

	let last = 0;
	const at = (e, amount) => { const b = letters.getBoundingClientRect(); drop(e.clientX - b.left, e.clientY - b.top, amount); resume(); };
	letters.addEventListener("pointerdown", (e) => at(e, 0.9));
	letters.addEventListener("pointermove", (e) => {
		if (!e.buttons || still.matches || e.timeStamp - last < 40) return;
		last = e.timeStamp;
		at(e, 0.35);
	});
	document.getElementById("dam").addEventListener("click", () => { breakDam(); resume(); });
	pauseButton.hidden = still.matches;
	pauseButton.addEventListener("click", () => { if (paused) resume(); else { paused = true; pauseButton.textContent = "Resume"; } });
	new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !paused && !still.matches) wake(); }).observe(water);
	let timer;
	addEventListener("resize", () => {
		clearTimeout(timer);
		timer = setTimeout(() => { if (water.clientWidth !== W || Math.abs(water.clientHeight - H) > 120) { setup(); wake(); } }, 200);
	});

	setup();
	wake();
	// For checks from the console.
	window.tank = { step, state: () => { let mass = 0, bad = 0; for (let k = 0; k < r.length; k++) { if (!solid[k]) mass += r[k]; if (!(r[k] > 0)) bad++; } return { nx, ny, mass: mass / wet, bad }; } };
})();
