-- Remove all triggers that automatically create leads/opportunities from inbox
DROP TRIGGER IF EXISTS sync_inbox_to_crm_trigger ON public.inbox_messages;
DROP TRIGGER IF EXISTS create_lead_and_opportunity_trigger ON public.inbox_messages;
DROP TRIGGER IF EXISTS inbox_to_opportunity_trigger ON public.inbox_messages;
DROP TRIGGER IF EXISTS sync_inbox_to_opportunities_trigger ON public.inbox_messages;

-- Remove all functions that automatically create leads/opportunities from inbox
DROP FUNCTION IF EXISTS public.fn_upsert_opportunity_from_inbox();
DROP FUNCTION IF EXISTS public.create_lead_and_opportunity_from_inbox();
DROP FUNCTION IF EXISTS public.fn_inbox_to_lead_and_opportunity();
DROP FUNCTION IF EXISTS public.sync_inbox_to_crm_by_lead_number();
DROP FUNCTION IF EXISTS public.sync_inbox_to_opportunities();