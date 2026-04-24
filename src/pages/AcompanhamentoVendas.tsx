import { useState, useMemo } from "react";
import { useRevenueData } from "@/hooks/use-revenue-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClientFilter } from "@/components/ui/client-filter";
import { useUserRoles } from "@/hooks/use-user-roles";
import { Send, FileSpreadsheet } from "lucide-react";
import { useForm } from "react-hook-form";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SaleFormData {
  date: string;
  quantity: number;
  total_value: number;
}

export default function AcompanhamentoVendas() {
  const { isAdmin } = useUserRoles();
  const [selectedClient, setSelectedClient] = useState<string | undefined>();
  const { data: revenueData, loading: revenueLoading, totals: revenueTotals, refetch } = useRevenueData();
  const [sending, setSending] = useState(false);
  const { toast } = useToast();
  
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<SaleFormData>({
    defaultValues: {
      date: '',
      quantity: 0,
      total_value: 0,
    }
  });

  // Watch quantity and total_value to calculate average ticket for form
  const quantity = watch('quantity');
  const totalValue = watch('total_value');
  const formAverageTicket = useMemo(() => {
    return quantity > 0 ? totalValue / quantity : 0;
  }, [quantity, totalValue]);

  const onSubmit = async (data: SaleFormData) => {
    setSending(true);
    try {
      // Save directly to dados_planilha_faturamento
      const { data: existingRecord } = await supabase
        .from('dados_planilha_faturamento')
        .select('id')
        .eq('data', data.date)
        .maybeSingle();

      if (existingRecord) {
        // Update existing record
        const { error: updateError } = await supabase
          .from('dados_planilha_faturamento')
          .update({
            purchases: data.quantity,
            purchase_value: data.total_value
          })
          .eq('id', existingRecord.id);

        if (updateError) throw updateError;
      } else {
        // Create new record
        const { error: insertError } = await supabase
          .from('dados_planilha_faturamento')
          .insert({
            data: data.date,
            purchases: data.quantity,
            purchase_value: data.total_value
          });

        if (insertError) throw insertError;
      }

      // Get current user for webhook
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      // Send to webhook
      const { data: webhookResult, error: webhookError } = await supabase.functions.invoke('send-webhook-sale', {
        body: {
          data: data,
          userId: user.user.id
        }
      });

      if (webhookError) {
        console.error('Webhook error:', webhookError);
      }

      toast({
        title: "Venda enviada com sucesso!",
        description: "Dados salvos e enviados para o webhook configurado.",
      });

      // Refresh data to show the new entry
      refetch();

      reset({
        date: '',
        quantity: 0,
        total_value: 0,
      });
    } catch (error) {
      console.error('Error submitting sale:', error);
      toast({
        title: "Erro ao enviar venda",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  // Cálculos baseados nos dados da planilha (agora inclui dados manuais também)
  const totalSales = revenueTotals?.totalPurchases || 0;
  const totalRevenue = revenueTotals?.totalRevenue || 0;
  const averageTicket = totalSales > 0 ? totalRevenue / totalSales : 0;

  if (revenueLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-lg text-muted-foreground">Carregando dados de vendas...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Acompanhamento de Vendas</h1>
          <p className="text-muted-foreground">Registre suas vendas diárias e acompanhe o desempenho</p>
        </div>
        {isAdmin && (
          <ClientFilter
            selectedClient={selectedClient}
            onClientChange={setSelectedClient}
          />
        )}
      </div>


      {/* Formulário de Venda Fixo */}
      <Card className="sticky top-6 z-10">
        <CardHeader>
          <CardTitle>Enviar Venda</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="date">Data</Label>
                <Input
                  id="date"
                  type="date"
                  {...register('date', { 
                    required: 'Data é obrigatória'
                  })}
                />
                {errors.date && (
                  <p className="text-sm text-destructive mt-1">{errors.date.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="quantity">Quantidade</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  {...register('quantity', { 
                    required: 'Quantidade é obrigatória',
                    min: { value: 1, message: 'Quantidade deve ser maior que 0' }
                  })}
                />
                {errors.quantity && (
                  <p className="text-sm text-destructive mt-1">{errors.quantity.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="total_value">Valor Total (R$)</Label>
                <Input
                  id="total_value"
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('total_value', { 
                    required: 'Valor é obrigatório',
                    min: { value: 0.01, message: 'Valor deve ser maior que 0' }
                  })}
                />
                {errors.total_value && (
                  <p className="text-sm text-destructive mt-1">{errors.total_value.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="average_ticket">Ticket Médio (R$)</Label>
                <Input
                  id="average_ticket"
                  type="text"
                  value={new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  }).format(formAverageTicket)}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground mt-1">Calculado automaticamente</p>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={sending} className="flex items-center gap-2">
                <Send className="w-4 h-4" />
                {sending ? 'Enviando...' : 'Enviar Venda'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Dados da Planilha de Faturamento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Dados da Planilha de Faturamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          {revenueData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum dado encontrado na planilha de faturamento.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Quantidade</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                    <TableHead className="text-right">Ticket Médio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {revenueData.map((item) => {
                    const ticketMedio = item.purchases > 0 ? item.purchase_value / item.purchases : 0;
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          {item.data ? format(parseISO(item.data), "dd/MM/yyyy") : 'N/A'}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.purchases || 0}
                        </TableCell>
                        <TableCell className="text-right">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL'
                          }).format(item.purchase_value || 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL'
                          }).format(ticketMedio)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}