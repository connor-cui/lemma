export * from './checks/index';
export * from './flat';
export * from './katex';
export * from './limits';
export * from './mathml-canon';
export * from './normalize';
export * from './png';
export * from './problem';
export * from './raster';
export * from './sanitize';
export * from './statement';
export * from './svg';
export * from './tokenize';
export * from './unicode';

import { KATEX_VERSION } from './katex';
import { DOMPURIFY_VERSION } from './sanitize';

/** Renderer identity recorded with every content version (Appendix A.1 problem_content.renderer). */
export const RENDERER_ID = `katex@${KATEX_VERSION}+dompurify@${DOMPURIFY_VERSION}`;
