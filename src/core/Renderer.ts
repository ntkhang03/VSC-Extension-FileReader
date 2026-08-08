import * as vscode from "vscode";
import { Template } from "../types";

export async function renderFinalContent(
  files: vscode.Uri[],
  template: Template,
  treeStr: string,
  outputPaths?: string[]
) {
  // 1. Luôn render ph?n cây th? m?c
  let output = template.treeLayout.replace("{{tree}}", treeStr);

  // 2. Ch? render n?i dung file n?u tùy ch?n này ???c b?t
  if (template.renderContent) {
    for (const [index, file] of files.entries()) {
      try {
        const contentBuffer = await vscode.workspace.fs.readFile(file);
        const content = new TextDecoder().decode(contentBuffer);
        const relPath =
          outputPaths?.[index] ?? vscode.workspace.asRelativePath(file, false);

        let fileBlock = template.fileLayout
          .replace("{{path}}", relPath)
          .replace("{{content}}", content);

        output += "\n" + fileBlock + "\n";
      } catch (e) {
        // B? qua n?u file l?i ho?c không ??c ???c (file binary...)
        continue;
      }
    }
  }

  return output;
}
