import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2, TrendingUp } from "lucide-react";

interface QualityData {
  source: string;
  total_leads: number;
  qualificados: number;
  fracos: number;
  negociacao: number;
  ganhos: number;
  pct_qualificados: number;
}

const FEEDBACK_COLORS = {
  qualificado: "#22c55e",
  fraco: "#ef4444", 
  negociacao: "#3b82f6",
  ganho: "#ED0E8B"
};

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text 
      x={x} 
      y={y} 
      fill="white" 
      textAnchor={x > cx ? 'start' : 'end'} 
      dominantBaseline="central"
      className="text-xs font-medium"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export function QualityReport() {
  const [qualityData, setQualityData] = useState<QualityData[]>([]);
  const [pieData, setPieData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQualityData();
  }, []);

  const fetchQualityData = async () => {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('source, quality_feedback')
        .not('quality_feedback', 'is', null);

      if (error) throw error;

      // Agrupar por fonte e calcular estatísticas
      const sourceStats: Record<string, QualityData> = {};
      
      data?.forEach((opp) => {
        const source = opp.source || 'Sem origem';
        
        if (!sourceStats[source]) {
          sourceStats[source] = {
            source,
            total_leads: 0,
            qualificados: 0,
            fracos: 0,
            negociacao: 0,
            ganhos: 0,
            pct_qualificados: 0
          };
        }
        
        sourceStats[source].total_leads++;
        
        switch (opp.quality_feedback) {
          case 'qualificado':
            sourceStats[source].qualificados++;
            break;
          case 'fraco':
            sourceStats[source].fracos++;
            break;
          case 'negociacao':
            sourceStats[source].negociacao++;
            break;
          case 'ganho':
            sourceStats[source].ganhos++;
            break;
        }
      });

      // Calcular percentuais e preparar dados
      const processedData = Object.values(sourceStats).map(stat => ({
        ...stat,
        pct_qualificados: stat.total_leads > 0 
          ? ((stat.qualificados + stat.ganhos) / stat.total_leads) * 100 
          : 0
      })).sort((a, b) => b.pct_qualificados - a.pct_qualificados);

      setQualityData(processedData);

      // Preparar dados para gráfico de pizza (overview geral)
      const totalFeedbacks = data?.length || 0;
      if (totalFeedbacks > 0) {
        const feedbackCounts = data.reduce((acc, opp) => {
          acc[opp.quality_feedback!] = (acc[opp.quality_feedback!] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const pieChartData = Object.entries(feedbackCounts).map(([feedback, count]) => ({
          name: getFeedbackLabel(feedback),
          value: count,
          color: FEEDBACK_COLORS[feedback as keyof typeof FEEDBACK_COLORS]
        }));

        setPieData(pieChartData);
      }

    } catch (error) {
      console.error('Error fetching quality data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFeedbackLabel = (feedback: string) => {
    const labels = {
      qualificado: 'Lead Qualificado',
      fraco: 'Lead Fraco',
      negociacao: 'Em Negociação', 
      ganho: 'Fechou'
    };
    return labels[feedback as keyof typeof labels] || feedback;
  };

  const getBestSource = () => {
    if (qualityData.length === 0) return null;
    return qualityData[0];
  };

  if (loading) {
    return (
      <Card className="bg-card border-card-border">
        <CardContent className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const bestSource = getBestSource();

  return (
    <div className="space-y-6">
      {/* Header com Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Melhor Fonte de Leads
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bestSource ? (
              <div>
                <p className="text-2xl font-bold text-primary">{bestSource.source}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {bestSource.pct_qualificados.toFixed(1)}% de leads qualificados
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {bestSource.total_leads} leads • {bestSource.qualificados + bestSource.ganhos} qualificados
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">Nenhum feedback registrado ainda</p>
            )}
          </CardContent>
        </Card>

        {/* Overview Geral */}
        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle>Distribuição de Qualidade</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomizedLabel}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center">Nenhum dado disponível</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Relatório por Fonte */}
      <Card className="bg-card border-card-border">
        <CardHeader>
          <CardTitle>Qualidade por Fonte de Tráfego</CardTitle>
          <p className="text-sm text-muted-foreground">
            Percentual de leads qualificados por origem/campanha
          </p>
        </CardHeader>
        <CardContent>
          {qualityData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={qualityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis 
                    dataKey="source" 
                    tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                  />
                  <YAxis 
                    tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                    label={{ value: '% Qualificados', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: 'rgba(255,255,255,0.7)' } }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1A1B23', 
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}%`, 'Taxa de Qualificação']}
                  />
                  <Bar 
                    dataKey="pct_qualificados" 
                    fill="url(#gradient)" 
                    radius={[4, 4, 0, 0]}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ED0E8B" />
                      <stop offset="100%" stopColor="#F3825C" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
              
              {/* Tabela Detalhada */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-card-border">
                      <th className="text-left py-2">Fonte</th>
                      <th className="text-center py-2">Total</th>
                      <th className="text-center py-2">👍 Qualif.</th>
                      <th className="text-center py-2">👎 Fraco</th>
                      <th className="text-center py-2">💬 Negoc.</th>
                      <th className="text-center py-2">✅ Ganho</th>
                      <th className="text-center py-2">Taxa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {qualityData.map((row, index) => (
                      <tr key={index} className="border-b border-card-border/50">
                        <td className="py-2 font-medium">{row.source}</td>
                        <td className="text-center py-2">{row.total_leads}</td>
                        <td className="text-center py-2">{row.qualificados}</td>
                        <td className="text-center py-2">{row.fracos}</td>
                        <td className="text-center py-2">{row.negociacao}</td>
                        <td className="text-center py-2">{row.ganhos}</td>
                        <td className="text-center py-2">
                          <Badge 
                            variant="outline" 
                            className={`${
                              row.pct_qualificados >= 70 ? 'border-green-500 text-green-400' :
                              row.pct_qualificados >= 40 ? 'border-slate-500 text-slate-400' : /* FORÇADO: cinza em vez de amarelo */
                              'border-red-500 text-red-400'
                            }`}
                          >
                            {row.pct_qualificados.toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              Nenhum feedback de qualidade registrado ainda. 
              <br />
              Comece classificando seus leads no CRM para ver os relatórios aqui.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}