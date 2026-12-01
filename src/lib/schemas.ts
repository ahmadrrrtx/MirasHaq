// Zod schemas — shared contract for /api/parse and /api/report (docs/TRD §3)
import { z } from 'zod';

export const genderSchema = z.enum(['M', 'F']);
export const heirRelSchema = z.enum([
  'wife', 'husband', 'son', 'daughter', 'father', 'mother',
  'grandfather', 'grandmother', 'full_brother', 'full_sister',
  'paternal_brother', 'paternal_sister', 'maternal_brother', 'maternal_sister',
  'uncle', 'cousin'
]);

export const heirSchema = z.object({
  id: z.string().min(1).max(64),
  rel: heirRelSchema,
  gender: genderSchema,
  count: z.number().int().min(0).max(99),
  alive: z.boolean()
});

export const assetSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(['bank', 'land', 'society', 'vehicle', 'business', 'pension', 'gold', 'other']),
  label: z.string().max(200),
  valuePkr: z.number().nonnegative().optional(),
  note: z.string().max(500).optional()
});

export const heirGraphSchema = z.object({
  marhum: z.object({ gender: genderSchema }),
  heirs: z.array(heirSchema).max(40),
  assets: z.array(assetSchema).max(50),
  estate: z.object({
    debtsPkr: z.number().nonnegative().optional(),
    wasiyyahPkr: z.number().nonnegative().optional()
  }),
  jurisdiction: z.enum(['ICT', 'PUNJAB', 'SINDH', 'KPK'])
});

export type HeirGraphInput = z.infer<typeof heirGraphSchema>;
