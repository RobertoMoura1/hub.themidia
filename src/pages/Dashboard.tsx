import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, DollarSign, Users, Target, ShoppingCart } from "lucide-react";
import { DashboardPeriodSelector, type DashboardPeriod } from "@/components/ui/dashboard-period-selector";
import { ClientFilter } from "@/components/ui/client-filter";
import { useUserRoles } from "@/hooks/use-user-roles";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer
} from "recharts";
import { Kpi } from "@/components/ui/kpi-card-premium";
import { MessageFunnelMini } from "@/components/ui/message-funnel-mini";
import { CreativePerformanceTable } from "@/components/ui/creative-performance-table";
import { useEffect, useRef, useState } from "react";
import { format, subDays, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameDay, startOfDay, endOfDay, startOfYear } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DayPicker, DateRange } from "react-day-picker";
import "react-day-picker/dist/style.css";
import { supabase } from "@/integrations/supabase/client";
import { useClientSettings } from "@/hooks/use-client-settings";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Smartphone, RefreshCw, Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Utility functions
const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const getDayName = (date: Date) => {
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return days[date.getDay()];
};

const calculateTrend = (current: number, previous: number) => {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const pct = (num: number, den: number) => (den > 0 ? (num / den) * 100 : 0);

type AiInsights = {
  attention: { title: string; message: string };
  opportunities: { title: string; message: string };
  positive: { title: string; message: string };
};

const fallbackInsights = (kpis: any): AiInsights => {
  const roas = Number(kpis?.roas ?? 0);
  const costPerMessage = Number(kpis?.costPerMessage ?? 0);
  const convMsgVenda = Number(kpis?.conversaoMsgVenda ?? 0);

  return {
    attention: {
      title: "Pontos de atenção",
      message:
        roas <= 1
          ? `O ROAS atual (${roas.toFixed(2)}x) está abaixo da meta. Revise público/criativo e página para reduzir desperdício.`
          : `O ROAS atual (${roas.toFixed(2)}x) pode melhorar. Teste criativos e otimize segmentação para ganhar eficiência.`,
    },
    opportunities: {
      title: "Oportunidades",
      message: `O custo por mensagem está em ${formatCurrency(costPerMessage)}. Teste variações dos criativos \"Top Performance\" para ganhar volume mantendo eficiência.`,
    },
    positive: {
      title: "Destaque positivo",
      message: `A conversão de mensagens em vendas (${convMsgVenda.toFixed(1)}%) está saudável, indicando boa aderência entre criativo e oferta.`,
    },
  };
};

const AdvancedDateRangePicker = ({ period, onPeriodChange }: { period: any, onPeriodChange: (p: any) => void }) => {
  const [open, setOpen] = useState(false);
  const [tempRange, setTempRange] = useState<DateRange | undefined>({
    from: period.startDate,
    to: period.endDate
  });
  const [compare, setCompare] = useState(false);

  const presets = [
    { label: 'Hoje', getValue: () => ({ from: startOfDay(new Date()), to: endOfDay(new Date()) }) },
    { label: 'Ontem', getValue: () => ({ from: startOfDay(subDays(new Date(), 1)), to: endOfDay(subDays(new Date(), 1)) }) },
    { label: 'Hoje e ontem', getValue: () => ({ from: startOfDay(subDays(new Date(), 1)), to: endOfDay(new Date()) }) },
    { label: 'Últimos 7 dias', getValue: () => ({ from: startOfDay(subDays(new Date(), 7)), to: endOfDay(new Date()) }) },
    { label: 'Últimos 14 dias', getValue: () => ({ from: startOfDay(subDays(new Date(), 14)), to: endOfDay(new Date()) }) },
    { label: 'Últimos 28 dias', getValue: () => ({ from: startOfDay(subDays(new Date(), 28)), to: endOfDay(new Date()) }) },
    { label: 'Últimos 30 dias', getValue: () => ({ from: startOfDay(subDays(new Date(), 30)), to: endOfDay(new Date()) }) },
    { label: 'Esta semana', getValue: () => ({ from: startOfWeek(new Date(), { weekStartsOn: 1 }), to: endOfDay(new Date()) }) },
    { label: 'Este mês', getValue: () => ({ from: startOfMonth(new Date()), to: endOfDay(new Date()) }) },
    { label: 'Mês passado', getValue: () => ({ from: startOfMonth(subMonths(new Date(), 1)), to: endOfMonth(subMonths(new Date(), 1)) }) },
    { label: 'Este ano', getValue: () => ({ from: startOfYear(new Date()), to: endOfDay(new Date()) }) },
    { label: 'Máximo', getValue: () => ({ from: new Date('2020-01-01'), to: endOfDay(new Date()) }) },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 px-4 py-2 text-[12px] font-medium bg-white border rounded-[8px] hover:bg-gray-50 transition-all shadow-sm border-[var(--color-border-tertiary)]">
          <CalendarIcon className="h-3.5 w-3.5 opacity-60" />
          <span>{format(period.startDate, "d 'de' MMM", { locale: ptBR })} → {format(period.endDate, "d 'de' MMM", { locale: ptBR })}</span>
          <ChevronDown className="h-3 w-3 opacity-40 ml-1" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 rounded-[12px] shadow-2xl border-[var(--color-border-tertiary)]" align="end">
        <div className="flex h-[400px]">
          {/* Coluna Esquerda: Presets */}
          <div className="w-[160px] border-r border-[var(--color-border-tertiary)] p-2 space-y-0.5 overflow-y-auto bg-[var(--color-background-secondary)]">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => setTempRange(p.getValue())}
                className="w-full text-left px-3 py-1.5 text-[11px] font-medium rounded-[4px] hover:bg-white transition-colors text-[var(--color-text-secondary)]"
              >
                {p.label.toLowerCase()}
              </button>
            ))}
          </div>

          {/* Centro: Calendário */}
          <div className="p-4 bg-white">
            <DayPicker
              mode="range"
              selected={tempRange}
              onSelect={setTempRange}
              numberOfMonths={2}
              locale={ptBR}
              className="rdp-custom"
            />
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-[var(--color-border-tertiary)] flex items-center justify-between bg-white rounded-b-[12px]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${compare ? 'bg-black' : 'bg-gray-200'}`} onClick={() => setCompare(!compare)}>
                <div className={`w-3 h-3 bg-white rounded-full transition-transform ${compare ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
              <span className="text-[11px] font-medium opacity-60">comparar</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <input
                type="text"
                value={tempRange?.from ? format(tempRange.from, 'dd/MM/yyyy') : ''}
                className="w-20 px-2 py-1 border rounded-[4px] text-center"
                readOnly
              />
              <span className="opacity-40">→</span>
              <input
                type="text"
                value={tempRange?.to ? format(tempRange.to, 'dd/MM/yyyy') : ''}
                className="w-20 px-2 py-1 border rounded-[4px] text-center"
                readOnly
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-1.5 text-xs font-medium hover:bg-gray-50 rounded-[6px]">cancelar</button>
            <button
              className="px-4 py-1.5 text-xs font-medium bg-black text-white rounded-[6px] hover:bg-black/90 focus:ring-2 ring-offset-2 ring-black"
              onClick={() => {
                if (tempRange?.from && tempRange?.to) {
                  onPeriodChange({
                    id: 'custom',
                    label: 'Personalizado',
                    startDate: tempRange.from,
                    endDate: tempRange.to
                  });
                  setOpen(false);
                }
              }}
            >
              atualizar
            </button>
          </div>
        </div>
        <div className="px-4 py-2 border-t border-[var(--color-border-tertiary)] text-[9px] text-[var(--color-text-tertiary)] bg-[var(--color-background-secondary)] rounded-b-[12px]">
          fuso horário: brasília (gmt-3)
        </div>
      </PopoverContent>
    </Popover>
  );
};

const ScoreCard = ({ score, metrics }: { score: number, metrics: { label: string, value: string }[] }) => {
  const color = score < 50 ? "#EF9F27" : "#639922";
  const radius = 54; // Maior (120px total aprox)
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-8 h-full border border-[var(--color-border-tertiary)] bg-white rounded-[var(--radius)] shadow-sm">
      <div className="relative w-[140px] h-[140px] mb-6">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke="var(--color-background-secondary)"
            strokeWidth="10"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[36px] font-medium leading-none" style={{ color: 'var(--color-text-primary)' }}>{Math.round(score)}</span>
          <span className="text-[12px] font-medium opacity-40 uppercase tracking-widest mt-1">score</span>
        </div>
      </div>
      <div className="w-full max-w-[240px] space-y-3">
        {metrics.map((m, i) => (
          <div key={i} className="flex justify-between items-center text-[13px] border-b border-[var(--color-background-secondary)] pb-1 last:border-0">
            <span style={{ color: 'var(--color-text-tertiary)' }}>{m.label.toLowerCase()}</span>
            <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{m.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const FunnelBar = ({
  label,
  value,
  percentage,
  fromStart,
  hint,
  color,
  isLast,
}: {
  label: string;
  value: string;
  percentage: number;
  fromStart?: number;
  hint?: string;
  color: string;
  isLast?: boolean;
}) => (
  <div className="relative">
    <div className="flex justify-between items-end mb-2">
      <div className="space-y-0.5">
        <span className="text-[12px] font-medium opacity-50 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
          {label}
        </span>
        <div className="text-[20px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
          {value}
        </div>
        {hint && (
          <div className="text-[10px] font-medium opacity-40 uppercase tracking-widest">
            {hint}
          </div>
        )}
      </div>
      <div className="text-right">
        <div className="text-[12px] font-medium opacity-40 mb-0.5">
          {percentage.toFixed(1)}%
        </div>
        {typeof fromStart === "number" && fromStart !== percentage && (
          <div className="text-[10px] font-medium opacity-25">
            acum. {fromStart.toFixed(2)}%
          </div>
        )}
      </div>
    </div>
    <div className="h-[12px] w-full rounded-full bg-[var(--color-background-secondary)] overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${percentage > 0 ? Math.max(2, percentage) : 0}%`, background: color }}
      />
    </div>
    {!isLast && (
      <div className="h-4 flex flex-col items-center mt-1 opacity-20">
        <div className="w-px h-full bg-black"></div>
      </div>
    )}
  </div>
);

// Busca paginada para faturamento com filtro de data no servidor
const fetchAllFaturamento = async (clientEmail?: string) => {
  const pageSize = 1000;
  let from = 0;
  let all: any[] = [];

  while (true) {
    let query = supabase
      .from('dados_planilha_faturamento')
      .select('purchase_value, purchases, data')
      .order('data', { ascending: false })
      .range(from, from + pageSize - 1);

    if (clientEmail) {
      query = query.eq('owner_email', clientEmail);
    }

    const { data, error } = await query;

    if (error) {
      console.error("❌ Erro no fetchAllFaturamento:", error);
      throw error;
    }
    if (!data || data.length === 0) break;

    all = all.concat(data);

    if (data.length < pageSize) break;
    from += pageSize;
  }

  return all;
};

// Busca paginada para contornar limite de 1000 linhas do PostgREST com filtro de data
const fetchAllMetaAds = async (clientEmail?: string) => {
  const pageSize = 1000;
  let from = 0;
  let all: any[] = [];

  while (true) {
    let query = supabase
      .from('dados_planilha_metaads')
      .select('*')
      .order('"Day"', { ascending: false })
      .range(from, from + pageSize - 1);

    if (clientEmail) {
      query = query.eq('owner_email', clientEmail);
    }

    const { data, error } = await query;

    if (error) {
      console.error("❌ Erro no fetchAllMetaAds:", error);
      throw error;
    }
    if (!data || data.length === 0) break;

    all = all.concat(data);

    if (data.length < pageSize) break;
    from += pageSize;
  }

  return all;
};

export default function Dashboard() {
  const { isAdmin, userEmail, loading } = useUserRoles();
  const aiReqId = useRef(0);
  const [aiInsights, setAiInsights] = useState<AiInsights | null>(null);
  const [aiInsightsLoading, setAiInsightsLoading] = useState(false);
  const [kpis, setKpis] = useState({
    faturamento: 0,
    compras: 0,
    ticketMedio: 0,
    investimento: 0,
    conversas: 0,
    impressions: 0,
    clicks: 0,
    cpc: 0,
    cpm: 0,
    costPerMessage: 0,
    roas: 0,
    taxaConversao: 0,
    conversaoMsgVenda: 0, // Nome padronizado para uso no UI
    vendas: 0,
    custoVenda: 0,
  });
  const [previousKpis, setPreviousKpis] = useState({
    faturamento: 0,
    compras: 0,
    ticketMedio: 0,
    investimento: 0,
    conversas: 0,
    impressions: 0,
    clicks: 0,
    cpc: 0,
    cpm: 0,
    costPerMessage: 0,
    roas: 0,
    taxaConversao: 0,
    conversaoMsgVenda: 0,
    vendas: 0,
    custoVenda: 0,
  });
  const [chartData, setChartData] = useState({
    revenueData: [] as any[],
    salesOriginData: [] as any[]
  });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<string | undefined>();
  const { settings } = useClientSettings();
  const [whatsappStatus, setWhatsappStatus] = useState<string>("CHECKING");
  const navigate = useNavigate();

  const STATUS_PROXY_BASE = (import.meta as any).env?.VITE_STATUS_PROXY_BASE || "";

  const ctr = pct(kpis.clicks, kpis.impressions);
  const clickToMsg = pct(kpis.conversas, kpis.clicks);
  const msgToSale = pct(kpis.vendas, kpis.conversas);
  const msgFromStart = pct(kpis.conversas, kpis.impressions);
  const saleFromStart = pct(kpis.vendas, kpis.impressions);

  const performanceScore = (() => {
    // metas (ajuste fino depois de observar mais contas)
    const ROAS_TARGET = 4; // 4x = excelente
    const CTR_TARGET = 1.2; // 1.2% = mínimo saudável
    const MSG_TO_SALE_TARGET = 5; // 5% = bom
    const COST_GOOD = 10; // <= R$10 por mensagem
    const COST_BAD = 25; // >= R$25 por mensagem

    const roasN = clamp(kpis.roas / ROAS_TARGET, 0, 1);
    const ctrN = clamp(ctr / CTR_TARGET, 0, 1);
    const msgToSaleN = clamp(kpis.conversaoMsgVenda / MSG_TO_SALE_TARGET, 0, 1);
    const costN = clamp((COST_BAD - kpis.costPerMessage) / (COST_BAD - COST_GOOD), 0, 1);

    // pesos (bottom-funnel pesa mais; top/mid dá "crédito" sem vender)
    const score =
      roasN * 40 +
      msgToSaleN * 35 +
      ctrN * 10 +
      costN * 15;

    return Math.round(score);
  })();

  const scoreExplanation =
    "Score (0–100) = ROAS (40%) + Msg→Venda (35%) + CTR (10%) + Custo/Msg (15%). " +
    "Metas: ROAS 4x, Msg→Venda 5%, CTR 1,2%, Custo/Msg bom ≤ R$10 (ruim ≥ R$25).";


  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriod>({
    id: 'ultimos-7',
    label: 'Últimos 7 dias',
    startDate: subDays(new Date(), 7),
    endDate: new Date(),
    isCustom: false
  });

  // Função auxiliar para converter datas em texto para Date (Brasil timezone)
  const parseDate = (dateString: string) => {
    if (!dateString) {
      console.log("🗓️ parseDate: string vazia");
      return null;
    }

    console.log(`🗓️ parseDate: processando "${dateString}"`);

    // Mapeamento de meses em português para números
    const monthMap: { [key: string]: number } = {
      'Jan': 0, 'Fev': 1, 'Mar': 2, 'Abr': 3, 'Mai': 4, 'Jun': 5,
      'Jul': 6, 'Ago': 7, 'Set': 8, 'Out': 9, 'Nov': 10, 'Dez': 11
    };

    let parsedDate: Date | null = null;

    // Verifica se o formato é DD/MM/YYYY
    if (dateString.includes('/')) {
      const [day, month, year] = dateString.split('/');
      const paddedDay = day.padStart(2, '0');
      const paddedMonth = month.padStart(2, '0');
      let fullYear = Number(year);
      if (fullYear < 100) fullYear += 2000;
      parsedDate = new Date(fullYear, Number(paddedMonth) - 1, Number(paddedDay));
      console.log(`📅 Formato DD/MM/YYYY: ${dateString} -> ${parsedDate.toLocaleDateString('pt-BR')}`);
    }
    // Verifica se o formato é "DD Mmm" (ex: "28 Abr")
    else if (dateString.includes(' ') && dateString.length <= 6) {
      const [day, monthStr] = dateString.split(' ');
      const month = monthMap[monthStr];
      if (month !== undefined) {
        const currentYear = new Date().getFullYear();
        parsedDate = new Date(currentYear, month, Number(day));
        console.log(`📅 Formato DD Mmm: ${dateString} -> ${parsedDate.toLocaleDateString('pt-BR')}`);
      }
    }
    // Para formato YYYY-MM-DD (formato do banco)
    else if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateString.split('-');
      parsedDate = new Date(Number(year), Number(month) - 1, Number(day));
      console.log(`📅 Formato YYYY-MM-DD: ${dateString} -> ${parsedDate.toLocaleDateString('pt-BR')}`);
    }
    // Para outros formatos (ISO completo ou parcial)
    else {
      // Se já for uma string ISO completa (tem T), não adiciona T03:00:00
      const finalString = dateString.includes('T') ? dateString : dateString + 'T03:00:00';
      const isoDate = new Date(finalString);
      if (!isNaN(isoDate.getTime())) {
        parsedDate = new Date(isoDate.getFullYear(), isoDate.getMonth(), isoDate.getDate());
        console.log(`📅 Formato ISO/Outro: ${dateString} -> ${parsedDate.toLocaleDateString('pt-BR')}`);
      }
    }

    if (!parsedDate || isNaN(parsedDate.getTime())) {
      console.log(`❌ parseDate: não conseguiu parsear "${dateString}"`);
      return null;
    }

    return parsedDate;
  };

  // Função robusta para limpar valores monetários (remove R$, pontos de milhar, troca vírgula por ponto)
  const cleanNumber = (val: any): number => {
    if (val === null || val === undefined) return 0;
    if (typeof val === 'number') return val;

    // Se for string, limpar
    const str = String(val).replace('R$', '').trim();
    if (!str) return 0;

    // Lógica inteligente para detectar formato (1.234,56 vs 1234.56)
    // Se tem vírgula, tratamos como formato brasileiro
    if (str.includes(',')) {
      const normalized = str.replace(/\./g, '').replace(',', '.');
      const num = parseFloat(normalized);
      return isNaN(num) ? 0 : num;
    }

    // Se não tem vírgula mas tem ponto, verificamos se é decimal ou milhar
    if (str.includes('.')) {
      const parts = str.split('.');
      // Se a última parte tem 2 dígitos, provavelmente é decimal (US/DB format)
      if (parts[parts.length - 1].length === 2) {
        const num = parseFloat(str);
        return isNaN(num) ? 0 : num;
      }
      // Se a última parte tem 3 dígitos, provavelmente é milhar (BR format s/ vírgula)
      if (parts[parts.length - 1].length === 3) {
        const num = parseFloat(str.replace(/\./g, ''));
        return isNaN(num) ? 0 : num;
      }
    }

    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
  };

  const clientEmail = selectedClient || (isAdmin ? undefined : userEmail);

  const loadAllData = async () => {
    if (!selectedPeriod) return;
    setIsLoading(true);

    try {
      console.log(`🔄 [DASH] Sincronização em tempo real iniciada...`);

      const dataInicio = startOfDay(new Date(selectedPeriod.startDate));
      const dataFim = endOfDay(new Date(selectedPeriod.endDate));

      // 1. Fetch data from Supabase (all pages)
      const [faturamentoData, metaAdsData] = await Promise.all([
        fetchAllFaturamento(clientEmail),
        fetchAllMetaAds(clientEmail)
      ]);

      // 2. Filter Current Period
      const faturamentoFiltrado = faturamentoData.filter(item => {
        const d = parseDate(item.data);
        return d && d >= dataInicio && d <= dataFim;
      });

      const metaAdsFiltrado = metaAdsData.filter(item => {
        const d = parseDate(item.Day);
        return d && d >= dataInicio && d <= dataFim;
      });

      // 3. Previous Period for Trends
      const diasPeriodo = Math.ceil((dataFim.getTime() - dataInicio.getTime()) / (1000 * 60 * 60 * 24));
      const startPrev = new Date(dataInicio);
      startPrev.setDate(dataInicio.getDate() - diasPeriodo);
      const endPrev = new Date(dataInicio);
      endPrev.setDate(dataInicio.getDate() - 1);

      const fatPrev = faturamentoData.filter(item => {
        const d = parseDate(item.data);
        return d && d >= startPrev && d <= endPrev;
      });

      const adsPrev = metaAdsData.filter(item => {
        const d = parseDate(item.Day);
        return d && d >= startPrev && d <= endPrev;
      });

      // 4. Calculate KPIs
      const getVal = (row: any, keys: string[]) => {
        for (const k of keys) if (row[k] != null) return row[k];
        return 0;
      };

      const calculateKpis = (fat: any[], ads: any[]) => {
        const investimento = ads.reduce((acc, r) => acc + cleanNumber(getVal(r, ["Amount Spent", "Valor usado", "Spent", "Valor gasto"])), 0);
        const faturamento = fat.reduce((acc, r) => acc + cleanNumber(r.purchase_value), 0);
        const compras = fat.reduce((acc, r) => acc + cleanNumber(r.purchases), 0);
        const conversas = ads.reduce((acc, r) => acc + cleanNumber(getVal(r, ["Messaging Conversations Started", "Conversas", "Início de conversa"])), 0);
        const clicks = ads.reduce((acc, r) => acc + cleanNumber(getVal(r, ["Clicks (All)", "Cliques", "Cliques (todos)"])), 0);
        const impressions = ads.reduce((acc, r) => acc + cleanNumber(getVal(r, ["Impressions", "Impressões"])), 0);

        return {
          investimento, faturamento, compras, conversas, clicks, impressions,
          ticketMedio: compras > 0 ? faturamento / compras : 0,
          cpc: clicks > 0 ? investimento / clicks : 0,
          cpm: impressions > 0 ? (investimento / impressions) * 1000 : 0,
          costPerMessage: conversas > 0 ? investimento / conversas : 0,
          roas: investimento > 0 ? faturamento / investimento : 0,
          taxaConversao: clicks > 0 ? (compras / clicks) * 100 : 0,
          vendas: compras,
          custoVenda: compras > 0 ? investimento / compras : 0,
          conversaoMsgVenda: conversas > 0 ? (compras / conversas) * 100 : 0
        };
      };

      const currentKpis = calculateKpis(faturamentoFiltrado, metaAdsFiltrado);
      const previousKpisData = calculateKpis(fatPrev, adsPrev);

      // 5. Update States
      setKpis(currentKpis as any);
      setPreviousKpis(previousKpisData as any);

      // 6. AI Insights (não bloqueia o carregamento do dashboard)
      const reqId = ++aiReqId.current;
      setAiInsightsLoading(true);
      supabase.functions
        .invoke("analyze-kpis", {
          body: {
            kpis: currentKpis,
            period: {
              startDate: selectedPeriod.startDate,
              endDate: selectedPeriod.endDate,
              label: selectedPeriod.label,
            },
          },
        })
        .then(({ data, error }) => {
          if (reqId !== aiReqId.current) return;

          if (error) {
            console.error("Falha ao gerar insights com IA:", error);
            setAiInsights(null);
            return;
          }

          const insights = (data as any)?.insights as AiInsights | undefined;
          if (
            insights?.attention?.message &&
            insights?.opportunities?.message &&
            insights?.positive?.message
          ) {
            setAiInsights(insights);
          } else {
            setAiInsights(null);
          }
        })
        .catch((err) => {
          if (reqId !== aiReqId.current) return;
          console.error("Erro ao chamar analyze-kpis:", err);
          setAiInsights(null);
        })
        .finally(() => {
          if (reqId !== aiReqId.current) return;
          setAiInsightsLoading(false);
        });

      // 7. Graph Data
      const revenueByDay: any = {};
      faturamentoFiltrado.forEach(r => {
        const d = parseDate(r.data); if (!d) return;
        const k = d.toDateString();
        if (!revenueByDay[k]) revenueByDay[k] = { revenue: 0, investment: 0, date: d };
        revenueByDay[k].revenue += cleanNumber(r.purchase_value);
      });
      metaAdsFiltrado.forEach(r => {
        const d = parseDate(r.Day); if (!d) return;
        const k = d.toDateString();
        if (!revenueByDay[k]) revenueByDay[k] = { revenue: 0, investment: 0, date: d };
        revenueByDay[k].investment += cleanNumber(getVal(r, ["Amount Spent", "Valor usado", "Spent", "Valor gasto"]));
      });

      setChartData({
        revenueData: Object.values(revenueByDay).sort((a: any, b: any) => a.date - b.date).map((item: any) => ({
          day: getDayName(item.date),
          revenue: item.revenue,
          investment: item.investment,
          date: item.date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
        })),
        salesOriginData: [{ label: "Meta Ads", valor: currentKpis.faturamento * 0.8 }, { label: "Orgânico", valor: currentKpis.faturamento * 0.2 }]
      });

    } catch (e) {
      console.error("Erro no reload do dashboard:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger load on change or mount
  useEffect(() => {
    if (!loading) loadAllData();
  }, [loading, selectedPeriod, selectedClient, userEmail, isAdmin]);

  // Real-time Polling: Refresh every 2 minutes for a lively feel
  useEffect(() => {
    const timer = setInterval(() => {
      console.log("⏱️ [DASH] Atualização periódica automática...");
      loadAllData();
    }, 120000); // 2 minutes
    return () => clearInterval(timer);
  }, [selectedPeriod, selectedClient, userEmail, isAdmin]);

  // WhatsApp connection check
  useEffect(() => {
    if (!STATUS_PROXY_BASE) {
      setWhatsappStatus("UNKNOWN");
      return;
    }

    const checkStatus = async () => {
      try {
        // Tentamos usar o email do usuário ou o cliente selecionado como instanceName
        const instanceName = selectedClient || userEmail?.split('@')[0];
        if (!instanceName) return;

        const u = `${STATUS_PROXY_BASE}?instanceName=${encodeURIComponent(instanceName)}`;
        const r = await fetch(u, { headers: { accept: "application/json" } });
        if (!r.ok) {
          setWhatsappStatus("DISCONNECTED");
          return;
        }
        const j = await r.json();
        const st = String(j.state || j.status || j.connectionStatus || "").toUpperCase();
        setWhatsappStatus(st);
      } catch (err) {
        console.error("Erro ao verificar status do WhatsApp:", err);
        setWhatsappStatus("ERROR");
      }
    };

    checkStatus();
    // Opcional: poll a cada 30 segundos
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, [STATUS_PROXY_BASE, selectedClient, userEmail]);


  if (isLoading) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="text-lg text-[hsl(var(--text))]">Carregando dados do dashboard...</div>
        <div className="text-sm text-[hsl(var(--muted))]">
          Buscando dados para {selectedPeriod?.label?.toLowerCase() || 'período selecionado'}...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20" style={{ color: 'var(--color-text-primary)' }}>
      {/* WhatsApp Connection Alert */}
      {whatsappStatus !== "CONNECTED" && whatsappStatus !== "CHECKING" && whatsappStatus !== "UNKNOWN" && (
        <Alert variant="destructive" className="animate-in fade-in slide-in-from-top-4 duration-500 border-0 bg-red-50 text-red-900 rounded-[12px]">
          <Smartphone className="h-4 w-4" />
          <AlertTitle className="text-sm font-medium">WhatsApp Desconectado</AlertTitle>
          <AlertDescription className="text-xs flex items-center justify-between mt-1">
            <span>Para receber leads e mensagens, seu WhatsApp precisa estar conectado.</span>
            <Button
              size="sm"
              className="bg-red-600 hover:bg-red-700 text-white border-0 shadow-none rounded-[8px] h-8"
              onClick={() => navigate('/the-midia-marketing')}
            >
              Conectar Agora
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* ─── HEADER ────────────────────────────────────────── */}
      <header className="flex items-center justify-between pb-8">
        <div>
          <h1 className="text-[32px] font-medium tracking-tight">performance dashboard</h1>
        </div>

        <div className="flex items-center gap-4">
          <ClientFilter
            onClientChange={setSelectedClient}
            selectedClient={selectedClient}
          />
          <AdvancedDateRangePicker
            period={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
          />
          <button
            onClick={() => loadAllData()}
            className="p-2.5 rounded-full hover:bg-[var(--color-background-secondary)] transition-colors border border-[var(--color-border-tertiary)] shadow-sm bg-white"
          >
            <RefreshCw className={cn("h-4 w-4 opacity-60", isLoading && "animate-spin")} />
          </button>
        </div>
      </header>

      {/* ─── MÉTRICAS PRINCIPAIS (HIGHLIGHT) ───────────────── */}
      <section className="space-y-4">
        <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30 px-1">métricas principais</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Kpi isMain title="Investimento" value={formatCurrency(kpis.investimento)} trend={calculateTrend(kpis.investimento, previousKpis.investimento)} trendMode="positive-is-bad" />
          <Kpi isMain title="Mensagens" value={kpis.conversas.toString()} trend={calculateTrend(kpis.conversas, previousKpis.conversas)} />
          <Kpi isMain title="Vendas" value={kpis.vendas.toString()} trend={calculateTrend(kpis.vendas, previousKpis.vendas)} />
          <Kpi isMain title="ROAS" value={`${kpis.roas.toFixed(2)}x`} trend={calculateTrend(kpis.roas, previousKpis.roas)} />
        </div>
      </section>

      {/* ─── MÉTRICAS SECUNDÁRIAS ──────────────────────────── */}
      <section className="space-y-4">
        <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30 px-1">análise de suporte</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Kpi title="CPM" value={formatCurrency(kpis.cpm)} trend={calculateTrend(kpis.cpm, previousKpis.cpm)} trendMode="positive-is-bad" />
          <Kpi title="CPC" value={formatCurrency(kpis.cpc)} trend={calculateTrend(kpis.cpc, previousKpis.cpc)} trendMode="positive-is-bad" />
          <Kpi title="Impressões" value={kpis.impressions.toLocaleString('pt-BR')} trend={calculateTrend(kpis.impressions, previousKpis.impressions)} />
          <Kpi title="Cliques" value={kpis.clicks.toLocaleString('pt-BR')} trend={calculateTrend(kpis.clicks, previousKpis.clicks)} />
          <Kpi title="Custo p/ msg" value={formatCurrency(kpis.costPerMessage)} trend={calculateTrend(kpis.costPerMessage, previousKpis.costPerMessage)} trendMode="positive-is-bad" />
          <Kpi title="Ticket médio" value={formatCurrency(kpis.ticketMedio)} trend={calculateTrend(kpis.ticketMedio, previousKpis.ticketMedio)} />
          <Kpi title="Custo por venda" value={formatCurrency(kpis.custoVenda)} trend={calculateTrend(kpis.custoVenda, previousKpis.custoVenda)} trendMode="positive-is-bad" />
          <Kpi title="Faturamento" value={formatCurrency(kpis.faturamento)} trend={calculateTrend(kpis.faturamento, previousKpis.faturamento)} />
          <Kpi title="Taxa msg → venda" value={`${kpis.conversaoMsgVenda.toFixed(1)}%`} trend={calculateTrend(kpis.conversaoMsgVenda, previousKpis.conversaoMsgVenda)} />
        </div>
      </section>

      {/* ─── ANÁLISE DETALHADA (SIDE-BY-SIDE) ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

        {/* Funil Proporcional */}
        <div className="lg:col-span-8 space-y-6">
          <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30">funil de conversão (proxy)</h3>
          <div className="p-8 border border-[var(--color-border-tertiary)] bg-white rounded-[var(--radius)] shadow-sm space-y-10">
            <FunnelBar label="Impressões" value={kpis.impressions.toLocaleString()} percentage={100} hint="base" color="#378ADD" />
            <FunnelBar label="Cliques" value={kpis.clicks.toLocaleString()} percentage={ctr} hint="ctr" color="#5DCAA5" />
            <FunnelBar label="Mensagens" value={kpis.conversas.toLocaleString()} percentage={clickToMsg} fromStart={msgFromStart} hint="click → msg" color="#7F77DD" />
            <FunnelBar label="Vendas" value={kpis.vendas.toLocaleString()} percentage={msgToSale} fromStart={saleFromStart} hint="msg → venda" color="#639922" isLast />
          </div>
          <div className="text-[10px] opacity-40 leading-relaxed">
            Funil calculado por agregados do período (não é atribuição 1:1 por usuário). As taxas mostram conversão entre etapas (ex.: cliques→mensagens). “acum.” é a conversão acumulada desde impressões.
          </div>
        </div>

        {/* Score Card Contextual */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex items-center justify-center gap-2">
            <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30 text-center">índice de performance</h3>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="p-1 rounded hover:bg-[var(--color-background-secondary)] opacity-60"
                  aria-label="Como o score funciona"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[320px] text-xs leading-relaxed">
                {scoreExplanation}
              </TooltipContent>
            </Tooltip>
          </div>
          <ScoreCard
            score={performanceScore}
            metrics={[
              { label: 'ROAS', value: `${kpis.roas.toFixed(2)}x` },
              { label: 'CTR', value: `${ctr.toFixed(2)}%` },
              { label: 'Msg → Venda', value: `${kpis.conversaoMsgVenda.toFixed(1)}%` },
              { label: 'Custo/Msg', value: formatCurrency(kpis.costPerMessage) },
            ]}
          />
        </div>
      </div>

      {/* ─── DIAGNÓSTICO E CRIATIVOS ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-12">
        <section className="space-y-6">
          <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30">recomendações e diagnóstico</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {aiInsightsLoading && (
              <div className="md:col-span-3 text-[11px] opacity-60">
                gerando insights com ia…
              </div>
            )}
            {(() => {
              const insights = aiInsights ?? fallbackInsights(kpis);
              return (
                <>
                  <div className="p-6 rounded-[var(--border-radius-lg)] border border-rose-100 bg-rose-50/30 text-[13px] leading-relaxed">
                    <div className="flex items-center gap-2 mb-3 text-rose-800 font-medium">
                      <div className="w-2 h-2 rounded-full bg-rose-500" />
                      {insights.attention.title}
                    </div>
                    <span className="text-rose-900/80">{insights.attention.message}</span>
                  </div>
                  <div className="p-6 rounded-[var(--border-radius-lg)] border border-amber-100 bg-amber-50/30 text-[13px] leading-relaxed">
                    <div className="flex items-center gap-2 mb-3 text-amber-800 font-medium">
                      <div className="w-2 h-2 rounded-full bg-amber-500" />
                      {insights.opportunities.title}
                    </div>
                    <span className="text-amber-900/80">{insights.opportunities.message}</span>
                  </div>
                  <div className="p-6 rounded-[var(--border-radius-lg)] border border-emerald-100 bg-emerald-50/30 text-[13px] leading-relaxed">
                    <div className="flex items-center gap-2 mb-3 text-emerald-800 font-medium">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      {insights.positive.title}
                    </div>
                    <span className="text-emerald-900/80">{insights.positive.message}</span>
                  </div>
                </>
              );
            })()}
          </div>
        </section>

        <section className="space-y-6 pt-12 border-t border-[var(--color-border-tertiary)]">
          <h3 className="text-[11px] font-medium tracking-[0.2em] uppercase opacity-30">análise detalhada de criativos</h3>
          <CreativePerformanceTable
            startDate={selectedPeriod.startDate}
            endDate={selectedPeriod.endDate}
            clientEmail={selectedClient}
          />
        </section>
      </div>
    </div>
  );
}
