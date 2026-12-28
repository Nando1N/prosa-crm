import { lerFoto } from "@/banco/fotos";
import { bancoDoUsuario } from "@/banco/servidor";
import { perfilAtual } from "@/banco/sessao";

/** RN-43: a foto de alguém. Quem pode ver é quem o banco deixa ler o perfil: a própria pessoa e o gestor. */
export async function GET(_: Request, { params }: RouteContext<"/foto/[id]">) {
  const { id } = await params;
  const naoTem = new Response(null, { status: 404 });
  if (!/^[0-9a-f-]{36}$/.test(id) || !(await perfilAtual())) return naoTem;
  const { data } = await (await bancoDoUsuario()).from("perfis").select("foto_em").eq("id", id).maybeSingle();
  if (!data?.foto_em) return naoTem;
  const foto = await lerFoto(id);
  if (!foto) return naoTem;
  return new Response(foto, { headers: { "content-type": foto.type, "cache-control": "private, max-age=31536000, immutable" } });
}
