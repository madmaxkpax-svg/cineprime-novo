import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const editorialSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    body: { type: "string" },
    subject_name: { type: ["string", "null"] },
    birth_date: { type: ["string", "null"] },
    death_date: { type: ["string", "null"] },
    event_date: { type: ["string", "null"] },
    confidence: { type: "number" },
    risk_flags: { type: "array", items: { type: "string" } },
    verification_notes: { type: "string" },
  },
  required: [
    "headline", "summary", "body", "subject_name", "birth_date",
    "death_date", "event_date", "confidence", "risk_flags", "verification_notes",
  ],
};

function getOutputText(data: any): string {
  if (typeof data.output_text === "string") return data.output_text;
  for (const item of data.output || []) {
    for (const part of item.content || []) {
      if (part.type === "output_text" && typeof part.text === "string") return part.text;
    }
  }
  throw new Error("A API de IA não retornou texto estruturado.");
}

function normalizeSource(input: any) {
  const url = new URL(String(input.url || ""));
  if (url.protocol !== "https:") throw new Error("As fontes devem usar HTTPS.");
  return {
    source_name: String(input.source_name || "Fonte não identificada").slice(0, 160),
    source_url: url.toString(),
    source_type: String(input.source_type || "newsroom").slice(0, 40),
    source_tier: Math.max(1, Math.min(3, Number(input.source_tier) || 2)),
    source_published_at: input.source_published_at || null,
    excerpt: String(input.excerpt || "").slice(0, 5000),
    is_official_confirmation: input.is_official_confirmation === true,
  };
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    const authorization = req.headers.get("Authorization") || "";
    const accessToken = authorization.replace(/^Bearer\s+/i, "");
    if (!accessToken) return json({ error: "Sessão autenticada obrigatória." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json({ error: "Configuração interna do Supabase incompleta." }, 503);

    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await db.auth.getUser(accessToken);
    if (authError || !authData.user) return json({ error: "Sessão inválida ou expirada." }, 401);

    const { data: membership, error: membershipError } = await db
      .from("cineprime_intelligence_admins")
      .select("user_id,active")
      .eq("user_id", authData.user.id)
      .eq("active", true)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership) return json({ error: "Acesso restrito aos administradores do CinePrime Intelligence." }, 403);

    const body = await req.json();
    const action = String(body.action || "");

    if (action === "draft") {
      const module = String(body.module || "radar");
      if (!["radar", "in_memoriam", "birthday"].includes(module)) {
        return json({ error: "Módulo editorial inválido." }, 400);
      }
      const sources = Array.isArray(body.sources) ? body.sources.slice(0, 10).map(normalizeSource) : [];
      if (!sources.length || sources.some((s: any) => !s.excerpt.trim())) {
        return json({ error: "Envie ao menos uma fonte HTTPS com trecho de evidência." }, 400);
      }

      const distinctDomains = new Set(sources.map((s: any) => new URL(s.source_url).hostname.replace(/^www\./, "")));
      const hasOfficial = sources.some((s: any) => s.is_official_confirmation);
      const memorialGate = module !== "in_memoriam" ||
        (distinctDomains.size >= 2 && hasOfficial);

      const apiKey = Deno.env.get("OPENAI_API_KEY");
      if (!apiKey) return json({ error: "Configure OPENAI_API_KEY nos secrets do Supabase antes de gerar rascunhos." }, 503);
      const model = Deno.env.get("OPENAI_MODEL") || "gpt-6.3-astra";

      const editorialInput = {
        module,
        subject: body.subject || null,
        event_context: body.event_context || null,
        sources: sources.map((s: any) => ({
          source_name: s.source_name,
          source_url: s.source_url,
          published_at: s.source_published_at,
          excerpt: s.excerpt,
          official_confirmation: s.is_official_confirmation,
        })),
        instruction: "Use exclusivamente as evidências fornecidas. Não complete lacunas com conhecimento prévio. Datas não explicitadas nas fontes devem ser null. Redija em português brasileiro. Não invente fatos, falas, datas, causas ou relações.",
      };

      const systemText = module === "in_memoriam"
        ? "Você é editor de obituários de um catálogo de cinema. Trabalhe com rigor factual absoluto. Não deduza óbito de rumores, ausência pública ou páginas desatualizadas. Só preencha death_date se a data estiver explicitamente documentada nas evidências. Mesmo quando as evidências forem fortes, o texto é apenas rascunho para revisão humana. Nunca declare publicação."
        : "Você é editor de cinema do CinePrime. Resuma somente fatos sustentados pelos trechos fornecidos. Diferencie fato confirmado de contexto não confirmado. O texto é um rascunho para aprovação humana.";

      const aiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          input: [
            { role: "system", content: [{ type: "input_text", text: systemText }] },
            { role: "user", content: [{ type: "input_text", text: JSON.stringify(editorialInput) }] },
          ],
          text: { format: { type: "json_schema", name: "cineprime_editorial_draft", strict: true, schema: editorialSchema } },
        }),
      });
      const aiData = await aiResponse.json();
      if (!aiResponse.ok) return json({ error: "Falha na API de IA.", detail: aiData.error?.message || aiResponse.statusText }, 502);
      const draft = JSON.parse(getOutputText(aiData));

      const verificationStatus = module !== "in_memoriam"
        ? "unverified"
        : memorialGate ? "officially_confirmed" : distinctDomains.size >= 2 ? "corroborated" : "insufficient";
      if (module === "in_memoriam" && !memorialGate) {
        draft.death_date = null;
        draft.risk_flags = [...new Set([...(draft.risk_flags || []), "OBITO_SEM_CONFIRMACAO_OFICIAL_E_DUAS_FONTES"])].slice(0, 20);
      }
      const eventDate = module === "in_memoriam" ? draft.death_date : draft.event_date;
      const dedupeHash = await sha256([module, draft.headline, draft.subject_name || "", eventDate || ""].join("|"));

      const { data: item, error: insertError } = await db.from("cineprime_intelligence_items").insert({
        module,
        item_type: String(body.item_type || module).slice(0, 60),
        status: module === "in_memoriam" && !memorialGate ? "needs_verification" : "pending_review",
        headline: draft.headline,
        summary: draft.summary,
        body: draft.body,
        subject_name: draft.subject_name,
        birth_date: draft.birth_date,
        death_date: module === "in_memoriam" && memorialGate ? draft.death_date : null,
        event_date: eventDate,
        verification_status: verificationStatus,
        verification_notes: draft.verification_notes,
        evidence_count: sources.length,
        risk_flags: draft.risk_flags || [],
        ai_model: model,
        ai_payload: draft,
        dedupe_hash: dedupeHash,
        created_by: authData.user.id,
      }).select("*").single();
      if (insertError) throw insertError;

      const evidenceRows = sources.map((s: any) => ({
        item_id: item.id,
        source_name: s.source_name,
        source_url: s.source_url,
        source_type: s.source_type,
        source_tier: s.source_tier,
        source_published_at: s.source_published_at,
        excerpt: s.excerpt,
        is_official_confirmation: s.is_official_confirmation,
      }));
      const { error: evidenceError } = await db.from("cineprime_intelligence_evidence").insert(evidenceRows);
      if (evidenceError) {
        await db.from("cineprime_intelligence_items").delete().eq("id", item.id);
        throw evidenceError;
      }
      return json({
        item_id: item.id,
        status: item.status,
        verification_status: verificationStatus,
        distinct_source_domains: distinctDomains.size,
        official_confirmation: hasOfficial,
        draft,
        message: "Rascunho criado. A publicação automática está desabilitada.",
      }, 201);
    }

    if (action === "review") {
      const itemId = String(body.item_id || "");
      const decision = String(body.decision || "");
      if (!/^[0-9a-f-]{36}$/i.test(itemId) || !["approve", "reject"].includes(decision)) {
        return json({ error: "Informe item_id válido e decisão approve ou reject." }, 400);
      }
      const { data: item, error: itemError } = await db.from("cineprime_intelligence_items")
        .select("id,module,status,verification_status").eq("id", itemId).maybeSingle();
      if (itemError) throw itemError;
      if (!item) return json({ error: "Rascunho não encontrado." }, 404);
      if (!["pending_review", "needs_verification"].includes(item.status)) {
        return json({ error: "Este rascunho não está aguardando revisão." }, 409);
      }
      if (decision === "approve" && item.module === "in_memoriam") {
        const { data: evidence, error: evidenceError } = await db.from("cineprime_intelligence_evidence")
          .select("source_url,is_official_confirmation").eq("item_id", itemId);
        if (evidenceError) throw evidenceError;
        const domains = new Set((evidence || []).map((e: any) => {
          try { return new URL(e.source_url).hostname.replace(/^www\./, ""); } catch { return ""; }
        }).filter(Boolean));
        const official = (evidence || []).some((e: any) => e.is_official_confirmation);
        if (domains.size < 2 || !official || item.verification_status !== "officially_confirmed") {
          return json({ error: "In Memoriam bloqueado: exige duas fontes independentes e uma confirmação oficial." }, 409);
        }
      }
      const update = {
        status: decision === "approve" ? "approved" : "rejected",
        reviewed_by: authData.user.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: decision === "reject" ? String(body.reason || "Rejeitado pelo revisor").slice(0, 1000) : null,
      };
      const { data: updated, error: updateError } = await db.from("cineprime_intelligence_items")
        .update(update).eq("id", itemId).select("id,status,reviewed_at").single();
      if (updateError) throw updateError;
      return json({ item: updated, message: decision === "approve" ? "Aprovado para publicação manual." : "Rascunho rejeitado." });
    }

    return json({ error: "Ação inválida. Use draft ou review." }, 400);
  } catch (error) {
    console.error("cineprime-intelligence:", error);
    return json({ error: error instanceof Error ? error.message : "Erro interno." }, 500);
  }
});
