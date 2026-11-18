// zod 4 decides at schema-construction time whether to JIT object parsers, probing `new Function`.
// Under our CSP (no 'unsafe-eval') the probe is reported as a securitypolicyviolation (AT-M1-08), and
// Workers forbid eval outright. Import this module before anything that defines zod schemas.
import { z } from 'zod';

z.config({ jitless: true });
