import type { RendererKind } from './types.js';
export interface InternalScreensaverOptions {
    order?: readonly RendererKind[];
}
export declare function startIdleScreensaver(timeoutSeconds: number, internal?: InternalScreensaverOptions): () => void;
//# sourceMappingURL=idle.d.ts.map