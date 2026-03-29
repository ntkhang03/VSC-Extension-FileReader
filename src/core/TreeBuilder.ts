function buildTree(paths: string[]): string {
	const tree: any = {};
	paths.forEach((p) => {
		let current = tree;
		p.split("/").forEach((part) => {
			if (!current[part]) current[part] = {};
			current = current[part];
		});
	});

	function render(node: any, prefix = ""): string {
		const keys = Object.keys(node);
		return keys
			.map((key, i) => {
				const isLast = i === keys.length - 1;
				const line = `${prefix}${isLast ? "??? " : "??? "}${key}\n`;
				return (
					line +
					render(node[key], prefix + (isLast ? "    " : "?   "))
				);
			})
			.join("");
	}
	return render(tree);
}

export { buildTree };
