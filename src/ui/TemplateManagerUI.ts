import * as vscode from "vscode";
import type { Template } from "../types";

export class TemplateManagerUI {
	public static render(context: vscode.ExtensionContext) {
		const panel = vscode.window.createWebviewPanel(
			"manageTemplates",
			"Template Manager Pro",
			vscode.ViewColumn.One,
			{
				enableScripts: true,
				retainContextWhenHidden: true,
			},
		);

		const config = vscode.workspace.getConfiguration("treeTemplate");
		const templates = config.get<Template[]>("templates", []) || [];
		const defaultTemplate = config.get<string>("defaultTemplate", "");

		panel.webview.html = this.getHtmlContent(templates, defaultTemplate);

		// X? lý tin nh?n t? UI
		panel.webview.onDidReceiveMessage(async (msg) => {
			const currentTemplates =
				config.get<Template[]>("templates", []) || [];

			switch (msg.command) {
				case "save":
					// Ki?m tra trùng tên
					const exists = currentTemplates.findIndex(
						(t) => t.name === msg.data.name,
					);
					let newTemplates = [...currentTemplates];
					if (exists > -1) {
						newTemplates[exists] = msg.data;
					} else {
						newTemplates.push(msg.data);
					}
					await config.update(
						"templates",
						newTemplates,
						vscode.ConfigurationTarget.Global,
					);
					vscode.window.showInformationMessage(
						`Saved template: ${msg.data.name}`,
					);
					break;

				case "delete":
					const filtered = currentTemplates.filter(
						(t) => t.name !== msg.name,
					);
					await config.update(
						"templates",
						filtered,
						vscode.ConfigurationTarget.Global,
					);
					vscode.window.showWarningMessage(
						`Deleted template: ${msg.name}`,
					);
					break;

				case "setDefault":
					await config.update(
						"defaultTemplate",
						msg.name,
						vscode.ConfigurationTarget.Global,
					);
					vscode.window.showInformationMessage(
						`Default set to: ${msg.name}`,
					);
					break;
			}

			// Refresh l?i UI sau khi update
			const updatedConfig =
				vscode.workspace.getConfiguration("treeTemplate");
			panel.webview.html = this.getHtmlContent(
				updatedConfig.get<Template[]>("templates", []) || [],
				updatedConfig.get<string>("defaultTemplate", ""),
			);
		});
	}

	private static getHtmlContent(
		templates: Template[],
		defaultName: string,
	): string {
		const templateCards = templates
			.map(
				(t) => `
      <div class="card ${t.name === defaultName ? "default" : ""}">
        <div class="card-header">
          <strong>${t.name}</strong>
          ${t.name === defaultName ? '<span class="badge">Default</span>' : ""}
        </div>
        <div class="card-body">
          <code>Delim: ${t.delimiter}</code><br/>
          <small>Inc: ${t.include.join(", ")}</small>
        </div>
        <div class="card-actions">
          <button class="btn-secondary" onclick="setDefault('${t.name}')">Set Default</button>
          <button class="btn-danger" onclick="deleteTemplate('${t.name}')">Delete</button>
        </div>
      </div>
    `,
			)
			.join("");

		return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          :root {
            --spacing: 15px;
          }
          body {
            padding: 20px;
            color: var(--vscode-foreground);
            font-family: var(--vscode-font-family);
            background-color: var(--vscode-editor-background);
            display: flex;
            gap: 30px;
          }
          .container-list { flex: 1; }
          .container-form { 
            flex: 0 0 350px; 
            padding: 20px;
            border-left: 1px solid var(--vscode-widget-border);
            position: sticky;
            top: 20px;
            height: fit-content;
          }
          h2 { font-weight: 500; margin-top: 0; color: var(--vscode-textLink-foreground); }
          
          /* Card Style */
          .card {
            background: var(--vscode-welcomePage-tileBackground);
            border: 1px solid var(--vscode-widget-border);
            border-radius: 6px;
            padding: 15px;
            margin-bottom: 15px;
            transition: transform 0.2s, border-color 0.2s;
          }
          .card:hover { border-color: var(--vscode-focusBorder); }
          .card.default { border-left: 4px solid var(--vscode-button-background); }
          .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
          .badge { background: var(--vscode-button-background); color: var(--vscode-button-foreground); padding: 2px 6px; border-radius: 4px; font-size: 10px; }
          
          /* Form Style */
          .form-group { margin-bottom: 15px; }
          label { display: block; margin-bottom: 5px; font-size: 12px; opacity: 0.8; }
          input, select {
            width: 100%;
            box-sizing: border-box;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            padding: 8px;
            border-radius: 4px;
            outline: none;
          }
          input:focus { border-color: var(--vscode-focusBorder); }

          /* Button Style */
          button {
            cursor: pointer;
            padding: 6px 12px;
            border-radius: 4px;
            border: none;
            font-size: 12px;
          }
          .btn-primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); width: 100%; padding: 10px; }
          .btn-primary:hover { background: var(--vscode-button-hoverBackground); }
          .btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
          .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
          .btn-danger { background: #d73a49; color: white; }
          .btn-danger:hover { background: #b31d28; }
          
          code { background: var(--vscode-textCodeBlock-background); padding: 2px 4px; border-radius: 3px; }
        </style>
      </head>
      <body>
        <div class="container-list">
          <h2>Existing Templates</h2>
          <div id="list">${templateCards || "<p>No templates yet.</p>"}</div>
        </div>

        <div class="container-form">
          <h2>Create / Edit</h2>
          <div class="form-group">
            <label>Template Name</label>
            <input id="name" type="text" placeholder="e.g., Markdown AI Prompt">
          </div>
          <div class="form-group">
            <label>Delimiter</label>
            <input id="delim" type="text" value="======">
          </div>
          <div class="form-group">
            <label>Include (Glob)</label>
            <input id="inc" type="text" value="**/*">
          </div>
          <div class="form-group">
            <label>Exclude (Comma separated)</label>
            <input id="exc" type="text" value="**/node_modules/**, .git/**, **/dist/**">
          </div>
          <div class="form-group">
            <label>Output Type</label>
            <select id="outType">
              <option value="editor">Open in Editor</option>
              <option value="clipboard">Copy to Clipboard</option>
            </select>
          </div>
          <button class="btn-primary" onclick="save()">Save Template</button>
        </div>

        <script>
          const vscode = acquireVsCodeApi();

          function save() {
            const data = {
              name: document.getElementById('name').value,
              delimiter: document.getElementById('delim').value,
              include: [document.getElementById('inc').value],
              exclude: document.getElementById('exc').value.split(',').map(s => s.trim()),
              outputType: document.getElementById('outType').value
            };
            if(!data.name) return;
            vscode.postMessage({ command: 'save', data });
          }

          function deleteTemplate(name) {
            vscode.postMessage({ command: 'delete', name });
          }

          function setDefault(name) {
            vscode.postMessage({ command: 'setDefault', name });
          }
        </script>
      </body>
      </html>
    `;
	}
}
