# 🌳 File Reader

A VS Code extension that helps you quickly generate aggregated output from multiple files using custom templates, including a directory tree and file contents.

## ✨ Key Features

- Generate output from selected files/folders in Explorer.
- Support multi-selection.
- Render directory tree using the `{{tree}}` placeholder.
- Render each file using `{{path}}` and `{{content}}` placeholders.
- Support `include` / `exclude` glob patterns for file filtering.
- Option to render tree only (`renderContent: false`).
- Option to trim shared parent path (`removeCommonPath`).
- Output to editor or clipboard (`outputType`).
- Built-in template manager UI (create/edit/delete/set default).

## 🧩 Commands

- `File Reader: Generate Template Content` (`fileReader.generate`)
  - Available in Explorer context menu.
  - Generates output from selected resources.

- `File Reader: Manage Templates` (`fileReader.manageTemplates`)
  - Opens the template management UI.
  - Accessible from Command Palette.

## ⚙️ Configuration

This extension uses the `fileReader` configuration namespace.

````json
"fileReader.templates": [
  {
    "name": "Default",
    "treeLayout": "Directory Structure:\n{{tree}}\n====================\n",
    "fileLayout": "File: {{path}}\n```\n{{content}}\n```\n",
    "renderContent": true,
    "removeCommonPath": false,
    "include": ["**/*"],
    "exclude": ["**/node_modules/**"],
    "outputType": "editor"
  }
],
"fileReader.defaultTemplate": ""
````

### Template Field Reference

- `name`: Template name.
- `treeLayout`: Header/tree layout (uses `{{tree}}`).
- `fileLayout`: Layout for each file block (uses `{{path}}`, `{{content}}`).
- `include`: Glob patterns to include.
- `exclude`: Glob patterns to exclude.
- `outputType`: `editor` or `clipboard`.
- `renderContent`: `true` to include file content, `false` for tree-only output.
- `removeCommonPath`: Remove shared parent path from output paths.

## 🚀 Quick Start

1. Open your project folder in VS Code.
2. In Explorer, select one or more files/folders.
3. Right-click → select `File Reader: Generate Template Content`.
4. If no default template is set, choose a template when prompted.
5. Output is opened in a new editor tab or copied to clipboard based on `outputType`.

## 🧪 Extension Development

```bash
npm install
npm run build
```

- Press `F5` in VS Code to run the Extension Development Host.
- Use `npm run watch` for automatic rebuild during development.

## 🗂️ Source Structure

```text
src/
├── extension.ts
├── types.ts
├── core/
│   ├── FileCollector.ts
│   ├── Renderer.ts
│   └── TreeBuilder.ts
└── ui/
    └── TemplateManagerUI.ts
```

## 📷 Screenshots

- Read selected files/folders  
  ![Read selected files/folders](./screenshots/read-multiple-files-folders.png)

- Read files from text selection  
  ![Read files from text selection](./screenshots/read-files-from-text-selection.png)

- Example output  
  ![Example output](./screenshots/example-output.png)

## 📄 License

MIT — see [LICENSE](LICENSE) for details.
