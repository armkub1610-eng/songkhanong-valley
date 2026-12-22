// ชนิดของ scripts/v4-names.mjs ให้เทสต์เรียกได้
export declare const V4_PHRASES: Record<string, [string, string][]>
export declare function applyV4(file: string, text: string): { text: string; missing: string[] }
export declare function applyV4Files(): void
