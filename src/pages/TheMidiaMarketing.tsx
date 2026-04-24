import { useClientSettings } from "@/hooks/use-client-settings";
import { useRegisteredUsers } from "@/hooks/use-registered-users";
import { useClientManagement } from "@/hooks/use-client-management";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Calendar as CalendarIcon,
  ExternalLink,
  Gift,
  Clock,
  Award,
  Save,
  TrendingUp,
  Smartphone,
  Settings,
  Mail,
  Check,
  X,
  Eye,
  EyeOff,
  Facebook,
  RefreshCw
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";

export default function TheMidiaMarketing() {
  const { settings, loading, updateSettings } = useClientSettings();
  const { users, loading: usersLoading, refetch } = useRegisteredUsers();
  const { approveClient, rejectClient, loading: managementLoading } = useClientManagement();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [paymentDay1, setPaymentDay1] = useState("");
  const [paymentDay2, setPaymentDay2] = useState("");
  const [saving, setSaving] = useState(false);
  const [generatingQR, setGeneratingQR] = useState(false);
  const [qrCodeImage, setQrCodeImage] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [showAllClients, setShowAllClients] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Admin functionality
  const [availableEmails, setAvailableEmails] = useState<string[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<string>("");
  const [clientData, setClientData] = useState<any>(null);
  const [editableSettings, setEditableSettings] = useState<any>({});

  // Filter and count clients
  const { availableClients, clientStats } = useMemo(() => {
    const allClients = users || [];
    const adminEmail = 'themidiamkt@gmail.com';

    // For dropdown - filter out admin and optionally show only approved
    const availableClients = showAllClients
      ? allClients.filter(u => u.email !== adminEmail)
      : allClients.filter(u => u.email !== adminEmail && u.aprovado);

    const stats = {
      total: allClients.filter(u => u.email !== adminEmail).length,
      approved: allClients.filter(u => u.email !== adminEmail && u.aprovado).length,
      pending: allClients.filter(u => u.email !== adminEmail && !u.aprovado).length
    };

    return { availableClients, clientStats: stats };
  }, [users, showAllClients]);

  const handleApproveClient = async (clientId: string) => {
    const result = await approveClient(clientId);
    if (result.success) {
      refetch();
    }
  };

  const handleRejectClient = async (clientId: string) => {
    const result = await rejectClient(clientId);
    if (result.success) {
      refetch();
    }
  };

  // Listen for QR code updates via Supabase realtime
  useEffect(() => {
    const channel = supabase.channel('qr-updates')
      .on('broadcast', { event: 'qr-code-generated' }, (payload) => {
        console.log('Received QR code update:', payload);
        if (payload.payload?.url_imagem) {
          setQrCodeImage(payload.payload.url_imagem);
          toast({
            title: "QR Code Atualizado",
            description: "Novo QR Code recebido via webhook.",
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  // Check if user is admin
  useEffect(() => {
    const checkAdminStatus = async () => {
      const { data: user } = await supabase.auth.getUser();
      console.log('Current user email:', user?.user?.email);
      const isAdminUser = user?.user?.email === 'themidiamkt@gmail.com';
      setIsAdmin(isAdminUser);

      if (isAdminUser) {
        // Load available emails for admin
        await loadAvailableEmails();
      }
    };
    checkAdminStatus();
  }, []);

  // Load available emails for admin selection
  const loadAvailableEmails = async () => {
    try {
      const { data: clients, error } = await supabase
        .from('clientes')
        .select('email, nome_empresa')
        .eq('aprovado', true)
        .not('email', 'is', null)
        .order('nome_empresa');

      if (error) throw error;

      const emails = clients
        .map(client => client.email)
        .filter(email => email && email.trim() !== '' && email !== 'themidiamkt@gmail.com');

      setAvailableEmails([...new Set(emails)]); // Remove duplicates

      console.log('Emails carregados:', emails);
    } catch (error) {
      console.error('Error loading emails:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar lista de emails",
        variant: "destructive"
      });
    }
  };

  // Load client data when email is selected
  const loadClientData = async (email: string) => {
    try {
      const { data: client, error: clientError } = await supabase
        .from('clientes')
        .select('*')
        .eq('email', email)
        .single();

      if (clientError) throw clientError;

      const { data: clientSettings, error: settingsError } = await supabase
        .from('cliente_settings')
        .select('*')
        .eq('cliente_id', client.id)
        .single();

      setClientData(client);
      setEditableSettings({ inbox_ativo: true, ...(clientSettings || {}) });

      // Load payment days
      if (clientSettings?.data_vencimento) {
        const date = new Date(clientSettings.data_vencimento);
        setPaymentDay1(date.getDate().toString());
      }
      if (clientSettings?.data_vencimento_2) {
        const date = new Date(clientSettings.data_vencimento_2);
        setPaymentDay2(date.getDate().toString());
      }
    } catch (error) {
      console.error('Error loading client data:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar dados do cliente",
        variant: "destructive"
      });
    }
  };

  // Save client settings
  const handleSaveClientSettings = async () => {
    if (!selectedEmail || !clientData) return;

    setSaving(true);
    try {
      const updates: any = { ...editableSettings };
      updates.inbox_ativo = updates.inbox_ativo ?? true;

      if (paymentDay1) {
        const today = new Date();
        const paymentDate1 = new Date(today.getFullYear(), today.getMonth(), parseInt(paymentDay1));
        updates.data_vencimento = paymentDate1.toISOString().split('T')[0];
      }

      if (paymentDay2) {
        const today = new Date();
        const paymentDate2 = new Date(today.getFullYear(), today.getMonth(), parseInt(paymentDay2));
        updates.data_vencimento_2 = paymentDate2.toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('cliente_settings')
        .upsert({
          cliente_id: clientData.id,
          ...updates
        });

      if (error) throw error;

      // Update local states to reflect changes immediately
      setEditableSettings(updates);

      // Force re-render of payment information
      loadClientData(selectedEmail);

      toast({
        title: "Sucesso",
        description: "Configurações do cliente atualizadas em todas as seções"
      });
    } catch (error: any) {
      console.error('Error saving client settings:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Falha ao salvar configurações",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Load payment days from settings
  useEffect(() => {
    if (settings.data_vencimento) {
      const date = new Date(settings.data_vencimento);
      setPaymentDay1(date.getDate().toString());
    }
    if (settings.data_vencimento_2) {
      const date = new Date(settings.data_vencimento_2);
      setPaymentDay2(date.getDate().toString());
    }
  }, [settings]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-lg text-muted-foreground">Carregando informações...</div>
      </div>
    );
  }

  const handleSavePaymentDays = async () => {
    if (!paymentDay1 || parseInt(paymentDay1) < 1 || parseInt(paymentDay1) > 31) {
      toast({
        title: "Erro",
        description: "Digite um primeiro dia válido (1-31)",
        variant: "destructive"
      });
      return;
    }

    if (paymentDay2 && (parseInt(paymentDay2) < 1 || parseInt(paymentDay2) > 31)) {
      toast({
        title: "Erro",
        description: "Digite um segundo dia válido (1-31)",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      const today = new Date();
      const paymentDate1 = new Date(today.getFullYear(), today.getMonth(), parseInt(paymentDay1));

      const updates: any = {
        data_vencimento: paymentDate1.toISOString().split('T')[0]
      };

      if (paymentDay2) {
        const paymentDate2 = new Date(today.getFullYear(), today.getMonth(), parseInt(paymentDay2));
        updates.data_vencimento_2 = paymentDate2.toISOString().split('T')[0];
      }

      await updateSettings(updates);

      toast({
        title: "Sucesso",
        description: "Datas de pagamento atualizadas"
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao salvar datas de pagamento",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateQRCode = async () => {
    setGeneratingQR(true);
    setQrCodeImage(null);
    setIsConnected(false);

    try {
      // Debug: Log current settings
      console.log('Current settings:', settings);
      console.log('WhatsApp webhook from settings:', settings.whatsapp_webhook);

      // Use the saved WhatsApp webhook or fallback to default
      const webhookUrl = settings.whatsapp_webhook || 'https://automacao2.themidiamarketing.com.br/webhook/conectar-audrei';

      console.log('Using webhook URL:', webhookUrl);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          action: 'generate_qr_code',
          source: 'the_midia_marketing'
        }),
      });

      if (response.ok) {
        // Verificar se a resposta é JSON
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
          // Se for JSON, extrair os dados
          try {
            const responseText = await response.text();
            if (responseText.trim() === '') {
              // Resposta vazia, considerar como sucesso
              setIsConnected(true);
              toast({
                title: "WhatsApp Conectado",
                description: "Seu WhatsApp foi conectado com sucesso!",
              });
              return;
            }

            const data = JSON.parse(responseText);
            console.log('Resposta do webhook:', data);

            // Verificar se retornou sucesso (conectado)
            if (data.success === true) {
              setIsConnected(true);
              toast({
                title: "WhatsApp Conectado",
                description: "Seu WhatsApp foi conectado com sucesso!",
              });
              return;
            }

            // Procurar pela URL da imagem na resposta
            const imageUrl = data["Url Imagem"] || data.url_imagem || data.qr_url || data.image_url || data.url;

            if (imageUrl) {
              setQrCodeImage(imageUrl);
              toast({
                title: "QR Code Gerado",
                description: "Escaneie o QR Code com seu WhatsApp para conectar.",
              });
            } else {
              throw new Error('URL da imagem não encontrada na resposta');
            }
          } catch (jsonError) {
            console.error('Erro ao fazer parse do JSON:', jsonError);
            throw new Error('Resposta inválida do servidor');
          }
        } else {
          // Se for imagem binária (PNG), usar como blob
          const blob = await response.blob();
          const qrImageUrl = URL.createObjectURL(blob);

          setQrCodeImage(qrImageUrl);
          toast({
            title: "QR Code Gerado",
            description: "Escaneie o QR Code com seu WhatsApp para conectar.",
          });
        }
      } else {
        throw new Error('Erro na resposta do servidor');
      }
    } catch (error) {
      console.error('Erro ao gerar QR Code:', error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar o QR Code. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setGeneratingQR(false);
    }
  };

  const handleFacebookSync = async () => {
    // Determine the client ID to sync
    // If admin is managing someone, use selectedEmail->clientData.id
    // Otherwise use the current user's settings.cliente_id
    const targetClienteId = isAdmin ? clientData?.id : settings.cliente_id;

    if (!targetClienteId) {
      toast({
        title: "Erro",
        description: "Cliente não identificado para sincronização",
        variant: "destructive"
      });
      return;
    }

    setSyncing(true);
    toast({
      title: "Sincronização Iniciada",
      description: "Buscando dados no Facebook Ads...",
    });

    try {
      const { data, error } = await supabase.functions.invoke('facebook-sync', {
        body: { cliente_id: targetClienteId }
      });

      if (error) {
        let errorDetail = error.message;

        // Try to parse more detail if it's a 500 with a JSON body
        try {
          if (error.context) {
            const body = await error.context.json();
            if (body.error) errorDetail = body.error;
          }
        } catch (e) { }

        if (error.message?.includes('functions/v1/facebook-sync') || error.status === 404) {
          throw new Error('Função "facebook-sync" não encontrada. Verifique se ela foi implantada (deploy) no projeto Supabase.');
        }
        throw new Error(errorDetail || "Erro desconhecido na Edge Function");
      };

      toast({
        title: "Sincronização Concluída",
        description: `Sucesso! ${data.days_synced} dias sincronizados.`,
      });
    } catch (error: any) {
      console.error('Erro na sincronização Facebook:', error);

      const isDeployError = error.message?.includes('não encontrada') || error.message?.includes('NetworkError');

      toast({
        title: "Erro na Sincronização",
        description: error.message || "Ocorreu um erro ao buscar dados do Facebook.",
        variant: "destructive",
        action: isDeployError ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open('https://supabase.com/docs/guides/functions/deploy', '_blank')}
          >
            Ver doc de Deploy
          </Button>
        ) : undefined
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Award className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold text-foreground">Configurações</h1>
          <p className="text-muted-foreground">Configure suas datas de pagamento e outras preferências</p>
        </div>
      </div>

      {/* Admin Panel */}
      {isAdmin && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Painel de Administração
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email-select">Selecionar Cliente</Label>
                <Select value={selectedEmail} onValueChange={(value) => {
                  setSelectedEmail(value);
                  loadClientData(value);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um email" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableEmails.map((email) => (
                      <SelectItem key={email} value={email}>
                        {email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedEmail && clientData && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="company-name">Nome da Empresa</Label>
                    <Input
                      id="company-name"
                      value={clientData.nome_empresa || ''}
                      readOnly
                      className="bg-muted/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="payment-day-1">Primeiro Dia de Pagamento</Label>
                    <Input
                      id="payment-day-1"
                      type="number"
                      min="1"
                      max="31"
                      value={paymentDay1}
                      onChange={(e) => setPaymentDay1(e.target.value)}
                      placeholder="Dia do mês (1-31)"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="payment-day-2">Segundo Dia de Pagamento (Opcional)</Label>
                    <Input
                      id="payment-day-2"
                      type="number"
                      min="1"
                      max="31"
                      value={paymentDay2}
                      onChange={(e) => setPaymentDay2(e.target.value)}
                      placeholder="Dia do mês (1-31)"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="webhook-vendas">Webhook Lead Qualificado</Label>
                    <Input
                      id="webhook-vendas"
                      value={editableSettings.webhook_vendas || ''}
                      onChange={(e) => setEditableSettings({
                        ...editableSettings,
                        webhook_vendas: e.target.value
                      })}
                      placeholder="https://automacao2.themidiamarketing.com.br/webhook/"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="whatsapp-webhook">WhatsApp Webhook</Label>
                    <Input
                      id="whatsapp-webhook"
                      value={editableSettings.whatsapp_webhook || ''}
                      onChange={(e) => setEditableSettings({
                        ...editableSettings,
                        whatsapp_webhook: e.target.value
                      })}
                      placeholder="https://exemplo.com/webhook/qr"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="inbox-ativo">Inbox para o Cliente</Label>
                    <div className="flex items-center gap-3">
                      <Switch
                        id="inbox-ativo"
                        checked={editableSettings.inbox_ativo ?? true}
                        onCheckedChange={(checked) => setEditableSettings({
                          ...editableSettings,
                          inbox_ativo: checked
                        })}
                      />
                      <span className="text-sm text-muted-foreground">
                        {editableSettings.inbox_ativo ?? true ? "Visível" : "Oculto"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="valor-contrato">Valor Total do Cliente (R$)</Label>
                    <Input
                      id="valor-contrato"
                      type="number"
                      step="0.01"
                      value={editableSettings.valor_contrato || ''}
                      onChange={(e) => setEditableSettings({
                        ...editableSettings,
                        valor_contrato: parseFloat(e.target.value) || 0
                      })}
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-4 pt-4 border-t col-span-1 md:col-span-2">
                    <h4 className="font-semibold flex items-center gap-2">
                      <Facebook className="w-4 h-4 text-blue-600" />
                      Integração Facebook Ads
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fb-account-id">ID da Conta de Anúncios</Label>
                        <Input
                          id="fb-account-id"
                          value={editableSettings.fb_ad_account_id || ''}
                          onChange={(e) => setEditableSettings({
                            ...editableSettings,
                            fb_ad_account_id: e.target.value
                          })}
                          placeholder="act_123456789"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="fb-sync">Sincronização Automática</Label>
                        <div className="flex items-center gap-3 py-2">
                          <Switch
                            id="fb-sync"
                            checked={editableSettings.fb_sync_active ?? false}
                            onCheckedChange={(checked) => setEditableSettings({
                              ...editableSettings,
                              fb_sync_active: checked
                            })}
                          />
                          <span className="text-sm text-muted-foreground">
                            {editableSettings.fb_sync_active ? "Ativa" : "Inativa"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 col-span-1 md:col-span-2">
                        <Label htmlFor="fb-token">Access Token (Opcional se houver um Global)</Label>
                        <Input
                          id="fb-token"
                          type="password"
                          value={editableSettings.fb_access_token || ''}
                          onChange={(e) => setEditableSettings({
                            ...editableSettings,
                            fb_access_token: e.target.value
                          })}
                          placeholder="Deixe vazio para usar o Token Global"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {selectedEmail && clientData && (
              <div className="pt-4 border-t">
                <Button
                  onClick={handleSaveClientSettings}
                  disabled={saving}
                  className="w-full"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Salvando...' : 'Salvar Configurações'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Payment Information Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Informações de Pagamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="text-center py-4 space-y-4">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-primary">
                  R$ {editableSettings.valor_contrato ? editableSettings.valor_contrato.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : settings.valor_contrato ? settings.valor_contrato.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '500,00'}
                </h3>
                <p className="text-lg font-medium">
                  Pagamento todo dia {paymentDay1 || '18'}{paymentDay2 && ` e ${paymentDay2}`}
                </p>
              </div>

              <div className="bg-muted/30 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">PIX CNPJ:</p>
                <p className="text-lg font-mono font-bold">56.035.929/0001-00</p>
              </div>

            </div>
          </div>
        </CardContent>
      </Card>

      {/* Referral Program Card */}
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            Programa Indique e Ganhe
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <h4 className="font-medium">Como Funciona</h4>
                <p className="text-sm text-muted-foreground">
                  Indique novos clientes e ganhe recompensas exclusivas por cada indicação bem-sucedida.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <h4 className="font-medium">Benefícios</h4>
                <p className="text-sm text-muted-foreground">
                  Receba comissões, descontos e benefícios exclusivos para seus próximos serviços.
                </p>
              </div>
            </div>
          </div>

          <Button className="w-full" asChild>
            <a
              href="https://club.themidiamarketing.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2"
            >
              Conhecer Programa
              <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        </CardContent>
      </Card>

      {/* WhatsApp Connection Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Como Conectar o WhatsApp
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-muted-foreground">Siga os passos abaixo para conectar seu WhatsApp:</p>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Abra o WhatsApp no celular.</li>
              <li>No Android, toque nos três pontinhos no canto superior direito.</li>
              <li>No iPhone, toque em Ajustes.</li>
              <li>Selecione Aparelhos Conectados.</li>
              <li>Toque em Conectar um Aparelho.</li>
              <li>Aponte a câmera para o QR‑Code.</li>
              <li>Aguarde a conexão.</li>
            </ol>

            <div className="pt-4 border-t">
              <Button
                onClick={handleGenerateQRCode}
                disabled={generatingQR}
                className="w-full"
              >
                <Smartphone className="w-4 h-4 mr-2" />
                {generatingQR ? 'Gerando QR Code...' : 'Gerar QR Code'}
              </Button>

              {isConnected && (
                <div className="mt-6 text-center">
                  <div className="p-6 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-green-600 text-6xl mb-4">✓</div>
                    <h4 className="font-medium text-lg text-green-800 mb-2">WhatsApp Conectado</h4>
                    <p className="text-sm text-green-600">
                      Seu WhatsApp foi conectado com sucesso!
                    </p>
                  </div>
                </div>
              )}

              {qrCodeImage && !isConnected && (
                <div className="mt-6 text-center">
                  <h4 className="font-medium mb-4 text-lg">Escaneie o QR Code</h4>
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-white rounded-lg shadow-lg">
                      <img
                        src={qrCodeImage}
                        alt="QR Code do WhatsApp"
                        className="w-full h-auto"
                        style={{
                          width: '280px',
                          height: '280px',
                          objectFit: 'contain'
                        }}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Aponte a câmera do WhatsApp para o código acima
                  </p>
                  <details className="mt-3">
                    <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                      Ver URL da imagem
                    </summary>
                    <p className="text-xs text-muted-foreground mt-2 break-all">
                      {qrCodeImage}
                    </p>
                  </details>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Facebook Ads Connection Card */}
      <Card className="border-blue-100 bg-blue-50/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <Facebook className="w-5 h-5 fill-blue-600 text-blue-600" />
            Integração Facebook Ads
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Conecte sua conta de anúncios para importar dados de investimento e mensagens automaticamente.
            </p>
            {settings.fb_sync_active ? (
              <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">
                <Check className="w-3 h-3 mr-1" /> Sincronização Ativa
              </Badge>
            ) : (
              <Badge variant="secondary">Sincronização Inativa</Badge>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase">ID da Conta</span>
              <p className="font-mono text-sm">{settings.fb_ad_account_id || "Não configurado"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase">Status do Token</span>
              <p className="text-sm">
                {settings.fb_access_token ? "● Personalizado" : "○ Global (Mestre)"}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleFacebookSync}
              disabled={syncing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando...' : 'Sincronizar Agora'}
            </Button>
            <Button variant="secondary" className="flex-1" asChild>
              <a href="https://developers.facebook.com/apps/" target="_blank" rel="noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Meta Developers
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* User Management Card - Only for Admin */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Gerenciar Usuários
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>Total: {clientStats.total}</span>
                <span className="text-primary">Aprovados: {clientStats.approved}</span>
                {clientStats.pending > 0 && (
                  <span className="text-orange-600">Pendentes: {clientStats.pending}</span>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Switch
                id="show-all-clients"
                checked={showAllClients}
                onCheckedChange={setShowAllClients}
              />
              <Label htmlFor="show-all-clients" className="flex items-center gap-2 text-sm">
                {showAllClients ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                Mostrar clientes não aprovados
              </Label>
            </div>

            {usersLoading ? (
              <div className="text-center py-4">
                <div className="text-muted-foreground">Carregando usuários...</div>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-4">
                <div className="text-muted-foreground">Nenhum usuário encontrado</div>
              </div>
            ) : (
              <div className="space-y-3">
                {users.filter(u => u.email !== 'themidiamkt@gmail.com').map((cliente) => (
                  <div key={cliente.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg bg-card gap-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{cliente.email}</div>
                        <div className="text-sm text-muted-foreground">
                          {cliente.nome_empresa} - {cliente.responsavel}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
                      <div className="flex flex-col gap-1 w-full sm:w-48">
                        <Label className="text-[10px] uppercase text-muted-foreground">ID da Conta Facebook</Label>
                        <div className="flex gap-2">
                          <Input
                            size={1}
                            className="h-8 text-xs"
                            defaultValue={cliente.cliente_settings?.[0]?.fb_ad_account_id || ''}
                            placeholder="act_..."
                            onBlur={async (e) => {
                              const newId = e.target.value;
                              if (newId !== (cliente.cliente_settings?.[0]?.fb_ad_account_id || '')) {
                                try {
                                  await supabase
                                    .from('cliente_settings')
                                    .upsert({
                                      cliente_id: cliente.id,
                                      fb_ad_account_id: newId
                                    });
                                  toast({
                                    title: "ID Atualizado",
                                    description: `ID da conta para ${cliente.nome_empresa} salvo com sucesso.`
                                  });
                                } catch (error) {
                                  toast({
                                    title: "Erro",
                                    description: "Falha ao salvar ID da conta",
                                    variant: "destructive"
                                  });
                                }
                              }
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant={cliente.aprovado ? "default" : "secondary"}>
                          {cliente.aprovado ? "Aprovado" : "Pendente"}
                        </Badge>

                        <div className="flex gap-1">
                          {!cliente.aprovado ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => handleApproveClient(cliente.id)}
                              disabled={managementLoading}
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                              onClick={() => handleRejectClient(cliente.id)}
                              disabled={managementLoading}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
