import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { atualizarFipeDoCliente, type Buscar, consultarFipe } from "./fipe";
import type { Database } from "./tipos";

/**
 * RN-28 contra o Supabase do .env.local (npm run test:banco). A FIPE é trocada
 * por respostas no formato real da API v2 (conferido em 28/12/2026), com URLs
 * de teste, para o cache não se misturar com o de verdade.
 */
vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 });
type Banco = SupabaseClient<Database>;
const servidor: Banco = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const sufixo = randomBytes(4).toString("hex");
let perfilId = "";

const API = "https://fipe.parallelum.com.br/api/v2/cars";
const RESPOSTAS: Record<string, unknown> = {
  [`${API}/brands`]: [
    { code: "23", name: "GM - Chevrolet" },
    { code: "56", name: "Toyota" },
  ],
  [`${API}/brands/56/years`]: [
    { code: "2022-1", name: "2022 Gasolina" },
    { code: "2022-5", name: "2022 Flex" },
    { code: "2021-5", name: "2021 Flex" },
  ],
  [`${API}/brands/56/years/2022-1/models`]: [{ code: "9984", name: "Corolla Altis 1.8 16V Aut. (Híbrido)" }],
  [`${API}/brands/56/years/2022-5/models`]: [
    { code: "9300", name: "Corolla ALTIS/A.Premiu. 2.0 Flex 16V Aut" },
    { code: "9325", name: "Corolla Cross XR 2.0 16V Flex Aut." },
    { code: "8839", name: "Corolla GLi 2.0 16V Flex Aut." },
  ],
  [`${API}/brands/56/models/9984/years/2022-1`]: { price: "R$ 141.500,00", model: "Corolla Altis 1.8 16V Aut. (Híbrido)", referenceMonth: "dezembro de 2026" },
  [`${API}/brands/56/models/9300/years/2022-5`]: { price: "R$ 129.077,00", model: "Corolla ALTIS/A.Premiu. 2.0 Flex 16V Aut", referenceMonth: "dezembro de 2026" },
  [`${API}/brands/56/models/8839/years/2022-5`]: { price: "R$ 112.300,00", model: "Corolla GLi 2.0 16V Flex Aut.", referenceMonth: "dezembro de 2026" },
};

/** Responde do dicionário e conta as chamadas. O cache usa a mesma URL: apaga antes de cada teste. */
function fipeGravada(): Buscar & { chamadas: string[] } {
  const chamadas: string[] = [];
  const f = (async (url: string) => {
    chamadas.push(url);
    if (!(url in RESPOSTAS)) throw new Error(`sem resposta para ${url}`);
    return RESPOSTAS[url];
  }) as Buscar & { chamadas: string[] };
  f.chamadas = chamadas;
  return f;
}

async function limparCache() {
  await servidor.from("fipe_consultas").delete().in("url", Object.keys(RESPOSTAS));
}

beforeAll(async () => {
  const { data, error } = await servidor.auth.admin.createUser({ email: `teste-fipe-${sufixo}@prosa.invalid`, password: randomBytes(18).toString("base64url"), email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  perfilId = data.user.id;
  const perfil = await servidor.from("perfis").insert({ id: perfilId, nome: `Teste FIPE ${sufixo}`, papel: "consultor" });
  if (perfil.error) throw perfil.error;
});

afterAll(async () => {
  await limparCache();
  if (!perfilId) return;
  await servidor.from("clientes").delete().eq("consultor_id", perfilId);
  await servidor.auth.admin.deleteUser(perfilId);
});

describe("RN-28: valor FIPE", () => {
  it("Corolla 2022 sem a marca: acha a Toyota, as versões de gasolina e flex sem o Cross, e dá a faixa", async () => {
    await limparCache();
    const r = await consultarFipe(servidor, { marca: null, modelo: "Corolla", ano: 2022 }, fipeGravada());
    expect(r).toEqual({ tipo: "achou", faixa: { minimo: 112300, maximo: 141500, versoes: 3, referencia: "dezembro de 2026", descricao: null }, veiculo: "carro" });
  });

  it("a segunda consulta vem do cache, sem chamar a FIPE", async () => {
    const buscar = fipeGravada();
    await consultarFipe(servidor, { marca: "Toyota", modelo: "Corolla", ano: 2022 }, buscar);
    expect(buscar.chamadas).toHaveLength(0);
  });

  it("guarda na ficha e só consulta de novo se o carro mudar", async () => {
    const { data: c } = await servidor.from("clientes").insert({ consultor_id: perfilId, nome: "Cliente FIPE", veiculo_marca: "Toyota", veiculo_modelo: "Corolla GLi", veiculo_ano: 2022 }).select("id").single();
    const r = await atualizarFipeDoCliente(servidor, c!.id, { buscar: fipeGravada() });
    expect(r?.tipo).toBe("achou");
    const { data: ficha } = await servidor.from("clientes").select("fipe_minimo, fipe_maximo, fipe_versoes, fipe_descricao, fipe_referencia, fipe_chave").eq("id", c!.id).single();
    expect(ficha).toEqual({ fipe_minimo: 112300, fipe_maximo: 112300, fipe_versoes: 1, fipe_descricao: "Corolla GLi 2.0 16V Flex Aut.", fipe_referencia: "dezembro de 2026", fipe_chave: "toyota|corolla gli|2022" });
    expect(await atualizarFipeDoCliente(servidor, c!.id, { buscar: fipeGravada() })).toBeNull();
  });

  it("carro que a FIPE não tem: diz por quê e não inventa valor", async () => {
    const r = await consultarFipe(servidor, { marca: "Toyota", modelo: "Corolla", ano: 1960 }, fipeGravada());
    expect(r).toEqual({ tipo: "nao_achou", motivo: "A FIPE não tem Toyota de 1960." });
    const semMarca = await consultarFipe(servidor, { marca: null, modelo: "Carro Inventado", ano: 2022 }, fipeGravada());
    expect(semMarca.tipo).toBe("nao_achou");
  });
});
