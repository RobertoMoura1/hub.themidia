import { useState, useEffect } from "react";
import { Check, ChevronDown, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Client {
  id: string;
  email: string;
  nome_empresa: string;
  responsavel: string;
}

interface ClientFilterProps {
  selectedClient?: string;
  onClientChange: (clientEmail?: string) => void;
}

export function ClientFilter({ selectedClient, onClientChange }: ClientFilterProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const fetchClients = async () => {
    try {
      const { data, error } = await supabase
        .from('clientes')
        .select('id, email, nome_empresa, responsavel')
        .eq('aprovado', true)
        .order('nome_empresa', { ascending: true });

      if (error) throw error;
      
      setClients(data || []);
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast({
        title: "Erro ao carregar clientes",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const selectedClientData = clients.find(client => client.email === selectedClient);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[300px] justify-between"
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            {selectedClientData ? (
              <span className="truncate">{selectedClientData.nome_empresa}</span>
            ) : (
              "Todos os clientes"
            )}
          </div>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput placeholder="Buscar cliente..." />
          <CommandList>
            <CommandEmpty>
              {loading ? "Carregando clientes..." : "Nenhum cliente encontrado."}
            </CommandEmpty>
            <CommandGroup>
              <CommandItem
                value=""
                onSelect={() => {
                  onClientChange(undefined);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    !selectedClient ? "opacity-100" : "opacity-0"
                  )}
                />
                Todos os clientes
              </CommandItem>
              {clients.map((client) => (
                <CommandItem
                  key={client.id}
                  value={client.email}
                  onSelect={(currentValue) => {
                    onClientChange(currentValue === selectedClient ? undefined : currentValue);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedClient === client.email ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col">
                    <span className="font-medium">{client.nome_empresa}</span>
                    <span className="text-sm text-muted-foreground">{client.email}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}