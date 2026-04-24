import React from 'react';
import { subDays, subWeeks, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface DashboardPeriod {
  id: string;
  label: string;
  startDate: Date;
  endDate: Date;
  isCustom: boolean;
}

const createPeriodFromPreset = (presetId: string): DashboardPeriod => {
  const hoje = new Date();
  const ontem = subDays(hoje, 1); // exclui hoje
  let startDate: Date;
  let endDate: Date;
  let label: string;

  const setStartOfDay = (date: Date) => {
    const newDate = new Date(date);
    newDate.setHours(0, 0, 0, 0);
    return newDate;
  };

  const setEndOfDay = (date: Date) => {
    const newDate = new Date(date);
    newDate.setHours(23, 59, 59, 999);
    return newDate;
  };

  switch (presetId) {
    case 'ontem':
      startDate = setStartOfDay(ontem);
      endDate = setEndOfDay(ontem);
      label = 'Ontem';
      break;

    case 'ultimos-7':
      startDate = setStartOfDay(subDays(hoje, 6));
      endDate = setEndOfDay(ontem);
      label = 'Últimos 7 dias';
      break;

    case 'ultimos-14':
      startDate = setStartOfDay(subDays(hoje, 14));
      endDate = setEndOfDay(ontem);
      label = 'Últimos 14 dias';
      break;

    case 'ultimos-28':
      startDate = setStartOfDay(subDays(hoje, 28));
      endDate = setEndOfDay(ontem);
      label = 'Últimos 28 dias';
      break;

    case 'ultimos-30':
      startDate = setStartOfDay(subDays(hoje, 30));
      endDate = setEndOfDay(ontem);
      label = 'Últimos 30 dias';
      break;


    case 'este-mes':
      startDate = setStartOfDay(startOfMonth(hoje));
      endDate = setEndOfDay(ontem);
      label = 'Este mês';
      break;

    case 'mes-passado':
      const lastMonth = subMonths(hoje, 1);
      startDate = setStartOfDay(startOfMonth(lastMonth));
      endDate = setEndOfDay(endOfMonth(lastMonth));
      label = 'Mês passado';
      break;

    case 'este-ano':
      startDate = setStartOfDay(startOfYear(hoje));
      endDate = setEndOfDay(ontem);
      label = 'Este ano';
      break;

    case 'maximo':
      startDate = setStartOfDay(new Date('2020-01-01'));
      endDate = setEndOfDay(ontem);
      label = 'Máximo';
      break;

    default:
      startDate = setStartOfDay(subDays(hoje, 7));
      endDate = setEndOfDay(ontem);
      label = 'Últimos 7 dias';
      break;
  }

  return {
    id: presetId,
    label,
    startDate,
    endDate,
    isCustom: false,
  };
};

const periodPresets = [
  { id: 'ontem', label: 'Ontem' },
  { id: 'ultimos-7', label: 'Últimos 7 dias' },
  { id: 'ultimos-14', label: 'Últimos 14 dias' },
  { id: 'ultimos-28', label: 'Últimos 28 dias' },
  { id: 'ultimos-30', label: 'Últimos 30 dias' },
  { id: 'este-mes', label: 'Este mês' },
  { id: 'mes-passado', label: 'Mês passado' },
  { id: 'este-ano', label: 'Este ano' },
  { id: 'maximo', label: 'Máximo' },
];

interface DashboardPeriodSelectorProps {
  selectedPeriod: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
}

export const DashboardPeriodSelector: React.FC<DashboardPeriodSelectorProps> = ({
  selectedPeriod,
  onPeriodChange,
}) => {
  const handlePeriodChange = (presetId: string) => {
    const newPeriod = createPeriodFromPreset(presetId);
    onPeriodChange(newPeriod);
  };

  return (
    <Select value={selectedPeriod.id} onValueChange={handlePeriodChange}>
      <SelectTrigger className="w-48">
        <SelectValue placeholder="Selecione o período" />
      </SelectTrigger>
      <SelectContent>
        {periodPresets.map((preset) => (
          <SelectItem key={preset.id} value={preset.id}>
            {preset.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};