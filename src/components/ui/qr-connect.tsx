import React, { useEffect, useMemo, useState } from "react";

/**
 * Componente para exibir o QR Code da Evolution API no front do Lovable.
 * Funciona de 3 jeitos:
 *  1) Você já tem o dataURL do QR (data:image/png;base64,...) → passe via query ?qr=...
 *  2) Você só tem o instanceName → o componente busca no seu endpoint do n8n (QR_PROXY_BASE).
 *  3) Você passa o dataURL do QR via prop <QrConnect defaultQr="data:..." />
 *
 * Opcional: informar STATUS_PROXY_BASE para mostrar o status (CONNECTED, QRCODE, etc.).
 *
 * Como usar no Lovable:
 *  - Adicione este arquivo como um componente e use <QrConnect /> em uma página.
 *  - Defina variáveis públicas de ambiente (Project Settings → Environment → Public):
 *      VITE_QR_PROXY_BASE=https://seu-n8n/webhook/instancia/qr
 *      VITE_STATUS_PROXY_BASE=https://seu-n8n/webhook/instancia/status   (opcional)
 *  - Publique. Você pode abrir a página com ?instanceName=MINHA_INSTANCIA ou ?qr=data:image/png;base64,...
 */

const QR_PROXY_BASE = (import.meta as any).env?.VITE_QR_PROXY_BASE || "";
const STATUS_PROXY_BASE = (import.meta as any).env?.VITE_STATUS_PROXY_BASE || "";

type Props = {
  title?: string;
  defaultInstanceName?: string;
  defaultQr?: string; // data:image/png;base64,....
};

export default function QrConnect({ title = "Conectar WhatsApp", defaultInstanceName = "", defaultQr = "" }: Props) {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const [instanceName, setInstanceName] = useState<string>(params.get("instanceName") || defaultInstanceName);
  // NOVO: também aceita ?base64= (vem do n8n exatamente como no seu payload)
  const [qrDataUrl, setQrDataUrl] = useState<string>(
    params.get("qr") || // data URL completo
    (params.get("base64") ? `data:image/png;base64,${params.get("base64")}` : "") ||
    defaultQr
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const canFetch = useMemo(() => Boolean(QR_PROXY_BASE && instanceName && !qrDataUrl), [instanceName, qrDataUrl]);

  useEffect(() => {
    if (!canFetch) return;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const url = `${QR_PROXY_BASE}?instanceName=${encodeURIComponent(instanceName)}`;
        const res = await fetch(url, { headers: { accept: "application/json" } });
        if (!res.ok) throw new Error("Falha ao buscar QR");
        const j = await res.json();
        // SUPORTE EXATO AO SEU PAYLOAD DO n8n:
        // [ { success: true, data: { base64: "data:image/png;base64,..." } } ]
        const arr = Array.isArray(j) ? j : [];
        const fromArray = arr?.[0]?.data?.base64;
        const img = fromArray || j.qrcode || j.image || j.base64 || j.data;
        if (!img) throw new Error("Resposta sem QR");
        // Se vier apenas o base64 cru, adiciona prefixo
        const finalImg = img.startsWith("data:image") ? img : `data:image/png;base64,${img}`;
        setQrDataUrl(finalImg);
      } catch (e: any) {
        setError(e.message || "Erro ao carregar QR");
      } finally {
        setLoading(false);
      }
    })();
  }, [canFetch, instanceName]);

  // Polling de status (opcional)
  useEffect(() => {
    if (!STATUS_PROXY_BASE || !instanceName) return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const u = `${STATUS_PROXY_BASE}?instanceName=${encodeURIComponent(instanceName)}`;
        const r = await fetch(u, { headers: { accept: "application/json" } });
        if (!r.ok) return;
        const j = await r.json();
        const st = String(j.state || j.status || j.connectionStatus || "").toUpperCase();
        if (active) setStatus(st);
      } catch {}
    }, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [instanceName]);

  return (
    <div className="mx-auto max-w-xl p-6">
      <div className="rounded-2xl border border-border shadow-xl p-6 bg-card">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">Exiba o QR gerado na Evolution API e finalize o pareamento pelo celular.</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
          <input
            className="px-3 py-2 rounded-xl border border-input bg-background text-foreground"
            placeholder="instanceName (opcional)"
            value={instanceName}
            onChange={(e) => setInstanceName(e.target.value)}
          />
          <button
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground disabled:opacity-60 hover:bg-primary/90"
            disabled={!QR_PROXY_BASE || !instanceName}
            onClick={() => {
              // força recarregar do proxy
              setQrDataUrl("");
              setError("");
              setLoading(true);
              const url = `${QR_PROXY_BASE}?instanceName=${encodeURIComponent(instanceName)}`;
              fetch(url)
                .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Falha ao buscar QR"))))
                .then((j) => setQrDataUrl(j.qrcode || j.image || j.base64 || j.data || ""))
                .catch((e) => setError(e.message || "Erro ao carregar QR"))
                .finally(() => setLoading(false));
            }}
          >
            Recarregar QR
          </button>
        </div>

        <input
          className="mt-3 w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground"
          placeholder="QR data URL (data:image/png;base64,...)"
          value={qrDataUrl}
          onChange={(e) => setQrDataUrl(e.target.value)}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Dica: você pode abrir a página com <code className="bg-muted px-1 py-0.5 rounded">?qr=DATA_URL</code> ou <code className="bg-muted px-1 py-0.5 rounded">?instanceName=MEU_NOME</code>.
        </p>

        {error && (
          <div className="mt-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2 rounded-xl">
            {error}
          </div>
        )}

        <div className="mt-4 flex flex-col items-center">
          {loading && <div className="text-sm text-muted-foreground">Carregando QR…</div>}
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR Code WhatsApp"
              className="w-64 h-auto rounded-xl border border-border"
            />
          ) : (
            !loading && <div className="text-sm text-muted-foreground">Cole o dataURL do QR ou informe um instanceName para buscar.</div>
          )}
        </div>

        <div className="mt-6">
          <h3 className="font-medium text-foreground">Passos no celular</h3>
          <ol className="list-decimal ml-5 text-sm leading-6 mt-2 text-foreground">
            <li>Abra o WhatsApp no celular.</li>
            <li>No Android, toque nos três pontinhos no canto superior direito.</li>
            <li>No iPhone, toque em Ajustes.</li>
            <li>Selecione <strong>Aparelhos Conectados</strong>.</li>
            <li>Toque em <strong>Conectar um Aparelho</strong>.</li>
            <li>Aponte a câmera para este QR‑Code.</li>
            <li>Aguarde a conexão.</li>
          </ol>
        </div>

        {STATUS_PROXY_BASE && (
          <div className="mt-4 text-sm text-muted-foreground">
            <span className="font-medium">Status:</span> {status || "—"}
          </div>
        )}
      </div>
    </div>
  );
}