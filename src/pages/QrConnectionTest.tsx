import QrConnect from "@/components/ui/qr-connect";

export default function QrConnectionTest() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8">
        <QrConnect 
          title="Conectar WhatsApp - Evolution API"
          defaultInstanceName="minha-instancia"
        />
        
        <div className="mt-8 max-w-2xl mx-auto bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Como usar este componente:</h2>
          <div className="space-y-4 text-sm">
            <div>
              <h3 className="font-medium">1. Via URL Query Parameters:</h3>
              <code className="bg-muted px-2 py-1 rounded text-xs">
                ?qr=data:image/png;base64,...
              </code>
              <p className="text-muted-foreground mt-1">Passa o QR code diretamente pela URL</p>
            </div>
            
            <div>
              <h3 className="font-medium">2. Via Instance Name:</h3>
              <code className="bg-muted px-2 py-1 rounded text-xs">
                ?instanceName=minha-instancia
              </code>
              <p className="text-muted-foreground mt-1">Busca o QR code do endpoint configurado</p>
            </div>
            
            <div>
              <h3 className="font-medium">3. Configuração de Environment Variables:</h3>
              <div className="bg-muted p-3 rounded mt-2">
                <p><code>VITE_QR_PROXY_BASE</code> - URL do endpoint que retorna o QR</p>
                <p><code>VITE_STATUS_PROXY_BASE</code> - URL do endpoint de status (opcional)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}