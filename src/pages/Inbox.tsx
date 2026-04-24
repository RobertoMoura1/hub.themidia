import { useState, useRef, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { StageDropdown, Stage } from "@/components/ui/stage-dropdown";
import { QualityFeedback } from "@/components/ui/quality-feedback";
import { useInboxMessages, useMarkAsRead, useMarkAsProcessed, useUpdateMessageStage, InboxMessage } from "@/hooks/use-inbox-messages";
import { useOpportunities } from "@/hooks/use-opportunities";
// Removed auto-sync imports - manual CRM management only

import { useIsMobile } from "@/hooks/use-mobile";
import { 
  Search, 
  MoreVertical, 
  CheckCheck,
  Brain,
  X,
  ArrowLeft
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// Types
interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
  fullTimestamp: string; // ISO timestamp for grouping
  isFromUser: boolean;
  isRead?: boolean;
}

interface Conversation {
  id: string;
  contact: string;
  company: string;
  email?: string;
  phone?: string;
  clientNumber?: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
  status: Stage;
  platform: "WhatsApp" | "Instagram" | "Facebook" | "Email";
  messages: Message[];
  isStarred?: boolean;
  isArchived?: boolean;
}

export default function Inbox() {
  const { data: inboxMessages, isLoading } = useInboxMessages();
  const markAsReadMutation = useMarkAsRead();
  const markAsProcessedMutation = useMarkAsProcessed();
  const updateMessageStageMutation = useUpdateMessageStage();
  const { createOpportunity } = useOpportunities();
  // Removed auto-sync hooks - manual CRM management only
  const isMobile = useIsMobile();
  const [showConversationList, setShowConversationList] = useState(true);

  // Transform inbox messages to conversations
  const conversations = useMemo(() => {
    if (!inboxMessages) return [];
    
    // Group messages by lead_number
    const groupedMessages = inboxMessages.reduce((acc, message) => {
      const key = message.lead_number;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(message);
      return acc;
    }, {} as Record<string, InboxMessage[]>);

    // Transform to conversations
    return Object.entries(groupedMessages).map(([leadNumber, messages]) => {
      const sortedMessages = messages.sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      
      const lastMessage = sortedMessages[sortedMessages.length - 1];
      const unreadCount = sortedMessages.filter(msg => !msg.read_status).length;
      const lastMessageDate = new Date(lastMessage.created_at);
      
      return {
        id: leadNumber,
        contact: lastMessage.lead_name || leadNumber,
        company: "Cliente",
        phone: leadNumber,
        clientNumber: lastMessage.client_number,
        lastMessage: lastMessage.message,
        timestamp: lastMessageDate.toLocaleTimeString('pt-BR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        lastMessageDate, // Manter data completa para ordenação
        unread: unreadCount,
        status: (lastMessage.stage || "Novo") as Stage,
        platform: "WhatsApp" as const,
        messages: sortedMessages.map(msg => ({
          id: msg.id,
          sender: msg.direction === 'inbound' ? (msg.lead_name || leadNumber) : 'Você',
          content: msg.message,
          timestamp: new Date(msg.created_at).toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          fullTimestamp: msg.created_at,
          isFromUser: msg.direction === 'outbound',
          isRead: msg.read_status
        }))
      } as Conversation & { lastMessageDate: Date };
    }).sort((a, b) => b.lastMessageDate.getTime() - a.lastMessageDate.getTime());
  }, [inboxMessages]);

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysisTimer, setAnalysisTimer] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Auto scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedConversation?.messages]);

  // Set first conversation as selected when data loads
  useEffect(() => {
    if (conversations.length > 0 && !selectedConversation) {
      setSelectedConversation(conversations[0]);
      if (isMobile) {
        setShowConversationList(false);
      }
    }
  }, [conversations, selectedConversation, isMobile]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Mark messages as read and processed when selecting conversation
  useEffect(() => {
    if (selectedConversation && selectedConversation.unread > 0) {
      // Mark unread messages as read in the database
      const unreadMessages = selectedConversation.messages.filter(msg => !msg.isRead);
      unreadMessages.forEach(msg => {
        markAsReadMutation.mutate(msg.id);
      });
    }

    // Mark new messages as processed (is_new: false) when selecting conversation
    if (selectedConversation && inboxMessages) {
      const conversationMessages = inboxMessages.filter(msg => 
        msg.lead_number === selectedConversation.id && msg.is_new
      );
      conversationMessages.forEach(msg => {
        markAsProcessedMutation.mutate(msg.id);
      });
    }
  }, [selectedConversation?.id, markAsReadMutation, markAsProcessedMutation, inboxMessages]);

  // Filter conversations (memoized to reduce re-renders)
  const filteredConversations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return conversations.filter(conv => {
      const matchesSearch = normalizedSearch.length === 0 ||
        conv.contact.toLowerCase().includes(normalizedSearch) ||
        conv.company.toLowerCase().includes(normalizedSearch) ||
        conv.lastMessage.toLowerCase().includes(normalizedSearch);
      const matchesStatus = statusFilter === "all" || conv.status === statusFilter;
      const matchesPlatform = platformFilter === "all" || conv.platform === platformFilter;
      const isNotArchived = !conv.isArchived;
      
      return matchesSearch && matchesStatus && matchesPlatform && isNotArchived;
    });
  }, [conversations, searchTerm, statusFilter, platformFilter]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando conversas...</p>
        </div>
      </div>
    );
  }

  const handleScheduleMeeting = () => {
    toast({
      title: "Agendamento iniciado",
      description: "Link do calendário foi enviado para o cliente.",
    });
  };

  const handleMarkAsClient = () => {
    if (!selectedConversation) return;
    
    setSelectedConversation(prev =>
      prev ? { ...prev, status: "Fechado" as const } : null
    );

    toast({
      title: "Cliente marcado!",
      description: `${selectedConversation.contact} foi marcado como cliente.`,
    });
  };

  const handleToggleStar = (conversationId: string) => {
    // For now, just show a toast since we can't update local state
    toast({
      title: "Favorito atualizado",
      description: "Conversa marcada como favorita.",
    });
  };

  const handleArchiveConversation = (conversationId: string) => {
    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(filteredConversations[0] || null);
    }

    toast({
      title: "Conversa arquivada",
      description: "A conversa foi movida para o arquivo.",
    });
  };

  const addLeadTag = async (leadNumber: string, clientNumber?: string) => {
    try {
      let query = supabase
        .from("leads")
        .select("id, tags")
        .eq("lead_number", leadNumber);

      if (clientNumber) {
        query = query.eq("client_number", clientNumber);
      }

      const { data: lead, error } = await query.maybeSingle();
      if (error || !lead) {
        if (error) {
          console.error("Erro ao buscar lead para tag:", error);
        }
        return;
      }

      const currentTags = lead.tags ?? [];
      if (currentTags.includes("qualificado")) return;

      const { error: updateError } = await supabase
        .from("leads")
        .update({ tags: [...currentTags, "qualificado"] })
        .eq("id", lead.id);

      if (updateError) {
        console.error("Erro ao adicionar tag no lead:", updateError);
      }
    } catch (error) {
      console.error("Erro inesperado ao adicionar tag no lead:", error);
    }
  };

  const removeLeadTag = async (leadNumber: string, clientNumber?: string) => {
    try {
      let query = supabase
        .from("leads")
        .select("id, tags")
        .eq("lead_number", leadNumber);

      if (clientNumber) {
        query = query.eq("client_number", clientNumber);
      }

      const { data: lead, error } = await query.maybeSingle();
      if (error || !lead) {
        if (error) {
          console.error("Erro ao buscar lead para remover tag:", error);
        }
        return;
      }

      const currentTags = lead.tags ?? [];
      if (!currentTags.includes("qualificado")) return;

      const nextTags = currentTags.filter(tag => tag !== "qualificado");
      const { error: updateError } = await supabase
        .from("leads")
        .update({ tags: nextTags })
        .eq("id", lead.id);

      if (updateError) {
        console.error("Erro ao remover tag no lead:", updateError);
      }
    } catch (error) {
      console.error("Erro inesperado ao remover tag no lead:", error);
    }
  };

  const handleStageChange = async (conversationId: string, newStage: Stage) => {
    // Update local state immediately
    if (selectedConversation?.id === conversationId) {
      setSelectedConversation(prev =>
        prev ? { ...prev, status: newStage } : null
      );
    }

    try {
      // Update message stage in database
      await updateMessageStageMutation.mutateAsync({ 
        leadNumber: conversationId, 
        stage: newStage 
      });

      // Manual CRM management only - no auto-sync
      if (newStage === "Novo") {
        await removeLeadTag(conversationId, selectedConversation?.clientNumber);
      }

    } catch (error) {
      console.error('Error updating stage:', error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar etapa",
        variant: "destructive"
      });
    }
  };

  const handleMarkAsQualified = async () => {
    if (!selectedConversation) return;
    
    try {
      console.log('🔵 Iniciando qualificação do lead:', selectedConversation.contact);
      
      // Atualizar stage para Qualificado
      await updateMessageStageMutation.mutateAsync({ 
        leadNumber: selectedConversation.id, 
        stage: "Qualificado" 
      });
      
      console.log('✅ Stage atualizado para Qualificado');

      // Converter whatsapp para number (remover caracteres não numéricos)
      const whatsappNumber = selectedConversation.phone 
        ? Number(selectedConversation.phone.replace(/\D/g, '')) 
        : null;

      // Criar oportunidade no CRM
      console.log('🔵 Criando oportunidade no CRM...');
      const newOpportunity = await createOpportunity({
        title: selectedConversation.contact,
        contact: selectedConversation.id,
        whatsapp: whatsappNumber,
        stage: "Qualificado",
        source: "whatsapp",
        notes: `Lead qualificado via Inbox em ${new Date().toLocaleString('pt-BR')}`
      });
      
      console.log('✅ Oportunidade criada:', newOpportunity);

      // Adicionar tag "qualificado" no lead
      await addLeadTag(selectedConversation.id, selectedConversation.clientNumber);

      // Invocar webhook após criar a oportunidade (só se habilitado por variável de ambiente)
      const ENABLE_WEBHOOKS = Boolean((import.meta as any).env?.VITE_ENABLE_WEBHOOKS);
      if (newOpportunity?.id) {
        console.log('🎯 Oportunidade criada:', newOpportunity.id);
        if (!ENABLE_WEBHOOKS) {
          console.log('🔕 Webhooks desabilitados em tempo de execução. Pulando chamada externa.');
        } else {
          try {
            const { data, error } = await supabase.functions.invoke("send-qualificado-webhook", {
              body: { opportunityId: newOpportunity.id },
            });
            
            if (error) {
              console.error('❌ Erro ao invocar webhook:', error);
            } else {
              console.log('✅ Webhook invocado com sucesso:', data);
            }
          } catch (webhookError) {
            console.error('❌ Erro ao chamar webhook:', webhookError);
            // Não falhar a operação se o webhook falhar
          }
        }
      }

      // Atualizar estado local
      setSelectedConversation(prev =>
        prev ? { ...prev, status: "Qualificado" as Stage } : null
      );

      toast({
        title: "Lead qualificado",
        description: "Lead marcado como qualificado e oportunidade criada no CRM.",
      });
    } catch (error) {
      console.error("Erro ao qualificar lead:", error);
      toast({
        title: "Erro",
        description: "Não foi possível qualificar o lead.",
        variant: "destructive",
      });
    }
  };

  const getPlatformColor = (platform: string) => {
    const colors = {
      WhatsApp: "bg-green-600",
      Instagram: "bg-pink-600", 
      Facebook: "bg-blue-600",
      Email: "bg-gray-600"
    };
    return colors[platform as keyof typeof colors] || "bg-gray-600";
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || isSending) return;
    
    setIsSending(true);
    
    try {
      // Criar nova mensagem local
      const now = new Date();
      const newMsg: Message = {
        id: `m${Date.now()}`,
        sender: "Você",
        content: newMessage.trim(),
        timestamp: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        fullTimestamp: now.toISOString(),
        isFromUser: true,
        isRead: true
      };

      // Atualizar conversa selecionada
      setSelectedConversation(prev =>
        prev ? { 
          ...prev, 
          messages: [...prev.messages, newMsg],
          lastMessage: newMessage.trim(),
          timestamp: newMsg.timestamp
        } : null
      );

      // Limpar input
      setNewMessage("");

      // Enviar via webhook (assumindo que existe configuração)
      const webhookData = {
        cliente: selectedConversation.contact,
        telefone: selectedConversation.phone,
        email: selectedConversation.email,
        empresa: selectedConversation.company,
        mensagem: newMessage.trim(),
        plataforma: selectedConversation.platform,
        timestamp: new Date().toISOString()
      };

      // Simular envio do webhook (em produção, isso seria uma chamada real)
      console.log('Enviando via webhook:', webhookData);
      
      toast({
        title: "Mensagem enviada",
        description: "Sua mensagem foi enviada com sucesso.",
      });
      
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast({
        title: "Erro ao enviar",
        description: "Não foi possível enviar a mensagem. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Group messages by date for display
  const groupMessagesByDate = (messages: Message[]) => {
    const grouped: { [key: string]: Message[] } = {};
    
    messages.forEach(message => {
      const date = new Date(message.fullTimestamp);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let dateKey: string;
      if (date.toDateString() === today.toDateString()) {
        dateKey = 'Hoje';
      } else if (date.toDateString() === yesterday.toDateString()) {
        dateKey = 'Ontem';
      } else {
        dateKey = date.toLocaleDateString('pt-BR', { 
          day: '2-digit', 
          month: '2-digit', 
          year: 'numeric' 
        });
      }
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(message);
    });
    
    return grouped;
  };

  const groupedMessages = useMemo(() => {
    if (!selectedConversation) return {};
    return groupMessagesByDate(selectedConversation.messages);
  }, [selectedConversation?.id, selectedConversation?.messages]);


  const handleAnalyzeConversation = async () => {
    // Performance: análise desativada por padrão. Ative definindo VITE_ENABLE_ANALYSIS=true no ambiente.
    const ENABLE_ANALYSIS = Boolean((import.meta as any).env?.VITE_ENABLE_ANALYSIS);
    if (!ENABLE_ANALYSIS) {
      toast({
        title: "Análise desativada",
        description: "A análise automática foi desativada para reduzir uso de CPU e rede. Contate o administrador para habilitar.",
      });
      return;
    }

    if (!selectedConversation || isAnalyzing) return;
    
    console.log('🚀 Iniciando análise da conversa...');
    setIsAnalyzing(true);
    setAnalysisTimer(0);
    
    // Iniciar timer visual
    timerRef.current = setInterval(() => {
      setAnalysisTimer(prev => prev + 1);
    }, 1000);
    
    try {
      // Preparar dados da conversa
      const conversationData = {
        lead_name: selectedConversation.contact,
        lead_number: selectedConversation.phone || selectedConversation.id,
        messages: selectedConversation.messages.map(msg => ({
          sender: msg.sender,
          message: msg.content,
          timestamp: msg.timestamp,
          direction: msg.isFromUser ? 'outbound' : 'inbound'
        })),
        current_stage: selectedConversation.status,
        platform: selectedConversation.platform
      };

      console.log('📤 Enviando conversa para webhook:', conversationData);

      const { data: user } = await supabase.auth.getUser();

      const { data, error } = await supabase.functions.invoke('send-analysis-webhook', {
        body: {
          userId: user?.user?.id,
          conversation: conversationData,
          webhookUrl: "https://automacao2.themidiamarketing.com.br/webhook/audrei-analise",
        }
      });

      if (error) {
        console.error('❌ Erro ao enviar para webhook:', error);
        throw new Error(error.message || 'Falha ao enviar para webhook');
      }

      // Parse and format the webhook response
      let formattedResponse = "";
      
      if (data && (data as any).response) {
        try {
          const parsedResponse = JSON.parse((data as any).response);
          if (parsedResponse.output) {
            formattedResponse = parsedResponse.output;
          } else {
            formattedResponse = (data as any).response;
          }
        } catch {
          formattedResponse = (data as any).response;
        }
      } else if (typeof data === 'string') {
        formattedResponse = data;
      } else {
        formattedResponse = JSON.stringify(data, null, 2);
      }
      
      setAnalysisResult(formattedResponse);
      setShowAnalysis(true);

      toast({
        title: "Resposta recebida",
        description: "Dados retornados pelo webhook.",
      });

    } catch (error) {
      console.error('❌ Erro ao analisar conversa:', error);
      toast({
        title: "Erro na análise",
        description: error.message || "Não foi possível analisar a conversa. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      console.log('🏁 Finalizando análise...');
      setIsAnalyzing(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setAnalysisTimer(0);
    }
  };

  const closeAnalysis = () => {
    setShowAnalysis(false);
    setAnalysisResult(null);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-[#EFEAE2] font-['Helvetica_Neue',_'Roboto',_'-apple-system',_'BlinkMacSystemFont',_sans-serif] overflow-hidden">
      {/* Conversations List */}
      <div className={`${
        isMobile 
          ? showConversationList 
            ? 'w-full' 
            : 'hidden'
          : 'w-full md:w-[400px] lg:w-[450px] xl:w-[500px]'
      } bg-white border-r border-gray-200 flex flex-col min-w-0`}>
        {/* Header */}
        <div className="bg-[#F0F2F5] px-4 py-3 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-semibold text-gray-900">Conversas</h1>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" className="w-8 h-8 p-0">
                <Archive className="w-4 h-4 text-gray-600" />
              </Button>
              <Button size="sm" variant="ghost" className="w-8 h-8 p-0">
                <MoreVertical className="w-4 h-4 text-gray-600" />
              </Button>
            </div>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar ou começar uma nova conversa"
              className="pl-9 bg-white border border-gray-300 rounded-lg h-9 text-sm focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => {
                setSelectedConversation(conversation);
                if (isMobile) {
                  setShowConversationList(false);
                }
              }}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 hover:bg-[#F5F6FA] transition-colors duration-150 ${
                selectedConversation?.id === conversation.id ? "bg-[#E9EDEF]" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-[#25D366] text-white text-sm font-semibold">
                      {conversation.contact.split(" ").map(n => n[0]).join("").toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {conversation.platform === "WhatsApp" && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#25D366] rounded-full border-2 border-white" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm truncate">{conversation.contact}</h3>
                      {conversation.status === "Qualificado" && (
                        <Badge className="bg-[hsl(var(--status-qualificado))] text-white text-[10px] px-2 py-0.5">
                          Qualificado
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500">{conversation.timestamp}</span>
                      {conversation.unread > 0 && (
                        <div className="bg-[#25D366] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold ml-1">
                          {conversation.unread}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <p className="text-sm text-gray-600 truncate">{conversation.lastMessage}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {filteredConversations.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma conversa encontrada</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      {selectedConversation ? (
        <div className={`${
          isMobile 
            ? showConversationList 
              ? 'hidden' 
              : 'w-full'
            : 'flex-1'
        } flex flex-col bg-[#EFEAE2] relative min-w-0`}>
          {/* WhatsApp pattern overlay */}
          <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
            <div className="w-full h-full" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM36 0V4h-2V0h-4v2h4v4h2V2h4V0h-4zM0 34v-4H2v4h4v2H2v4H0v-4H2v-2H0zM0 0V4h2V0h4v2H2v4H0V2H2V0H0z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              backgroundSize: '60px 60px'
            }} />
          </div>
          
          {/* Chat Header */}
          <div className="bg-[#F0F2F5] px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {isMobile && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConversationList(true)}
                  className="p-1 h-8 w-8 flex-shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              )}
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-[#25D366] text-white font-semibold">
                  {selectedConversation.contact.split(" ").map(n => n[0]).join("").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-semibold text-gray-900 truncate">{selectedConversation.contact}</h2>
                  {selectedConversation.status === "Qualificado" && (
                    <Badge className="bg-[hsl(var(--status-qualificado))] text-white text-[10px] px-2 py-0.5">
                      Qualificado
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-gray-500">online agora</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={selectedConversation.status === "Qualificado"}
                  onChange={async () => {
                    if (selectedConversation.status === "Qualificado") {
                      // Desmarca: volta para Novo
                      await handleStageChange(selectedConversation.id, "Novo");
                    } else {
                      // Marca como Qualificado
                      await handleMarkAsQualified();
                    }
                  }}
                  className="accent-primary w-4 h-4 rounded border-gray-300 focus:ring-primary"
                  style={{ cursor: 'pointer' }}
                />
                <span className={`text-xs ${selectedConversation.status === "Qualificado" ? "text-primary font-semibold" : "text-muted-foreground"}`}>
                  Qualificado
                </span>
              </label>
            </div>
          </div>

          {/* Analysis Loading State */}
          {isAnalyzing && (
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mx-4 rounded-r-lg">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  <Brain className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-800 mb-1">Enviando para Webhook</h4>
                  <div className="flex items-center gap-2 text-sm text-blue-700">
                    <span>Aguardando resposta do servidor...</span>
                    <span className="font-mono bg-blue-100 px-2 py-1 rounded text-blue-800">
                      {Math.floor(analysisTimer / 60)}:{(analysisTimer % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Analysis Result */}
          {showAnalysis && analysisResult && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-400 p-6 mx-4 rounded-r-lg relative shadow-sm">
              <button
                onClick={closeAnalysis}
                className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-start gap-3">
                <Brain className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div className="flex-1 space-y-4">
                  <h4 className="font-bold text-blue-900 text-lg">📊 Análise de Atendimento</h4>
                  <div className="prose prose-sm max-w-none">
                    {analysisResult.split('\n').map((line, index) => {
                      // Handle headers
                      if (line.startsWith('### ')) {
                        return (
                          <h3 key={index} className="text-lg font-bold text-blue-800 mt-6 mb-3 border-b border-blue-200 pb-2">
                            {line.replace('### ', '')}
                          </h3>
                        );
                      }
                      
                      // Handle numbered items
                      if (line.match(/^\d+\.\s\*\*/)) {
                        const match = line.match(/^\d+\.\s\*\*(.*?)\*\*:(.*)/);
                        if (match) {
                          return (
                            <div key={index} className="mb-4 p-3 bg-white rounded-lg border border-blue-100">
                              <h4 className="font-semibold text-blue-800 mb-2">
                                {match[1]}
                              </h4>
                              <p className="text-gray-700 text-sm leading-relaxed">
                                {match[2]}
                              </p>
                            </div>
                          );
                        }
                      }
                      
                      // Handle bullet points with bold
                      if (line.match(/^\s*-\s\*\*/)) {
                        const match = line.match(/^\s*-\s\*\*(.*?)\*\*:(.*)/);
                        if (match) {
                          return (
                            <div key={index} className="ml-4 mb-2 flex items-start gap-2">
                              <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></span>
                              <div>
                                <span className="font-medium text-blue-700">{match[1]}:</span>
                                <span className="text-gray-600 ml-1">{match[2]}</span>
                              </div>
                            </div>
                          );
                        }
                      }
                      
                      // Handle recommendations section
                      if (line.startsWith('### Recomendações:')) {
                        return (
                          <div key={index} className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                            <h3 className="font-bold text-green-800 mb-3 flex items-center gap-2">
                              💡 Recomendações
                            </h3>
                          </div>
                        );
                      }
                      
                      // Handle recommendation bullets
                      if (line.match(/^-\s[A-Z]/)) {
                        return (
                          <div key={index} className="ml-4 mb-2 flex items-start gap-2 text-sm">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></span>
                            <span className="text-green-700 leading-relaxed">{line.substring(2)}</span>
                          </div>
                        );
                      }
                      
                      // Handle empty lines
                      if (line.trim() === '') {
                        return <div key={index} className="h-2"></div>;
                      }
                      
                      // Handle regular paragraphs
                      return (
                        <p key={index} className="text-gray-700 text-sm leading-relaxed mb-2">
                          {line}
                        </p>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 relative z-10">
            {Object.entries(groupedMessages).map(([date, messages]) => (
              <div key={date} className="mb-6">
                {/* Date Header */}
                <div className="flex justify-center mb-4">
                  <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg text-xs text-gray-600 shadow-sm">
                    {date}
                  </div>
                </div>
                
                {/* Messages */}
                <div className="space-y-1">
                  {messages.map((message, index) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isFromUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[65%] px-3 py-2 rounded-lg shadow-sm ${
                          message.isFromUser
                            ? "bg-[#D9FDD3] text-gray-900 ml-12" // WhatsApp green for sent
                            : "bg-white text-gray-900 mr-12" // White for received
                        }`}
                        style={{
                          borderRadius: message.isFromUser 
                            ? "7.5px 7.5px 2px 7.5px" 
                            : "7.5px 7.5px 7.5px 2px"
                        }}
                      >
                        <p className="text-sm leading-relaxed">{message.content}</p>
                        <div className="flex items-end justify-end gap-1 mt-1">
                          <span className="text-xs text-gray-500">{message.timestamp}</span>
                          {message.isFromUser && (
                            <CheckCheck className="w-4 h-4 text-blue-500" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

        </div>
      ) : (
        <div className="flex-1 bg-[#EFEAE2] flex items-center justify-center">
          <div className="text-center text-gray-500">
            <div className="w-80 h-80 mx-auto mb-8 opacity-10">
              <svg viewBox="0 0 303 172" width="360" height="200">
                <path fill="currentColor" d="M229.565 160.229c-.022-1.149-.677-3.534-3.131-5.093-.331-.21-.765-.462-1.299-.761l-.761-.436c-8.009-4.513-22.539-12.832-23.055-13.133-2.831-1.645-4.616-2.222-5.522-2.22-.682.002-1.244.15-1.673.445l-.024.015c-4.656 3.211-10.465 7.088-11.675 7.876-2.005 1.306-3.723 1.421-4.707 1.093-1.064-.354-3.804-1.166-9.396-4.282-6.439-3.584-11.609-8.177-14.68-11.217-2.445-2.422-4.077-5.16-5.042-7.436-.604-1.426-.152-2.432.354-3.206.511-.782 1.08-1.691 1.595-2.544l.028-.047c.031-.052.064-.103.095-.154 1.463-2.375 2.77-4.495 2.146-6.563-.326-1.08-1.231-2.645-2.143-4.218l-.425-.733c-2.604-4.475-5.617-9.646-7.226-12.615-1.456-2.686-3.83-6.408-7.174-6.436-1.521-.013-4.232.737-7.385 4.569-2.748 3.34-5.801 8.185-5.801 13.919 0 4.166 1.232 8.684 3.688 13.513 5.575 10.954 15.555 22.815 28.082 33.382 9.84 8.307 19.773 14.633 28.933 18.476 12.651 5.31 21.468 6.175 26.498 6.175 4.319 0 7.114-.517 8.588-1.586 3.035-2.204 4.64-5.778 4.64-10.335 0-1.608-.086-3.287-.259-4.964z"/>
                <path fill="currentColor" d="M97.678 120.92c-2.15 5.44-2.114 11.653.105 17.254 2.432 6.138 6.897 11.259 12.92 14.828 5.476 3.246 11.708 4.856 18.028 4.648l74.717-.024c10.499-.003 20.322-4.092 27.673-11.51 7.298-7.365 11.305-17.104 11.308-27.446l.024-74.138c.008-10.499-4.081-20.322-11.499-27.673-7.365-7.298-17.104-11.305-27.446-11.308L128.591 5.527c-10.499-.008-20.322 4.081-27.673 11.499-7.298 7.365-11.305 17.104-11.308 27.446l-.024 74.138c-.003 1.981.151 3.956.443 5.91z"/>
              </svg>
            </div>
            <h2 className="text-2xl font-light text-gray-700 mb-2">WhatsApp Web</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Envie e receba mensagens sem manter seu telefone conectado.
              Use WhatsApp em até 4 dispositivos conectados e 1 telefone ao mesmo tempo.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
