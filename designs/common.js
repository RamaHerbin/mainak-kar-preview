// Copy button next to the email address, and formulas on pages that load KaTeX.
for (const el of document.querySelectorAll("[data-name][data-domain]")) {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = "Copy email";
	button.addEventListener("click", async () => {
		try {
			await navigator.clipboard.writeText([el.dataset.name, el.dataset.domain].join(String.fromCharCode(64)));
			button.textContent = "Copied";
		} catch {
			button.textContent = "Copy failed";
		}
		setTimeout(() => (button.textContent = "Copy email"), 2000);
	});
	el.append(" ", button);
}
window.renderMathInElement?.(document.querySelector("header"), {
	delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
	throwOnError: false,
});
