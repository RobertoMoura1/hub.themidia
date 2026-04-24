export const STAGE_ORDER = ['Novo','Qualificado','Proposta','Negociação','Ganho','Perdido','Fechado'] as const;

export const STAGE_VALUES = {
  Novo: "Novo",
  Qualificado: "Qualificado", 
  Proposta: "Proposta",
  Negociação: "Negociação",
  Ganho: "Ganho",
  Perdido: "Perdido",
  Fechado: "Fechado"
} as const;

export const STAGE_COLOR: Record<(typeof STAGE_ORDER)[number], string> = {
  Novo:'#ED0E8B',
  Qualificado:'#00B2FF',
  Proposta:'#F3825C',
  Negociação:'hsl(240 6% 10%)', /* FORÇADO: cinza em vez de amarelo */
  Ganho:'#00D68F',
  Perdido:'#6B7280',
  Fechado:'#4C51BF',
};

export const STAGE_MAPPING = {
  novo: 'Novo',
  qualificado: 'Qualificado', 
  proposta: 'Proposta',
  negociacao: 'Negociação',
  ganho: 'Ganho',
  perdido: 'Perdido',
  fechado: 'Fechado'
} as const;

export type StageKey = keyof typeof STAGE_MAPPING;
export type StageName = (typeof STAGE_ORDER)[number];

// Utility functions
const ALLOWED_STAGES = new Set(Object.values(STAGE_VALUES));

export function sanitizeStage(stage: string | null | undefined): StageName {
  if (!stage) return "Novo";
  return ALLOWED_STAGES.has(stage as StageName) ? (stage as StageName) : "Novo";
}