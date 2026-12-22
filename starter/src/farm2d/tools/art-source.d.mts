export interface ArtFolder { dir: string; branch?: string }
export interface ArtSource {
  find(path: string): { path: string; data: Buffer } | null
  art(path: string): Buffer | null
  list(sub: string): string[]
}
export function createArtSource(root: string, folders: ArtFolder[]): ArtSource
export const folders: ArtFolder[]
export const find: ArtSource['find']
export const art: ArtSource['art']
export const list: ArtSource['list']
export function need(path: string): Buffer
export function dataUrl(buf: Buffer): string
