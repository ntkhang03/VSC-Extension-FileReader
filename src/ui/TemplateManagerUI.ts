import * as vscode from "vscode";
import { Template } from "../types";

export class TemplateManagerUI {
  public static render(context: vscode.ExtensionContext) {
    const panel = vscode.window.createWebviewPanel(
      "manageTemplates",
      "Template Manager Pro",
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true
      }
    );

    // Function to update the entire UI
    const updateUI = () => {
      const freshConfig = vscode.workspace.getConfiguration("fileReader");
      const templates = freshConfig.get<Template[]>("templates", []) || [];
      const defaultTemplate = freshConfig.get<string>("defaultTemplate", "");
      panel.webview.html = this.getHtmlContent(templates, defaultTemplate);
    };

    updateUI(); // Initial render

    // Listen for configuration changes to update the UI in real-time
    const configListener = vscode.workspace.onDidChangeConfiguration((e) => {
      if (
        e.affectsConfiguration("fileReader.templates") ||
        e.affectsConfiguration("fileReader.defaultTemplate")
      ) {
        updateUI();
      }
    });

    panel.onDidDispose(() => {
      configListener.dispose();
    });

    panel.webview.onDidReceiveMessage(async (msg) => {
      const freshConfig = vscode.workspace.getConfiguration("fileReader");
      const currentTemplates =
        freshConfig.get<Template[]>("templates", []) || [];

      switch (msg.command) {
        case "save":
          const dataToSave = msg.data;
          let newTemplates = [...currentTemplates];

          if (
            dataToSave.originalName &&
            dataToSave.originalName !== dataToSave.name
          ) {
            newTemplates = newTemplates.filter(
              (t) => t.name !== dataToSave.originalName
            );
          }

          const existsIndex = newTemplates.findIndex(
            (t) => t.name === dataToSave.name
          );

          if (existsIndex > -1) {
            const confirmed = await vscode.window.showWarningMessage(
              `A template named '${dataToSave.name}' already exists. Do you want to overwrite it?`,
              { modal: true },
              "Yes, Overwrite",
              "No, Cancel"
            );
            if (!confirmed || confirmed === "No, Cancel") {
              return;
            }
            newTemplates[existsIndex] = {
              ...newTemplates[existsIndex],
              ...dataToSave
            };
          } else {
            const { originalName, ...templateToAdd } = dataToSave;
            newTemplates.push(templateToAdd);
          }

          await freshConfig.update(
            "templates",
            newTemplates,
            vscode.ConfigurationTarget.Global
          );
          vscode.window.showInformationMessage(
            `Template '${dataToSave.name}' saved successfully!`
          );
          break;

        case "delete":
          const templateNameToDelete = msg.name;
          const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to delete template '${templateNameToDelete}'? This action cannot be undone.`,
            { modal: true },
            "Yes, Delete",
            "No, Cancel"
          );

          if (confirmed === "Yes, Delete") {
            const filtered = currentTemplates.filter(
              (t) => t.name !== templateNameToDelete
            );
            await freshConfig.update(
              "templates",
              filtered,
              vscode.ConfigurationTarget.Global
            );

            if (
              freshConfig.get<string>("defaultTemplate") ===
              templateNameToDelete
            ) {
              await freshConfig.update(
                "defaultTemplate",
                "",
                vscode.ConfigurationTarget.Global
              );
            }
            vscode.window.showInformationMessage(
              `Template '${templateNameToDelete}' deleted.`
            );
          }
          break;

        case "setDefault":
          const templateNameForDefault = msg.name;
          await freshConfig.update(
            "defaultTemplate",
            templateNameForDefault,
            vscode.ConfigurationTarget.Global
          );
          vscode.window.showInformationMessage(
            `'${templateNameForDefault}' set as default template.`
          );
          break;
      }
    });
  }

  private static getHtmlContent(
    templates: Template[],
    defaultName: string
  ): string {
    const templateCards = templates
      .map(
        (t) => `
     <div class="card ${t.name === defaultName ? "default" : ""}" data-template-name="${t.name}">
  <div class="card-header">
    <strong>${t.name}</strong>
    <div style="display: flex; gap: 5px;">
      ${t.name === defaultName ? '<span class="badge">Default</span>' : ""}
      ${t.renderContent === false ? '<span class="badge" style="background: var(--vscode-descriptionForeground); opacity: 0.8;">Tree Only</span>' : ""}
      ${t.removeCommonPath === true ? '<span class="badge" style="background: var(--vscode-textLink-foreground); opacity: 0.8;">Trim Path</span>' : ""}
    </div>
  </div>
  <div class="card-body">
    <pre style="font-size: 10px; opacity: 0.6; margin: 5px 0;">${t.fileLayout ? t.fileLayout.substring(0, 50) + "..." : "No file layout"}</pre>
  </div>
  <div class="card-actions">
    <button class="btn-secondary" onclick="editTemplate('${t.name}')">Edit</button>
    <button class="btn-secondary" onclick="setDefault('${t.name}')">Set Default</button>
    <button class="btn-danger" onclick="deleteTemplate('${t.name}')">Delete</button>
  </div>
</div>
    `
      )
      .join("");

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Template Manager Pro</title>
        <style>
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
            flex: 0 0 450px; 
            padding: 20px;
            border-left: 1px solid var(--vscode-widget-border);
            position: sticky;
            top: 20px;
            height: calc(100vh - 40px); /* Adjust height */
            overflow-y: auto;
            border-radius: 6px;
            background: var(--vscode-panel-background);
          }
          h2 { font-weight: 500; margin-top: 0; color: var(--vscode-textLink-foreground); margin-bottom: 20px; }
          
          /* Search Bar */
          .search-bar {
            margin-bottom: 20px;
            position: sticky;
            top: 0;
            background: var(--vscode-editor-background);
            padding: 10px 0;
            z-index: 10;
            border-bottom: 1px solid var(--vscode-widget-border);
          }
          .search-bar input {
            width: 100%;
            padding: 8px 10px;
            background: var(--vscode-input-background);
            border: 1px solid var(--vscode-input-border);
            color: var(--vscode-input-foreground);
            border-radius: 4px;
          }

          /* Card Style */
          .card {
            background: var(--vscode-welcomePage-tileBackground);
            border: 1px solid var(--vscode-widget-border);
            border-radius: 6px;
            padding: 15px;
            margin-bottom: 15px;
            transition: border-color 0.2s, transform 0.2s;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
          }
          .card:hover { 
            border-color: var(--vscode-focusBorder); 
            transform: translateY(-2px);
            box-shadow: 0 4px 10px rgba(0,0,0,0.15);
          }
          .card.default { border-left: 4px solid var(--vscode-button-background); }
          .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
          .card-header strong { font-size: 1.1em; }
          .badge { background: var(--vscode-button-background); color: var(--vscode-button-foreground); padding: 2px 8px; border-radius: 10px; font-size: 10px; white-space: nowrap; }
          .card-actions { margin-top: 15px; display: flex; gap: 8px; flex-wrap: wrap; }
          
          /* Form Style */
          .form-group { margin-bottom: 15px; }
          label { display: block; margin-bottom: 5px; font-size: 12px; font-weight: bold; opacity: 0.8; }
          input, select, textarea {
            width: 100%;
            box-sizing: border-box;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            padding: 10px;
            border-radius: 4px;
            outline: none;
            font-family: var(--vscode-font-family);
            font-size: 13px;
          }
          textarea { font-family: 'SF Mono', 'Courier New', monospace; resize: vertical; min-height: 80px; }
          input:focus, textarea:focus { border-color: var(--vscode-focusBorder); box-shadow: 0 0 0 1px var(--vscode-focusBorder); }

          .hint { font-size: 11px; opacity: 0.7; margin-top: 4px; color: var(--vscode-descriptionForeground); }
          .hint b { color: var(--vscode-textLink-foreground); font-weight: normal; }

          /* Button Style */
          button {
            cursor: pointer;
            padding: 8px 12px;
            border-radius: 4px;
            border: none;
            font-size: 12px;
            transition: background-color 0.2s, transform 0.1s;
          }
          button:active { transform: translateY(1px); }
          .btn-primary { 
            background: var(--vscode-button-background); 
            color: var(--vscode-button-foreground); 
            width: 100%; 
            margin-top: 20px; 
            font-weight: bold; 
            padding: 10px 12px;
            font-size: 14px;
          }
          .btn-primary:hover { background: var(--vscode-button-hoverBackground); }
          .btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
          .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
          .btn-danger { background: var(--vscode-errorForeground); color: var(--vscode-button-foreground); }
          .btn-danger:hover { background: #cf222e; } /* Slightly darker red */
          
          code, pre { 
            background: var(--vscode-textCodeBlock-background); 
            padding: 4px 6px; 
            border-radius: 3px; 
            font-family: 'SF Mono', 'Courier New', monospace;
            font-size: 0.9em;
          }

					/* CSS cho hàng checkbox */
					.checkbox-row {
						display: flex;
						align-items: center;
						gap: 10px;
						margin: 15px 0;
						cursor: pointer;
						font-size: 12px;
						font-weight: bold;
						opacity: 0.8;
					}

					.checkbox-row input[type="checkbox"] {
						width: 18px;
						height: 18px;
						margin: 0;
						accent-color: var(--vscode-textLink-foreground); /* Custom checkbox color */
						cursor: pointer;
						border: 1px solid var(--vscode-settings-checkboxBorder);
						border-radius: 3px;
						flex-shrink: 0; /* Prevent checkbox from shrinking */
					}

					/* Hi?u ?ng làm m? vùng File Layout khi t?t Render Content */
					.file-layout-section {
						transition: opacity 0.3s ease, pointer-events 0.3s ease;
					}

					.file-layout-section.disabled {
						opacity: 0.4;
						pointer-events: none; /* Không cho click/nh?p vào khi b? m? */
					}
        </style>
      </head>
      <body>
        <div class="container-list">
          <h2>Your Templates</h2>
          <div class="search-bar">
            <input type="text" id="templateSearch" placeholder="Search templates..." onkeyup="filterTemplates()">
          </div>
          <div id="list">${templateCards || "<p>No templates yet. Create one on the right!</p>"}</div>
        </div>

        <div class="container-form">
          <h2 id="form-title">Create New Template</h2>
          <input type="hidden" id="originalName"> {/* Hidden field to store original name for edits */}
          
          <div class="form-group">
            <label for="name">Template Name</label>
            <input id="name" type="text" placeholder="e.g., ChatGPT Code Prompt">
            <div class="hint">A unique name for your template.</div>
          </div>

          <div class="form-group">
            <label for="treeLayout">Tree Section Layout</label>
            <textarea id="treeLayout" rows="3">Structure:\n{{tree}}</textarea>
            <div class="hint">Variable: <b>{{tree}}</b> - Represents the file/folder structure.</div>
          </div>

					<div class="form-group">
						<label class="checkbox-row" for="renderContent">
							<input type="checkbox" id="renderContent" checked 
										onchange="toggleFileArea(this.checked)">
							Render File Contents
						</label>
            <div class="hint">If checked, file contents will be included.</div>
					</div>

          <div class="form-group">
            <label class="checkbox-row" for="removeCommonPath">
              <input type="checkbox" id="removeCommonPath">
              Remove Shared Parent Path
            </label>
            <div class="hint">Example: <b>app/src/utils.ts</b> & <b>app/src/handler/a.ts</b> ? removes <b>app/src</b></div>
          </div>

					<div id="fileArea" class="file-layout-section">
						<div class="form-group">
							<label for="fileLayout">File Block Layout</label>
							<textarea id="fileLayout" rows="8">////////////////////////\n///// {{path}} /////\n////////////////////////\n=============\n{{content}}\n=============</textarea>
							<div class="hint">Variables: <b>{{path}}</b> (file path), <b>{{content}}</b> (file content).</div>
						</div>
					</div>

          <div class="form-group">
            <label for="inc">Include (Glob Patterns)</label>
            <input id="inc" type="text" value="**/*" placeholder="e.g., **/*.ts, !**/node_modules/**">
            <div class="hint">Comma-separated glob patterns to <b>include</b> files. Default: <b>**/*</b></div>
          </div>

          <div class="form-group">
            <label for="outType">Output Type</label>
            <select id="outType">
              <option value="editor">Open in New Tab</option>
              <option value="clipboard">Copy to Clipboard</option>
            </select>
            <div class="hint">Where the generated output will be displayed.</div>
          </div>

          <!-- S?a l?i ?o?n này trong html -->
					<button id="btn-submit" class="btn-primary" onclick="save()">Save Template</button>
					<button id="btn-cancel" class="btn-secondary" onclick="resetForm()" style="margin-top: 10px; width: 100%;">Clear Form</button>
        </div>

        <script>
          const vscode = acquireVsCodeApi();
          const templatesData = ${JSON.stringify(templates)}; // Pass templates data to JS

          function toggleFileArea(isChecked) {
            const fileArea = document.getElementById('fileArea');
            if (isChecked) {
              fileArea.classList.remove('disabled');
            } else {
              fileArea.classList.add('disabled');
            }
          }

          function resetForm() {
						document.getElementById('form-title').innerText = 'Create New Template';
						document.getElementById('originalName').value = '';
						document.getElementById('name').value = '';
						document.getElementById('treeLayout').value = 'Structure:\\n{{tree}}';
						document.getElementById('renderContent').checked = true;
						document.getElementById('removeCommonPath').checked = false;
						document.getElementById('fileLayout').value = '////////////////////////\\n///// {{path}} /////\\n////////////////////////\\n=============\\n{{content}}\\n=============';
						document.getElementById('inc').value = '**/*';
						document.getElementById('outType').value = 'editor';
						toggleFileArea(true);

						// THÊM ?O?N NÀY ?? TR? L?I TEXT NÚT B?M NH? C?
						document.getElementById('btn-submit').innerText = 'Save Template';
						document.getElementById('btn-cancel').innerText = 'Clear Form';
					}

          function editTemplate(name) {
						const template = templatesData.find(t => t.name === name);
						if (template) {
							document.getElementById('form-title').innerText = 'Edit Template: ' + template.name;
							document.getElementById('originalName').value = template.name;
							document.getElementById('name').value = template.name;
							document.getElementById('treeLayout').value = template.treeLayout || 'Structure:\\n{{tree}}';
							document.getElementById('renderContent').checked = template.renderContent !== false;
							document.getElementById('removeCommonPath').checked = template.removeCommonPath === true;
							document.getElementById('fileLayout').value = template.fileLayout || '////////////////////////\\n///// {{path}} /////\\n////////////////////////\\n=============\\n{{content}}\\n=============';
							document.getElementById('inc').value = Array.isArray(template.include) ? template.include.join(', ') : (template.include || '**/*');
							document.getElementById('outType').value = template.outputType || 'editor';
							toggleFileArea(document.getElementById('renderContent').checked);

							// THÊM ?O?N NÀY ?? ??I TEXT NÚT B?M
							document.getElementById('btn-submit').innerText = 'Update Template';
							document.getElementById('btn-cancel').innerText = 'Cancel';
						}
					}

          function save() {
            const name = document.getElementById('name').value;
            if (!name) {
              vscode.postMessage({ command: 'alert', message: 'Please enter a template name.' });
              return;
            }

            const data = {
              originalName: document.getElementById('originalName').value, // Used to identify if it's an edit
              name: name,
              renderContent: document.getElementById('renderContent').checked,
              removeCommonPath: document.getElementById('removeCommonPath').checked,
              treeLayout: document.getElementById('treeLayout').value,
              fileLayout: document.getElementById('fileLayout').value,
              include: document.getElementById('inc').value.split(',').map(s => s.trim()).filter(s => s !== ''),
              exclude: ["**/node_modules/**"], // Hardcoded for now, could be an input field
              outputType: document.getElementById('outType').value
            };
            
            vscode.postMessage({ command: 'save', data });
            resetForm(); // Reset form after saving
          }

          function deleteTemplate(name) {
            vscode.postMessage({ command: 'delete', name });
          }

          function setDefault(name) {
            vscode.postMessage({ command: 'setDefault', name });
          }

          function filterTemplates() {
            const input = document.getElementById('templateSearch');
            const filter = input.value.toLowerCase();
            const cards = document.querySelectorAll('.card');
            cards.forEach(card => {
              const templateName = card.getAttribute('data-template-name').toLowerCase();
              if (templateName.includes(filter)) {
                card.style.display = '';
              } else {
                card.style.display = 'none';
              }
            });
          }

          // Initial state for fileArea based on checkbox
          document.addEventListener('DOMContentLoaded', () => {
            toggleFileArea(document.getElementById('renderContent').checked);
          });

          // Handle alerts from VS Code extension
          window.addEventListener('message', event => {
              const message = event.data;
              if (message.command === 'alert') {
                  alert(message.message);
              }
          });

        </script>
      </body>
      </html>
    `;
  }
}
