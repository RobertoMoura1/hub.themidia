import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, endOfDay } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PerformanceBadge } from "@/components/ui/performance-badge";

interface CreativeData {
  campaignName: string;
  adSetName: string;
  adName: string;
  spent: number;
  reach: number;
  clicks: number;
  messages: number;
  cpc: number;
  costPerMessage: number;
  status: 'good' | 'regular' | 'bad';
}

// Função auxiliar para converter datas em texto para Date (Brasil timezone) - Mesma do Dashboard
const parseDate = (dateString: string) => {
  if (!dateString) return null;

  const monthMap: { [key: string]: number } = {
    'Jan': 0, 'Fev': 1, 'Mar': 2, 'Abr': 3, 'Mai': 4, 'Jun': 5,
    'Jul': 6, 'Ago': 7, 'Set': 8, 'Out': 9, 'Nov': 10, 'Dez': 11
  };

  let parsedDate: Date | null = null;

  if (dateString.includes('/')) {
    const [day, month, year] = dateString.split('/');
    let fullYear = Number(year);
    if (fullYear < 100) fullYear += 2000;
    parsedDate = new Date(fullYear, Number(month) - 1, Number(day));
  } else if (dateString.includes(' ') && dateString.length <= 6) {
    const [day, monthStr] = dateString.split(' ');
    const month = monthMap[monthStr];
    if (month !== undefined) {
      const currentYear = new Date().getFullYear();
      parsedDate = new Date(currentYear, month, Number(day));
    }
  } else if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
    const [year, month, day] = dateString.split('-');
    parsedDate = new Date(Number(year), Number(month) - 1, Number(day));
  } else {
    const finalString = dateString.includes('T') ? dateString : dateString + 'T03:00:00';
    const isoDate = new Date(finalString);
    if (!isNaN(isoDate.getTime())) {
      parsedDate = new Date(isoDate.getFullYear(), isoDate.getMonth(), isoDate.getDate());
    }
  }

  return parsedDate;
};

// Função robusta para limpar valores monetários (remove R$, pontos de milhar, troca vírgula por ponto)
const cleanNumber = (val: any): number => {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return val;

  const str = String(val).replace('R$', '').trim();
  if (!str) return 0;

  if (str.includes(',')) {
    const normalized = str.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(normalized);
    return isNaN(num) ? 0 : num;
  }

  if (str.includes('.')) {
    const parts = str.split('.');
    if (parts[parts.length - 1].length === 2) {
      const num = parseFloat(str);
      return isNaN(num) ? 0 : num;
    }
    if (parts[parts.length - 1].length === 3) {
      const num = parseFloat(str.replace(/\./g, ''));
      return isNaN(num) ? 0 : num;
    }
  }

  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
};

interface CreativePerformanceTableProps {
  startDate: Date;
  endDate: Date;
  clientEmail?: string;
}

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatNumber = (value: number) =>
  value.toLocaleString('pt-BR');

export function CreativePerformanceTable({ startDate, endDate, clientEmail }: CreativePerformanceTableProps) {
  const [creatives, setCreatives] = useState<CreativeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'spent' | 'reach' | 'cpc' | 'messages' | 'costPerMessage'>('spent');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    fetchCreativeData();
  }, [startDate, endDate, clientEmail]);

  const fetchCreativeData = async () => {
    setLoading(true);
    try {
      let allMetaAds: any[] = [];
      let from = 0;
      const pageSize = 1000;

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
        if (error) throw error;
        if (!data || data.length === 0) break;

        allMetaAds = allMetaAds.concat(data);
        if (data.length < pageSize) break;
        from += pageSize;
      }

      // Filtro em memória robusto (mesmo do Dashboard)
      const dataInicio = startOfDay(new Date(startDate));
      const dataFim = endOfDay(new Date(endDate));

      const metaAdsFiltrado = allMetaAds.filter(item => {
        const itemDate = parseDate(item.Day);
        return itemDate && itemDate >= dataInicio && itemDate <= dataFim;
      });

      // Agrupar por anúncio usando os dados filtrados
      const creativesMap = new Map<string, CreativeData>();

      metaAdsFiltrado?.forEach(row => {
        const key = `${row['Campaign Name']}_${row['Ad Set Name']}_${row['Ad Name']}`;

        if (!creativesMap.has(key)) {
          creativesMap.set(key, {
            campaignName: row['Campaign Name'] || 'N/A',
            adSetName: row['Ad Set Name'] || 'N/A',
            adName: row['Ad Name'] || 'N/A',
            spent: 0,
            reach: 0,
            clicks: 0,
            messages: 0,
            cpc: 0,
            costPerMessage: 0,
            status: 'regular' as const,
          });
        }

        const getCreativeVal = (row: any, keys: string[]) => {
          for (const k of keys) {
            if (row[k] !== undefined && row[k] !== null) return row[k];
          }
          return 0;
        };

        const creative = creativesMap.get(key)!;
        creative.spent += cleanNumber(getCreativeVal(row, ["Amount Spent", "Valor usado", "Spent", "Valor gasto"]));
        creative.reach += cleanNumber(getCreativeVal(row, ["Impressions", "Impressões"]));
        creative.clicks += cleanNumber(getCreativeVal(row, ["Clicks (All)", "Cliques", "Cliques (todos)"]));
        creative.messages += cleanNumber(getCreativeVal(row, ["Messaging Conversations Started", "Conversas", "Início de conversa"]));
      });

      const creativesArray = Array.from(creativesMap.values()).map(creative => {
        const cpc = creative.clicks > 0 ? creative.spent / creative.clicks : 0;
        const costPerMessage = creative.messages > 0 ? creative.spent / creative.messages : 0;

        // Determinar status baseado no custo por mensagem
        let status: 'good' | 'regular' | 'bad' = 'regular';
        if (costPerMessage > 0) {
          if (costPerMessage < 10) status = 'good';
          else if (costPerMessage > 20) status = 'bad';
        }

        return {
          ...creative,
          cpc,
          costPerMessage,
          status,
        };
      });

      setCreatives(creativesArray);
    } catch (error) {
      console.error('Erro ao buscar dados de criativos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const sortedCreatives = [...creatives].sort((a, b) => {
    const multiplier = sortOrder === 'asc' ? 1 : -1;
    return (a[sortBy] - b[sortBy]) * multiplier;
  });

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Análise de Desempenho dos Criativos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Carregando dados...</p>
        </CardContent>
      </Card>
    );
  }

  if (creatives.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Análise de Desempenho dos Criativos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Nenhum dado disponível para o período selecionado.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Análise de Desempenho dos Criativos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Campanha</TableHead>
                <TableHead className="font-semibold">Conjunto</TableHead>
                <TableHead className="font-semibold">Anúncio</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('spent')}
                    className="h-8 gap-1 font-semibold"
                  >
                    Valor Gasto
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('reach')}
                    className="h-8 gap-1 font-semibold"
                  >
                    Alcance
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('cpc')}
                    className="h-8 gap-1 font-semibold"
                  >
                    CPC
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('messages')}
                    className="h-8 gap-1 font-semibold"
                  >
                    Mensagens
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('costPerMessage')}
                    className="h-8 gap-1 font-semibold"
                  >
                    Custo/Msg
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead className="font-semibold">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCreatives.map((creative, index) => (
                <TableRow key={index} className="creative-table-row">
                  <TableCell className="font-medium">{creative.campaignName}</TableCell>
                  <TableCell className="text-muted-foreground">{creative.adSetName}</TableCell>
                  <TableCell className="text-muted-foreground">{creative.adName}</TableCell>
                  <TableCell className="font-semibold">{formatCurrency(creative.spent)}</TableCell>
                  <TableCell>{formatNumber(creative.reach)}</TableCell>
                  <TableCell>{formatCurrency(creative.cpc)}</TableCell>
                  <TableCell>{formatNumber(creative.messages)}</TableCell>
                  <TableCell>{formatCurrency(creative.costPerMessage)}</TableCell>
                  <TableCell>
                    <PerformanceBadge status={creative.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
