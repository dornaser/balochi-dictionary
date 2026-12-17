import { SearchEngine, type DictEntry } from "@balochi/shared";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const data = require("../assets/db/dictionary.json") as {
  version: string;
  entries: DictEntry[];
};

export function loadEngine(): SearchEngine {
  return new SearchEngine(data.entries);
}

let engine: SearchEngine | null = null;
export async function getEngine(): Promise<SearchEngine> {
  engine ??= loadEngine();
  return engine;
}
