import * as vscode from "vscode";
import { collectFiles } from "./core/FileCollector";
import { buildTree } from "./core/TreeBuilder";
import { renderFinalContent } from "./core/Renderer";
import { TemplateManagerUI } from "./ui/TemplateManagerUI";
import { Template } from "./types";

export function activate(context: vscode.ExtensionContext) {
	const generateCommand = vscode.commands.registerCommand(
		"treeTemplate.generate",
		async (uri: vscode.Uri, uris: vscode.Uri[]) => {
			const targets = uris && uris.length > 0 ? uris : [uri];
			const config = vscode.workspace.getConfiguration("treeTemplate");
			const templates = config.get<Template[]>("templates", []);
			let defaultTemplateName = config.get<string>("defaultTemplate");

			// 1. Ch?n Template
			let selectedTemplate = templates.find(
				(t) => t.name === defaultTemplateName,
			);
			if (!selectedTemplate) {
				const items = templates.map((t) => ({
					label: t.name,
					template: t,
				}));
				const pick = await vscode.window.showQuickPick(items, {
					placeHolder: "Select a template",
				});
				if (!pick) return;
				selectedTemplate = pick.template;
			}

			// 2. Thu th?p files
			const files = await collectFiles(
				targets,
				selectedTemplate.include,
				selectedTemplate.exclude,
			);
			const relPaths = files.map((f) =>
				vscode.workspace.asRelativePath(f, false),
			);

			// 3. Build Tree & N?i dung
			const treeStr = buildTree(relPaths);
			const finalContent = await renderFinalContent(
				files,
				selectedTemplate,
				treeStr,
			);

			// 4. Output
			if (selectedTemplate.outputType === "clipboard") {
				await vscode.env.clipboard.writeText(finalContent);
				vscode.window.showInformationMessage("Copied to clipboard!");
			} else {
				const doc = await vscode.workspace.openTextDocument({
					content: finalContent,
					language: "plaintext",
				});
				await vscode.window.showTextDocument(doc);
			}
		},
	);

	const manageCommand = vscode.commands.registerCommand(
		"treeTemplate.manageTemplates",
		() => {
			TemplateManagerUI.render(context);
		},
	);

	context.subscriptions.push(generateCommand, manageCommand);
}
