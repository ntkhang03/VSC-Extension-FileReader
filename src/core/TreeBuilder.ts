export function buildTree(paths: string[]): string {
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
        const line = `${prefix}${isLast ? "└── " : "├── "}${key}\n`;
        return line + render(node[key], prefix + (isLast ? "    " : "│   "));
      })
      .join("");
  }
  return render(tree);
}

export function removeSharedParentPath(paths: string[]): string[] {
  if (paths.length <= 1) return [...paths];

  const splitPaths = paths.map((path) => path.split("/").filter(Boolean));
  let sharedDepth = 0;

  while (true) {
    const segment = splitPaths[0][sharedDepth];
    if (!segment) break;

    const canKeepRemoving = splitPaths.every(
      (parts) =>
        parts.length > sharedDepth + 1 && parts[sharedDepth] === segment
    );

    if (!canKeepRemoving) break;
    sharedDepth += 1;
  }

  if (sharedDepth === 0) return [...paths];

  return splitPaths.map((parts) => {
    const trimmed = parts.slice(sharedDepth).join("/");
    return trimmed || parts[parts.length - 1];
  });
}
