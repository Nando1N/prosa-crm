import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { assinaturaValida, escolherConsultor, extrairMensagens, fimDaJanela, responderDesafio, resumoDoAviso, telefoneDoWhatsapp, textoDaMensagem } from "./whatsapp-oficial";

/** Aviso no formato do exemplo da documentação da Meta (webhook "messages"), com dados fictícios. */
function aviso(mensagens: unknown[], contatos: unknown[] = [{ profile: { name: "Juliana Prado" }, wa_id: "5516991234567" }]) {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "200000000000002",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "15550000000", phone_number_id: "100000000000001" },
              contacts: contatos,
              messages: mensagens,
            },
          },
        ],
      },
    ],
  };
}

describe("RN-25: a assinatura da Meta", () => {
  const corpo = JSON.stringify({ ola: "mundo" });
  const segredo = "segredo-de-teste";
  const certa = `sha256=${createHmac("sha256", segredo).update(corpo).digest("hex")}`;

  it("RN-25: aceita o corpo assinado com o segredo do app", () => {
    expect(assinaturaValida(corpo, certa, segredo)).toBe(true);
  });

  it("RN-25: recusa corpo mexido, segredo errado, cabeçalho faltando ou torto", () => {
    expect(assinaturaValida(`${corpo} `, certa, segredo)).toBe(false);
    expect(assinaturaValida(corpo, certa, "outro")).toBe(false);
    expect(assinaturaValida(corpo, null, segredo)).toBe(false);
    expect(assinaturaValida(corpo, "sha1=abc", segredo)).toBe(false);
    expect(assinaturaValida(corpo, "sha256=zz", segredo)).toBe(false);
    expect(assinaturaValida(corpo, certa, "")).toBe(false);
  });
});

describe("RN-25: o desafio do cadastro do webhook", () => {
  it("RN-25: devolve o challenge só com o token certo", () => {
    const certo = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "abc", "hub.challenge": "123" });
    expect(responderDesafio(certo, "abc")).toBe("123");
    expect(responderDesafio(certo, "xyz")).toBeNull();
    expect(responderDesafio(certo, "")).toBeNull();
    expect(responderDesafio(new URLSearchParams({ "hub.mode": "outro", "hub.verify_token": "abc", "hub.challenge": "1" }), "abc")).toBeNull();
  });
});

describe("RN-25: as mensagens do aviso", () => {
  it("RN-25: tira texto, com o nome do perfil, o número oficial e a hora", () => {
    const [m, ...resto] = extrairMensagens(
      aviso([{ from: "5516991234567", id: "wamid.AAA", timestamp: "1798484400", type: "text", text: { body: "Quanto fica pra um Corolla 2022?" } }]),
    );
    expect(resto).toEqual([]);
    expect(m).toEqual({
      wamid: "wamid.AAA",
      waId: "5516991234567",
      nomeDoPerfil: "Juliana Prado",
      numeroId: "100000000000001",
      enviadaEm: new Date(1798484400 * 1000).toISOString(),
      tipo: "texto",
      texto: "Quanto fica pra um Corolla 2022?",
      midia: null,
    });
  });

  it("RN-25: áudio e foto trazem o id da mídia; foto traz a legenda", () => {
    const ms = extrairMensagens(
      aviso([
        { from: "5516991234567", id: "wamid.B", timestamp: "1798484401", type: "audio", audio: { id: "MID1", mime_type: "audio/ogg; codecs=opus", voice: true } },
        { from: "5516991234567", id: "wamid.C", timestamp: "1798484402", type: "image", image: { id: "MID2", mime_type: "image/jpeg", caption: "o documento" } },
      ]),
    );
    expect(ms.map((m) => [m.tipo, m.midia, m.texto])).toEqual([
      ["audio", { id: "MID1", mime: "audio/ogg" }, null],
      ["imagem", { id: "MID2", mime: "image/jpeg" }, "o documento"],
    ]);
    expect(ms.map(textoDaMensagem)).toEqual(["[áudio]", "[foto] o documento"]);
  });

  it("RN-25: status de entrega, outro objeto e mensagem sem id ficam de fora", () => {
    const soStatus = aviso([]);
    (soStatus.entry[0]!.changes[0]!.value as Record<string, unknown>).statuses = [{ id: "wamid.X", status: "delivered" }];
    expect(extrairMensagens(soStatus)).toEqual([]);
    expect(extrairMensagens({ object: "page", entry: [] })).toEqual([]);
    expect(extrairMensagens(null)).toEqual([]);
    expect(extrairMensagens(aviso([{ from: "5516991234567", timestamp: "1", type: "text", text: { body: "oi" } }]))).toEqual([]);
  });

  it("RN-25: tipo que o Prosa não lê entra marcado, sem texto", () => {
    const [m] = extrairMensagens(aviso([{ from: "5516991234567", id: "wamid.D", timestamp: "1798484403", type: "sticker", sticker: { id: "S" } }]));
    expect(m?.tipo).toBe("outro");
    expect(textoDaMensagem(m!)).toBe("[mensagem que o Prosa ainda não lê]");
  });
});

describe("RN-25: o telefone que vem do WhatsApp", () => {
  it("RN-25: celular com 9 vira o telefone da ficha", () => {
    expect(telefoneDoWhatsapp("5516991234567")).toBe("+5516991234567");
  });
  it("RN-25: conta antiga sem o 9 ganha o 9 de volta; fixo fica como está", () => {
    expect(telefoneDoWhatsapp("551691234567")).toBe("+5516991234567");
    expect(telefoneDoWhatsapp("551632345678")).toBe("+551632345678");
  });
  it("RN-25: número de fora do Brasil não vira telefone da ficha", () => {
    expect(telefoneDoWhatsapp("15550000000")).toBeNull();
  });
});

describe("RN-25: quem recebe o lead novo", () => {
  it("RN-25: o consultor com menos clientes abertos; no empate, pelo nome", () => {
    const time = [
      { id: "1", nome: "Rafael", abertos: 12 },
      { id: "2", nome: "Bruna", abertos: 8 },
      { id: "3", nome: "Aline", abertos: 8 },
    ];
    expect(escolherConsultor(time)?.id).toBe("3");
    expect(escolherConsultor([])).toBeNull();
  });

  it("o lead vai primeiro para quem entrou no sistema nos últimos 7 dias (#120)", () => {
    const agora = new Date("2026-12-28T20:00:00Z");
    const time = [
      { id: "1", nome: "Bianca", abertos: 1, entrouEm: null },
      { id: "2", nome: "Diego", abertos: 1, entrouEm: "2026-12-10T12:00:00Z" },
      { id: "3", nome: "Rafael", abertos: 4, entrouEm: "2026-12-28T18:00:00Z" },
    ];
    expect(escolherConsultor(time, agora)?.id).toBe("3");
    // Ninguém entrou no prazo: volta a valer o de menos clientes, pelo nome no empate.
    expect(escolherConsultor(time.map((c) => ({ ...c, entrouEm: null })), agora)?.id).toBe("1");
    // Dois presentes: o de menos clientes abertos.
    expect(escolherConsultor([...time, { id: "4", nome: "Aline", abertos: 2, entrouEm: "2026-12-27T09:00:00Z" }], agora)?.id).toBe("4");
  });

  it("RN-25: a janela de resposta fecha 24 horas depois da mensagem", () => {
    expect(fimDaJanela("2026-12-28T10:00:00.000Z")).toBe("2026-12-29T10:00:00.000Z");
  });
});

describe("RN-27 · avisos de entrega", () => {
  it("tira enviada, entregue, lida e falhou; ignora o resto", async () => {
    const { extrairAvisosDeEnvio } = await import("./whatsapp-oficial");
    const aviso = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                statuses: [
                  { id: "wamid.1", status: "sent" },
                  { id: "wamid.1", status: "delivered" },
                  { id: "wamid.1", status: "read" },
                  { id: "wamid.2", status: "failed", errors: [{ code: 131030, title: "Recipient phone number not in allowed list" }] },
                  { id: "wamid.3", status: "outro" },
                ],
              },
            },
          ],
        },
      ],
    };
    expect(extrairAvisosDeEnvio(aviso)).toEqual([
      { wamid: "wamid.1", situacao: "enviada", erro: null },
      { wamid: "wamid.1", situacao: "entregue", erro: null },
      { wamid: "wamid.1", situacao: "lida", erro: null },
      { wamid: "wamid.2", situacao: "falhou", erro: "Recipient phone number not in allowed list" },
    ]);
    expect(extrairAvisosDeEnvio({ object: "page" })).toEqual([]);
  });
});

describe("resumo do aviso guardado (LGPD)", () => {
  it("guarda ids, tipos e horários, nunca telefone, nome ou texto", () => {
    const aviso = { entry: [{ changes: [{ value: { contacts: [{ wa_id: "5511999990000", profile: { name: "Ana" } }], messages: [{ id: "wamid.X", from: "5511999990000", type: "text", timestamp: "1766950000", text: { body: "meu carro é um Onix" } }], statuses: [{ id: "wamid.Y", status: "read", timestamp: "1766950001", recipient_id: "5511999990000" }] } }] }] };
    const r = resumoDoAviso(aviso);
    expect(r).toEqual({ mensagens: [{ id: "wamid.X", tipo: "text", em: "1766950000" }], envios: [{ id: "wamid.Y", situacao: "read", em: "1766950001" }] });
    expect(JSON.stringify(r)).not.toMatch(/5511999990000|Ana|Onix/);
    expect(resumoDoAviso(null)).toEqual({ mensagens: [], envios: [] });
  });
});
