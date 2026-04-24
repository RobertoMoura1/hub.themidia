-- Remover trigger existente e recriar
DROP TRIGGER IF EXISTS tr_sync_inbox_to_crm_by_lead_number ON inbox_messages;

-- Criar trigger para executar a função
CREATE TRIGGER tr_sync_inbox_to_crm_by_lead_number
  AFTER INSERT OR UPDATE ON public.inbox_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_inbox_to_crm_by_lead_number();