-- Drop ALL inbox → CRM auto-sync triggers without touching timestamp triggers
DROP TRIGGER IF EXISTS trigger_create_lead_from_inbox ON public.inbox_messages;
DROP TRIGGER IF EXISTS trigger_create_lead_and_opportunity_from_inbox ON public.inbox_messages;
DROP TRIGGER IF EXISTS trigger_create_lead_and_opportunity ON public.inbox_messages;
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_ins ON public.inbox_messages;
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_upd ON public.inbox_messages;
DROP TRIGGER IF EXISTS trg_inbox_to_lead ON public.inbox_messages;
DROP TRIGGER IF EXISTS create_lead_opportunity_trigger ON public.inbox_messages;
DROP TRIGGER IF EXISTS tr_sync_inbox_to_crm_by_lead_number ON public.inbox_messages;
DROP TRIGGER IF EXISTS sync_inbox_to_opportunities_trigger ON public.inbox_messages;

-- Also ensure related helper functions are removed (idempotent)
DROP FUNCTION IF EXISTS public.fn_upsert_opportunity_from_inbox();
DROP FUNCTION IF EXISTS public.create_lead_and_opportunity_from_inbox();
DROP FUNCTION IF EXISTS public.fn_inbox_to_lead_and_opportunity();
DROP FUNCTION IF EXISTS public.sync_inbox_to_crm_by_lead_number();
DROP FUNCTION IF EXISTS public.sync_inbox_to_opportunities();