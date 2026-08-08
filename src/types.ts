export interface Template {
  name: string;
  // Layout cho ph?n Header (ch?a cây th? m?c)
  treeLayout: string;
  // Layout cho m?i kh?i File (l?p l?i cho t?ng file)
  fileLayout: string;
  include: string[];
  exclude: string[];
  outputType: "editor" | "clipboard";
  renderContent: boolean;
  removeCommonPath?: boolean;
}
