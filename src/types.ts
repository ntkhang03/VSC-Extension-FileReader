export interface Template {
	name: string;
	delimiter: string;
	pathWrap?: { start?: string; end?: string };
	contentWrap?: { start?: string; end?: string };
	include: string[];
	exclude: string[];
	outputType: "editor" | "clipboard" | "file";
}
