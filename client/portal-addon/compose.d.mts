/** Types for compose.mjs (used by client/vite/portal.ts). */
export declare const UPSTREAM_DIR: string;
export declare const ADDON_DIR: string;
export declare const ADDON_FILES: string[];
export declare const SKIP: Set<string>;
export interface PortalPatchStep {
  file: string;
  why: string;
  anchor: string;
  before?: string;
  after?: string;
  replace?: string;
}
export declare const PATCH: PortalPatchStep[];
export declare class PortalPatchError extends Error {}
export declare function patchText(file: string, text: string): string;
export declare function readTree(dir: string): Map<string, Buffer>;
export declare function composePortal(opts?: { upstreamDir?: string; addonDir?: string; devApiUrl?: string }): Map<string, Buffer>;
