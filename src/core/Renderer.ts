import * as vscode from "vscode";
import { Template } from "../types";

export async function renderFinalContent(
	files: vscode.Uri[],
	template: Template,
	treeStr: string,
) {
	let sections = [treeStr, "\n"];

	for (const file of files) {
		const contentBuffer = await vscode.workspace.fs.readFile(file);
		const content = Buffer.from(contentBuffer).toString("utf8");
		const relPath = vscode.workspace.asRelativePath(file, false);

		let fileBlock = `\n${template.delimiter}\n`;
		fileBlock +=
			(template.pathWrap?.start || "") +
			relPath +
			(template.pathWrap?.end || "") +
			"\n";
		fileBlock += `${template.delimiter}\n`;
		fileBlock +=
			(template.contentWrap?.start || "") +
			content +
			(template.contentWrap?.end || "") +
			"\n";

		sections.push(fileBlock);
	}

	return sections.join("\n");
}
