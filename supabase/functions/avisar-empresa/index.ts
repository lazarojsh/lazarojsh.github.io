// AvaliaTrabalho — aviso por e-mail para a empresa avaliada.
// Supabase Edge Function (Deno). Acionada por Database Webhook na tabela
// `avaliacoes` (somente INSERT). Nenhuma chave secreta neste arquivo:
// BREVO_API_KEY e WEBHOOK_SECRET vêm dos secrets da função;
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são injetados pelo Supabase.
//
// Regras: só avaliação com CNPJ válido e e-mail cadastrado na Receita;
// no máximo 1 aviso por CNPJ por dia (tabela avisos_empresa);
// opt-out permanente (tabela avisos_optout) via link assinado no e-mail;
// nunca revela quem avaliou; falha aqui nunca bloqueia a avaliação
// (a avaliação já foi gravada antes do webhook disparar).

const SITE = "https://lazarojsh.github.io/avalia-trabalho/";
const REMETENTE = { name: "AvaliaTrabalho", email: "avaliatrabalho.contato@gmail.com" };

function envPadrao(nome) {
  // @ts-ignore Deno existe no runtime da Edge Function
  if (typeof Deno !== "undefined" && Deno.env) return Deno.env.get(nome) || "";
  // @ts-ignore Node, só para teste local
  if (typeof process !== "undefined" && process.env) return process.env[nome] || "";
  return "";
}

export function soDigitos(v) { return String(v || "").replace(/\D/g, ""); }

export function cnpjValido(v) {
  const d = soDigitos(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (n) => {
    let soma = 0, peso = n - 7;
    for (let i = 0; i < n; i++) { soma += +d[i] * peso--; if (peso < 2) peso = 9; }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === +d[12] && calc(13) === +d[13];
}

export function formatarCNPJ(v) {
  const d = soDigitos(v);
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

export function emailValido(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || "").trim());
}

export function mascararEmail(e) {
  const [antes, depois] = String(e || "").split("@");
  if (!depois) return "";
  return (antes.slice(0, 2) + "***@" + depois).toLowerCase();
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Dia civil em America/Sao_Paulo (AAAA-MM-DD), para o limite de 1/dia.
export function diaSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(agora);
}

async function hmacHex(segredo, texto) {
  const chave = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const assinatura = await crypto.subtle.sign(
    "HMAC", chave, new TextEncoder().encode(texto));
  return [...new Uint8Array(assinatura)]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function tokenOptout(segredo, cnpj) {
  return cnpj + "." + (await hmacHex(segredo, "optout:" + cnpj)).slice(0, 32);
}

export async function tokenOptoutValido(segredo, token) {
  const [cnpj, assinatura] = String(token || "").split(".");
  if (!cnpjValido(cnpj) || !assinatura) return null;
  const esperado = (await hmacHex(segredo, "optout:" + cnpj)).slice(0, 32);
  return assinatura === esperado ? cnpj : null;
}

export function montarEmail({ empresa, cidade, cnpj, nota, linkOptout }) {
  const nome = String(empresa || "sua empresa").slice(0, 100);
  const onde = cidade ? " (" + String(cidade).slice(0, 80) + ")" : "";
  const estrelas = nota >= 1 && nota <= 5
    ? " Nota dada: " + "★".repeat(nota) + "☆".repeat(5 - nota) + " (" + nota + " de 5)."
    : "";
  const link = SITE + "?busca=" + soDigitos(cnpj) + "#empresas";
  const assunto = "Sua empresa recebeu uma avaliação no AvaliaTrabalho";
  const texto =
    "Olá,\n\n" +
    "A empresa " + nome + onde + ", CNPJ " + formatarCNPJ(cnpj) +
    ", recebeu uma avaliação de funcionário ou ex-funcionário no AvaliaTrabalho." +
    estrelas + "\n\n" +
    "Veja a avaliação e, se quiser, responda publicamente (a resposta fica " +
    "visível para todo mundo, ao lado da avaliação):\n" + link + "\n\n" +
    "Para responder, a empresa passa por uma verificação simples: um código " +
    "enviado para este e-mail cadastrado no CNPJ na Receita Federal.\n\n" +
    "Transparência: avaliação só sai do ar se quebrar uma regra pública " +
    "(ameaça, ofensa, dado pessoal ou informação sigilosa) — nunca só por " +
    "ser negativa, e nenhuma empresa paga para melhorar nota ou esconder " +
    "avaliação. Quem avaliou de forma anônima nunca é revelado.\n\n" +
    "Você recebeu este aviso porque este é o e-mail cadastrado no CNPJ na " +
    "Receita Federal. Enviamos no máximo um aviso por dia para cada empresa.\n" +
    "Não quer mais receber estes avisos? Toque aqui: " + linkOptout + "\n\n" +
    "AvaliaTrabalho — avaliações de funcionários e ex-funcionários, com " +
    "transparência e sem escolher lado.\n" + SITE;
  const html =
    "<p>Olá,</p>" +
    "<p>A empresa <strong>" + esc(nome) + "</strong>" + esc(onde) +
    ", CNPJ " + esc(formatarCNPJ(cnpj)) +
    ", recebeu uma avaliação de funcionário ou ex-funcionário no " +
    "<strong>AvaliaTrabalho</strong>." + esc(estrelas) + "</p>" +
    '<p><a href="' + link + '">Veja a avaliação e responda publicamente</a> ' +
    "— a resposta fica visível para todo mundo, ao lado da avaliação. " +
    "Para responder, a empresa passa por uma verificação simples: um código " +
    "enviado para este e-mail cadastrado no CNPJ na Receita Federal.</p>" +
    "<p>Transparência: avaliação só sai do ar se quebrar uma regra pública " +
    "(ameaça, ofensa, dado pessoal ou informação sigilosa) — nunca só por " +
    "ser negativa, e nenhuma empresa paga para melhorar nota ou esconder " +
    "avaliação. Quem avaliou de forma anônima nunca é revelado.</p>" +
    "<p>Você recebeu este aviso porque este é o e-mail cadastrado no CNPJ " +
    "na Receita Federal. Enviamos no máximo um aviso por dia para cada " +
    'empresa. <a href="' + esc(linkOptout) + '">Não quero mais receber ' +
    "estes avisos</a>.</p>" +
    "<p>AvaliaTrabalho — avaliações de funcionários e ex-funcionários, com " +
    'transparência e sem escolher lado.<br><a href="' + SITE + '">' + SITE +
    "</a></p>";
  return { assunto, texto, html, link };
}

async function buscarJson(fetchFn, url, opcoes, ms = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetchFn(url, Object.assign({ signal: ctrl.signal }, opcoes || {}));
    clearTimeout(t);
    return r;
  } catch (e) {
    clearTimeout(t);
    return null;
  }
}

// E-mail cadastrado no CNPJ: BrasilAPI primeiro, CNPJ.ws como reserva
// (mesma ordem da verificação de empresa no site).
export async function emailDoCnpj(fetchFn, cnpj) {
  const r1 = await buscarJson(fetchFn, "https://brasilapi.com.br/api/cnpj/v1/" + cnpj);
  if (r1 && r1.ok) {
    const d = await r1.json().catch(() => null);
    const email = String((d && d.email) || "").trim().toLowerCase();
    if (emailValido(email)) return email;
  }
  const r2 = await buscarJson(fetchFn, "https://publica.cnpj.ws/cnpj/" + cnpj);
  if (r2 && r2.ok) {
    const d = await r2.json().catch(() => null);
    const email = String((d && d.estabelecimento && d.estabelecimento.email) || "")
      .trim().toLowerCase();
    if (emailValido(email)) return email;
  }
  return "";
}

function respostaJson(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json" },
  });
}

export function criarHandler(deps = {}) {
  const fetchFn = deps.fetch || fetch;
  const env = deps.env || envPadrao;
  const agora = deps.agora || (() => new Date());

  function rest(caminho, opcoes) {
    const chave = env("SUPABASE_SERVICE_ROLE_KEY");
    return buscarJson(fetchFn, env("SUPABASE_URL") + "/rest/v1/" + caminho, {
      method: (opcoes && opcoes.method) || "GET",
      headers: Object.assign({
        apikey: chave, Authorization: "Bearer " + chave,
        "Content-Type": "application/json",
      }, (opcoes && opcoes.headers) || {}),
      body: opcoes && opcoes.body ? JSON.stringify(opcoes.body) : undefined,
    }, 10000);
  }

  async function tratarOptout(token) {
    const cnpj = await tokenOptoutValido(env("WEBHOOK_SECRET"), token);
    if (!cnpj) return respostaJson({ ok: false, erro: "link inválido" }, 400);
    await rest("avisos_optout", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates" },
      body: { cnpj },
    });
    return new Response(
      "<!DOCTYPE html><html lang=\"pt-BR\"><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
      "<title>AvaliaTrabalho</title>" +
      "<body style=\"font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 16px\">" +
      "<h1>Pronto, avisos desligados</h1>" +
      "<p>A empresa de CNPJ " + formatarCNPJ(cnpj) + " não vai mais receber " +
      "avisos de novas avaliações por e-mail.</p>" +
      "<p>As avaliações continuam públicas no site, e a empresa verificada " +
      "pode responder quando quiser: <a href=\"" + SITE + "\">" + SITE +
      "</a></p></body></html>",
      { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  return async function handler(req) {
    const url = new URL(req.url);
    const sair = url.searchParams.get("sair");
    if (sair) return tratarOptout(sair); // GET do link ou POST one-click

    if (req.method !== "POST") return respostaJson({ ok: false }, 405);
    if (!env("WEBHOOK_SECRET") ||
        req.headers.get("x-aviso-secret") !== env("WEBHOOK_SECRET")) {
      return respostaJson({ ok: false, erro: "não autorizado" }, 401);
    }

    let payload;
    try { payload = await req.json(); } catch (e) {
      return respostaJson({ ok: false, erro: "json inválido" }, 400);
    }
    if (payload.type !== "INSERT" || payload.table !== "avaliacoes") {
      return respostaJson({ ok: true, resultado: "ignorado" });
    }
    const dados = (payload.record && payload.record.dados) || {};
    const cnpj = soDigitos(dados.cnpj);
    if (!cnpjValido(cnpj)) {
      return respostaJson({ ok: true, resultado: "sem_cnpj_valido" });
    }

    // Opt-out permanente?
    const rOpt = await rest("avisos_optout?cnpj=eq." + cnpj + "&select=cnpj");
    if (rOpt && rOpt.ok) {
      const linhas = await rOpt.json().catch(() => []);
      if (Array.isArray(linhas) && linhas.length) {
        return respostaJson({ ok: true, resultado: "optout" });
      }
    }

    const email = await emailDoCnpj(fetchFn, cnpj);
    if (!email) return respostaJson({ ok: true, resultado: "sem_email_cadastrado" });

    const linkOptout = env("SUPABASE_URL") +
      "/functions/v1/avisar-empresa?sair=" +
      await tokenOptout(env("WEBHOOK_SECRET"), cnpj);
    const { assunto, texto, html } = montarEmail({
      empresa: dados.empresa, cidade: dados.cidade, cnpj,
      nota: +dados.nota || 0, linkOptout,
    });

    if (env("AVISO_DRY_RUN") === "1") {
      return respostaJson({
        ok: true, resultado: "dry_run", para: mascararEmail(email), assunto,
      });
    }

    // Reserva o aviso de hoje (1 por CNPJ por dia). Conflito = já avisou.
    const dia = diaSaoPaulo(agora());
    const rClaim = await rest("avisos_empresa", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: { cnpj, dia, avaliacao_id: String(dados.id || "") },
    });
    if (rClaim && rClaim.status === 409) {
      return respostaJson({ ok: true, resultado: "ja_avisado_hoje" });
    }
    if (!rClaim || !rClaim.ok) {
      return respostaJson({ ok: false, resultado: "erro_registro" }, 502);
    }

    const rBrevo = await buscarJson(fetchFn, "https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env("BREVO_API_KEY"), "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: REMETENTE, replyTo: REMETENTE,
        to: [{ email }],
        subject: assunto, textContent: texto, htmlContent: html,
        headers: { "List-Unsubscribe": "<" + linkOptout + ">" },
      }),
    }, 15000);

    if (!rBrevo || !rBrevo.ok) {
      // Libera a reserva para uma próxima avaliação poder avisar.
      await rest("avisos_empresa?cnpj=eq." + cnpj + "&dia=eq." + dia,
        { method: "DELETE" });
      return respostaJson({ ok: false, resultado: "erro_envio" }, 502);
    }

    await rest("avisos_empresa?cnpj=eq." + cnpj + "&dia=eq." + dia, {
      method: "PATCH", body: { email_mascarado: mascararEmail(email) },
    });
    return respostaJson({ ok: true, resultado: "enviado", para: mascararEmail(email) });
  };
}

// @ts-ignore Deno existe no runtime da Edge Function
if (typeof Deno !== "undefined" && Deno.serve) Deno.serve(criarHandler());
