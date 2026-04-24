import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

export default function GuiaDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchGuide() {
      const { data, error } = await supabase
        .from("platform_access_guides")
        .select("*")
        .eq("id", id)
        .single();
      setGuide(data);
      setLoading(false);
    }
    fetchGuide();
  }, [id]);

  if (loading) return <div>Carregando...</div>;
  if (!guide) return <div>Guia não encontrado.</div>;

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <button
        className="mb-4 text-sm text-blue-600 hover:underline flex items-center gap-1"
        onClick={() => navigate(-1)}
      >
        <span style={{fontSize:18}}>&larr;</span> Voltar
      </button>
      <Card>
        <CardHeader>
          <CardTitle>{guide.platform_name}</CardTitle>
          <CardDescription>{guide.guide_title}</CardDescription>
        </CardHeader>
        <CardContent>
          {guide.steps && guide.steps.length > 0 && (
            <div className="relative my-4">
              <Swiper
                modules={[Navigation, Pagination]}
                spaceBetween={16}
                slidesPerView={1}
                navigation
                pagination={{ type: 'fraction' }}
                className="platform-guide-swiper"
              >
                {guide.steps.map((step, idx) => (
                  <SwiperSlide key={idx}>
                    <div className="flex flex-col items-center gap-4 py-4">
                      <img 
                        src={step.image_url} 
                        alt={step.caption} 
                        className="w-full max-w-md rounded-lg border shadow-sm"
                      />
                      <div className="text-center font-medium text-lg px-4">
                        {step.caption}
                      </div>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          )}
          <div 
            className="prose prose-sm max-w-none dark:prose-invert mt-4"
            dangerouslySetInnerHTML={{ __html: guide.guide_content }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
