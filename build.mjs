// Builds the design proposals. All of them share the text of the real site.
// Run: node build.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const site = "../FlowFish22.github.io/";
const source = readFileSync(site + "index.html", "utf8");
const once = (text, from, to) => {
	if (text.split(from).length !== 2) throw new Error(`expected exactly one: ${from}`);
	return text.replace(from, () => to);
};
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));
const sections = cut('<section id="about">', "<footer>");
const footer = cut("<footer>", '<p class="figure-note">');
const nav = `<nav aria-label="Sections">${[...sections.matchAll(/<section id="(.+?)">\s*<h2>(.+?)<\/h2>/g)].map(([, id, label]) => `<a href="#${id}">${label}</a>`).join("\n")}</nav>`;
const curves = [...readFileSync(site + "files/dam-break.svg", "utf8").matchAll(/<path d="(.+?)"/g)].map((m) => m[1]);
if (curves.length !== 12) throw new Error("expected twelve curves");

const designs = [
	{ dir: "", name: "Side panel" },
	{
		dir: "2-paper", name: "Paper", katex: true,
		header: `<header>
<h1>Mainak Kar</h1>
<p>Institut de Mathématiques de Marseille, <span class="nowrap">Aix-Marseille University</span></p>
${nav}
<div class="system">$$\\begin{aligned} &\\partial_t \\rho + \\operatorname{div}(\\rho u) = 0 \\\\ &\\partial_t(\\rho u) + \\operatorname{div}(\\rho u \\otimes u) + \\frac{1}{\\varepsilon^2} \\nabla p(\\rho) = 0 \\end{aligned}$$</div>
<p class="caption">The barotropic Euler system, scaled by the Mach number $\\varepsilon$. As \${\\varepsilon \\to 0}$ the flow becomes incompressible.</p>
</header>`,
	},
	{
		dir: "3-profile", name: "Profile",
		header: `<header>
<div class="intro"><h1>Mainak Kar</h1><div><p>Numerical schemes for fluid flow models. I2M, <span class="nowrap">Aix-Marseille University</span></p>${nav}</div></div>
<svg viewBox="34 40 392 392" preserveAspectRatio="none" role="img" aria-label="Density profiles of a dam break at twelve successive times">${curves.map((d, i) => `<path d="${d}"${i === 11 ? ' class="last"' : ""}/>`).join("")}</svg>
</header>`,
		note: `Top figure: density of a dam break for the barotropic Euler system with p(ρ) = ρ²/2, at twelve successive times, the latest in the strongest colour. Explicit staggered finite volume scheme, 400 cells.`,
	},
	{
		dir: "4-wave-tank", name: "Wave tank", script: "tank.js",
		header: `<header class="tank">
<h1>Mainak Kar</h1>
<canvas id="water" aria-hidden="true"></canvas><canvas id="letters" aria-hidden="true"></canvas>
<div class="controls"><p>Click or drag to make waves. They bounce off the letters.</p>
<button type="button" id="dam">Break the dam</button><button type="button" id="pause">Pause</button></div>
</header>
<div class="lead"><p>Numerical schemes for fluid flow models. I2M, <span class="nowrap">Aix-Marseille University</span></p>${nav}</div>`,
		note: `The tank solves the barotropic Euler system with p(ρ) = ρ²/2 in your browser, with an explicit staggered finite volume scheme: density in the cells, velocity on the faces, no flow through the letters. A little friction is added so that the water calms down.`,
	},
];

const switcher = (current) => {
	const up = current.dir ? "../" : "./";
	return `<nav class="switcher" aria-label="Design proposals"><span>Design</span>${designs.map((d, i) => `<a href="${up}${d.dir ? d.dir + "/" : ""}"${d === current ? ' aria-current="page"' : ""} title="${d.name}" aria-label="Design ${i + 1}, ${d.name}">${i + 1}</a>`).join("")}</nav>`;
};
const robots = '<meta name="robots" content="noindex, nofollow">';

for (const d of designs) {
	if (!d.dir) {
		let page = once(source, '<meta charset="UTF-8">', `<meta charset="UTF-8">\n  ${robots}`);
		page = once(page, '<link rel="stylesheet" href="site.css">', '<link rel="stylesheet" href="site.css">\n  <link rel="stylesheet" href="designs/switcher.css">');
		writeFileSync("index.html", once(page, "</body>", `${switcher(d)}\n</body>`));
		continue;
	}
	mkdirSync(d.dir, { recursive: true });
	const katex = "../fancyui/katex/";
	writeFileSync(`${d.dir}/index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${robots}
<title>Mainak Kar, numerical analysis of fluid flow models</title>
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<link rel="stylesheet" href="../designs/base.css">
<link rel="stylesheet" href="../designs/${d.dir}.css">
<link rel="stylesheet" href="../designs/switcher.css">
${d.katex ? `<link rel="stylesheet" href="${katex}katex.min.css">\n<script src="${katex}katex.min.js" defer></script>\n<script src="${katex}auto-render.min.js" defer></script>\n` : ""}<script src="../designs/common.js" defer></script>
${d.script ? `<script src="../designs/${d.script}" defer></script>\n` : ""}</head>
<body>
${d.header}
<main>
${sections}</main>
${footer.trim()}
${d.note ? `<p class="figure-note">${d.note}</p>` : ""}
${switcher(d)}
</body>
</html>
`);
}
