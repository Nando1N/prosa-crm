"use client";

import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useId, useState } from "react";
import { contaNaMascara, cursorDepoisDe, mascarar, type Mascara } from "@/motor/mascaras";

/** Campo que se arruma enquanto a pessoa digita ou cola, sem jogar o cursor para o fim. */
export function EntradaComMascara({ mascara, ...resto }: { mascara: Mascara } & Omit<ComponentProps<"input">, "type" | "inputMode" | "onInput">) {
  return (
    <input
      type={mascara === "telefone" ? "tel" : "text"}
      inputMode={mascara === "telefone" ? "tel" : mascara === "placa" ? "text" : "numeric"}
      autoCapitalize={mascara === "placa" ? "characters" : undefined}
      autoComplete="off"
      {...resto}
      onInput={(e) => {
        const el = e.currentTarget;
        const conta = contaNaMascara(mascara);
        const cursor = el.selectionStart ?? el.value.length;
        const noFim = cursor === el.value.length;
        const antes = [...el.value.slice(0, cursor)].filter((c) => conta.test(c)).length;
        const novo = mascarar(mascara, el.value);
        if (novo === el.value) return;
        el.value = novo;
        const lugar = noFim ? novo.length : cursorDepoisDe(novo, antes, conta);
        el.setSelectionRange(lugar, lugar);
      }}
    />
  );
}

/** Senha com botão para conferir o que foi digitado. */
export function CampoSenha({ rotulo, dica, ...resto }: { rotulo: string; dica?: string } & Omit<ComponentProps<"input">, "type" | "id">) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <span className="campo-com-botao">
        <input id={id} type={visivel ? "text" : "password"} autoCapitalize="none" spellCheck={false} aria-describedby={dica ? `${id}-dica` : undefined} {...resto} />
        <button type="button" onClick={() => setVisivel(!visivel)} aria-label={visivel ? "Esconder o que digitei" : "Mostrar o que digitei"} aria-pressed={visivel}>
          <Icone className="icone" aria-hidden />
        </button>
      </span>
      {dica && <small id={`${id}-dica`}>{dica}</small>}
    </div>
  );
}
