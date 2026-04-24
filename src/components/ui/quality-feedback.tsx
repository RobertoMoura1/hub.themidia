import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";

interface QualityFeedbackProps {
  opportunityId: string;
  currentFeedback?: string | null;
  onFeedbackUpdate?: (feedback: string) => void;
  variant?: "horizontal" | "compact";
}

const feedbackOptions = [
  {
    label: "Lead Qualificado",
    value: "qualificado",
    emoji: "👍",
    color: "bg-green-500 hover:bg-green-600",
    activeColor: "bg-green-600",
  },
  {
    label: "Lead Fraco", 
    value: "fraco",
    emoji: "👎",
    color: "bg-red-500 hover:bg-red-600",
    activeColor: "bg-red-600",
  },
  {
    label: "Em Negociação",
    value: "negociacao", 
    emoji: "💬",
    color: "bg-blue-500 hover:bg-blue-600",
    activeColor: "bg-blue-600",
  },
  {
    label: "Fechou",
    value: "ganho",
    emoji: "✅", 
    color: "bg-primary hover:bg-primary/80",
    activeColor: "bg-primary",
  },
];

export function QualityFeedback({ 
  opportunityId, 
  currentFeedback, 
  onFeedbackUpdate,
  variant = "horizontal" 
}: QualityFeedbackProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  const handleFeedback = async (feedback: string) => {
    if (isUpdating) return;
    
    setIsUpdating(true);
    
    try {
      const { error } = await supabase
        .from('opportunities')
        .update({ quality_feedback: feedback })
        .eq('id', opportunityId);

      if (error) throw error;

      const selectedOption = feedbackOptions.find(opt => opt.value === feedback);
      
      toast({
        title: "Feedback registrado!",
        description: `Lead marcado como: ${selectedOption?.label}`,
      });

      onFeedbackUpdate?.(feedback);
    } catch (error) {
      console.error('Error updating feedback:', error);
      toast({
        title: "Erro ao salvar feedback",
        description: "Tente novamente em alguns instantes.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (variant === "compact") {
    return (
      <TooltipProvider>
        <div className="flex gap-1">
          {feedbackOptions.map((option) => (
            <Tooltip key={option.value}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleFeedback(option.value)}
                  disabled={isUpdating}
                  className={`
                    h-6 w-6 p-0 rounded-full text-xs
                    ${currentFeedback === option.value 
                      ? option.activeColor 
                      : 'hover:bg-muted'
                    }
                  `}
                >
                  {option.emoji}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{option.label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-foreground">
        Classificar Qualidade do Lead
      </h4>
      <div className="flex flex-wrap gap-2">
        {feedbackOptions.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant="outline"
            onClick={() => handleFeedback(option.value)}
            disabled={isUpdating}
            className={`
              flex items-center gap-2 px-3 py-2 rounded-full
              ${currentFeedback === option.value
                ? `${option.activeColor} text-white border-transparent`
                : `${option.color} border-border hover:text-white`
              }
            `}
          >
            <span className="text-base">{option.emoji}</span>
            <span className="text-xs font-medium">{option.label}</span>
          </Button>
        ))}
      </div>
      {currentFeedback && (
        <p className="text-xs text-muted-foreground">
          Feedback atual: {feedbackOptions.find(opt => opt.value === currentFeedback)?.label}
        </p>
      )}
    </div>
  );
}