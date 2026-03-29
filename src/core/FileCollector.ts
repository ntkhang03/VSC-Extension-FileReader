import * as vscode from "vscode";
import { minimatch } from "minimatch";

export async function collectFiles(
	uris: vscode.Uri[],
	include: string[],
	exclude: string[],
) {
	const allFiles: vscode.Uri[] = [];

	for (const uri of uris) {
		const stat = await vscode.workspace.fs.stat(uri);
		if (stat.type === vscode.FileType.File) {
			allFiles.push(uri);
		} else {
			const pattern = new vscode.RelativePattern(uri.fsPath, "**/*");
			const found = await vscode.workspace.findFiles(pattern);
			allFiles.push(...found);
		}
	}

	return allFiles.filter((file) => {
		const relPath = vscode.workspace.asRelativePath(file, false);
		const isIncluded = include.some((p) =>
			minimatch(relPath, p, { dot: true }),
		);
		const isExcluded = exclude.some((p) =>
			minimatch(relPath, p, { dot: true }),
		);
		return isIncluded && !isExcluded;
	});
}
