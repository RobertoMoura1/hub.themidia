import { useState, useEffect } from "react";

export interface Conversation {
  id: string;
  contact_name: string;
  contact_phone: string;
  contact_email?: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
  status: 'aberta' | 'respondida' | 'fechada';
  platform: 'whatsapp' | 'instagram' | 'facebook' | 'email';
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  content: string;
  type: 'text' | 'image' | 'audio' | 'document';
  sender: 'client' | 'contact';
  timestamp: string;
}

export interface InboxData {
  conversations: Conversation[];
  messages: Message[];
  loading: boolean;
  totalConversations: number;
  yesterdayConversations: number;
  avgResponseTime: number; // in minutes
  resolutionRate: number; // percentage
}

export function useInboxData(clienteId?: string): InboxData {
  const [data, setData] = useState<InboxData>({
    conversations: [],
    messages: [],
    loading: true,
    totalConversations: 0,
    yesterdayConversations: 0,
    avgResponseTime: 0,
    resolutionRate: 0,
  });

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      // Mock data for demonstration
      const mockConversations: Conversation[] = [
        {
          id: '1',
          contact_name: 'Maria Silva',
          contact_phone: '+5511999999999',
          contact_email: 'maria@email.com',
          last_message: 'Olá, gostaria de saber mais sobre os produtos',
          last_message_time: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 min ago
          unread_count: 2,
          status: 'aberta',
          platform: 'whatsapp',
          created_at: new Date().toISOString(),
        },
        {
          id: '2',
          contact_name: 'João Santos',
          contact_phone: '+5511888888888',
          last_message: 'Obrigado pelo atendimento!',
          last_message_time: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
          unread_count: 0,
          status: 'fechada',
          platform: 'instagram',
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // yesterday
        },
        {
          id: '3',
          contact_name: 'Ana Costa',
          contact_phone: '+5511777777777',
          contact_email: 'ana@empresa.com',
          last_message: 'Quando posso receber uma proposta?',
          last_message_time: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 hour ago
          unread_count: 1,
          status: 'aberta',
          platform: 'email',
          created_at: new Date().toISOString(),
        }
      ];

      const ontem = new Date();
      ontem.setDate(ontem.getDate() - 1);
      ontem.setHours(0, 0, 0, 0);

      const yesterdayConversations = mockConversations.filter(conv => {
        const convDate = new Date(conv.created_at);
        convDate.setHours(0, 0, 0, 0);
        return convDate.getTime() === ontem.getTime();
      }).length;

      setData({
        conversations: clienteId ? mockConversations : [],
        messages: [],
        loading: false,
        totalConversations: clienteId ? mockConversations.length : 0,
        yesterdayConversations: clienteId ? yesterdayConversations : 0,
        avgResponseTime: 15, // 15 minutes average
        resolutionRate: 85, // 85% resolution rate
      });
    }, 1200);

    return () => clearTimeout(timer);
  }, [clienteId]);

  return data;
}