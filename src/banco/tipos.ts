export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      chats_do_prosa: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          perfil_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          perfil_id?: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          perfil_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_do_prosa_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          atendimento: string
          atendimento_motivo: string | null
          atualizado_em: string
          cidade: string | null
          consultor_id: string
          criado_em: string
          email: string | null
          etapa: string
          fipe_chave: string | null
          fipe_consultado_em: string | null
          fipe_descricao: string | null
          fipe_maximo: number | null
          fipe_minimo: number | null
          fipe_referencia: string | null
          fipe_versoes: number | null
          id: string
          interesses: string[]
          mensagem_sugerida: string | null
          motivo_perda: string | null
          motivo_perda_texto: string | null
          nome: string
          objecoes: string[]
          observacoes: string | null
          origem: string | null
          proximo_contato_em: string | null
          proximo_contato_hora: string | null
          proximo_passo: string | null
          resumo: string | null
          telefone: string | null
          temperatura: string
          temperatura_manual_em: string | null
          uf: string | null
          ultima_conversa_em: string | null
          veiculo_ano: number | null
          veiculo_cor: string | null
          veiculo_marca: string | null
          veiculo_modelo: string | null
          veiculo_placa: string | null
          veiculo_uso: string | null
          whatsapp_id: string | null
          whatsapp_janela_ate: string | null
        }
        ComputedFields: never
        Insert: {
          atendimento?: string
          atendimento_motivo?: string | null
          atualizado_em?: string
          cidade?: string | null
          consultor_id: string
          criado_em?: string
          email?: string | null
          etapa?: string
          fipe_chave?: string | null
          fipe_consultado_em?: string | null
          fipe_descricao?: string | null
          fipe_maximo?: number | null
          fipe_minimo?: number | null
          fipe_referencia?: string | null
          fipe_versoes?: number | null
          id?: string
          interesses?: string[]
          mensagem_sugerida?: string | null
          motivo_perda?: string | null
          motivo_perda_texto?: string | null
          nome: string
          objecoes?: string[]
          observacoes?: string | null
          origem?: string | null
          proximo_contato_em?: string | null
          proximo_contato_hora?: string | null
          proximo_passo?: string | null
          resumo?: string | null
          telefone?: string | null
          temperatura?: string
          temperatura_manual_em?: string | null
          uf?: string | null
          ultima_conversa_em?: string | null
          veiculo_ano?: number | null
          veiculo_cor?: string | null
          veiculo_marca?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
          veiculo_uso?: string | null
          whatsapp_id?: string | null
          whatsapp_janela_ate?: string | null
        }
        Update: {
          atendimento?: string
          atendimento_motivo?: string | null
          atualizado_em?: string
          cidade?: string | null
          consultor_id?: string
          criado_em?: string
          email?: string | null
          etapa?: string
          fipe_chave?: string | null
          fipe_consultado_em?: string | null
          fipe_descricao?: string | null
          fipe_maximo?: number | null
          fipe_minimo?: number | null
          fipe_referencia?: string | null
          fipe_versoes?: number | null
          id?: string
          interesses?: string[]
          mensagem_sugerida?: string | null
          motivo_perda?: string | null
          motivo_perda_texto?: string | null
          nome?: string
          objecoes?: string[]
          observacoes?: string | null
          origem?: string | null
          proximo_contato_em?: string | null
          proximo_contato_hora?: string | null
          proximo_passo?: string | null
          resumo?: string | null
          telefone?: string | null
          temperatura?: string
          temperatura_manual_em?: string | null
          uf?: string | null
          ultima_conversa_em?: string | null
          veiculo_ano?: number | null
          veiculo_cor?: string | null
          veiculo_marca?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
          veiculo_uso?: string | null
          whatsapp_id?: string | null
          whatsapp_janela_ate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_consultor_id_fkey"
            columns: ["consultor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_marcadores: {
        Row: {
          cliente_id: string
          marcador_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          marcador_id: string
        }
        Update: {
          cliente_id?: string
          marcador_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_marcadores_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_marcadores_marcador_id_fkey"
            columns: ["marcador_id"]
            isOneToOne: false
            referencedRelation: "marcadores"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos_whatsapp: {
        Row: {
          mensagens: NonNullable<Json>
          motivo: string | null
          nome: string | null
          primeira_em: string
          recebidas: number
          respostas: number
          situacao: string
          triagens_com_ia: number
          ultima_em: string
          wa_id: string
        }
        ComputedFields: never
        Insert: {
          mensagens?: NonNullable<Json>
          motivo?: string | null
          nome?: string | null
          primeira_em?: string
          recebidas?: number
          respostas?: number
          situacao?: string
          triagens_com_ia?: number
          ultima_em?: string
          wa_id: string
        }
        Update: {
          mensagens?: NonNullable<Json>
          motivo?: string | null
          nome?: string | null
          primeira_em?: string
          recebidas?: number
          respostas?: number
          situacao?: string
          triagens_com_ia?: number
          ultima_em?: string
          wa_id?: string
        }
        Relationships: []
      }
      conversas: {
        Row: {
          autor_id: string
          cliente_id: string
          criada_em: string
          id: string
          origem: string
          situacao: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          cliente_id: string
          criada_em?: string
          id?: string
          origem: string
          situacao?: string
          texto: string
        }
        Update: {
          autor_id?: string
          cliente_id?: string
          criada_em?: string
          id?: string
          origem?: string
          situacao?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversas_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      conversas_do_prosa: {
        Row: {
          chat_id: string | null
          em: string
          id: number
          links: NonNullable<Json>
          mudou_dados: boolean
          perfil_id: string
          pergunta: string
          resposta: string
          tipo: string
          usou_ia: boolean
        }
        ComputedFields: never
        Insert: {
          chat_id?: string | null
          em?: string
          id?: never
          links?: NonNullable<Json>
          mudou_dados?: boolean
          perfil_id?: string
          pergunta: string
          resposta: string
          tipo?: string
          usou_ia?: boolean
        }
        Update: {
          chat_id?: string | null
          em?: string
          id?: never
          links?: NonNullable<Json>
          mudou_dados?: boolean
          perfil_id?: string
          pergunta?: string
          resposta?: string
          tipo?: string
          usou_ia?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "conversas_do_prosa_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats_do_prosa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversas_do_prosa_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          autor_id: string | null
          cliente_id: string
          detalhe: NonNullable<Json>
          em: string
          id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          cliente_id: string
          detalhe?: NonNullable<Json>
          em?: string
          id?: string
          tipo: string
        }
        Update: {
          autor_id?: string | null
          cliente_id?: string
          detalhe?: NonNullable<Json>
          em?: string
          id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fipe_consultas: {
        Row: {
          consultado_em: string
          resposta: NonNullable<Json>
          url: string
        }
        ComputedFields: never
        Insert: {
          consultado_em?: string
          resposta: NonNullable<Json>
          url: string
        }
        Update: {
          consultado_em?: string
          resposta?: NonNullable<Json>
          url?: string
        }
        Relationships: []
      }
      leituras: {
        Row: {
          cliente_id: string
          conversa_id: string
          criada_em: string
          duvidas: string[]
          erro: string | null
          id: string
          mensagem_sugerida: string | null
          modelo: string
          resposta: Json | null
          resumo: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          conversa_id: string
          criada_em?: string
          duvidas?: string[]
          erro?: string | null
          id?: string
          mensagem_sugerida?: string | null
          modelo: string
          resposta?: Json | null
          resumo?: string | null
        }
        Update: {
          cliente_id?: string
          conversa_id?: string
          criada_em?: string
          duvidas?: string[]
          erro?: string | null
          id?: string
          mensagem_sugerida?: string | null
          modelo?: string
          resposta?: Json | null
          resumo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leituras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leituras_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      marcadores: {
        Row: {
          cor: string
          criado_em: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          cor?: string
          criado_em?: string
          id?: string
          nome: string
        }
        Update: {
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      mensagens: {
        Row: {
          automatica: boolean
          autor_nome: string
          cliente_id: string
          conversa_id: string
          enviada_em: string
          envio: string | null
          envio_erro: string | null
          id: string
          impressao: string
          lado: string | null
          texto: string
          tipo: string
          wamid: string | null
        }
        ComputedFields: never
        Insert: {
          automatica?: boolean
          autor_nome: string
          cliente_id: string
          conversa_id: string
          enviada_em: string
          envio?: string | null
          envio_erro?: string | null
          id?: string
          impressao: string
          lado?: string | null
          texto: string
          tipo?: string
          wamid?: string | null
        }
        Update: {
          automatica?: boolean
          autor_nome?: string
          cliente_id?: string
          conversa_id?: string
          enviada_em?: string
          envio?: string | null
          envio_erro?: string | null
          id?: string
          impressao?: string
          lado?: string | null
          texto?: string
          tipo?: string
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      metas: {
        Row: {
          alvo: number
          atualizada_em: string
          id: string
          mes: string
          perfil_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          alvo: number
          atualizada_em?: string
          id?: string
          mes: string
          perfil_id?: string | null
          tipo?: string
        }
        Update: {
          alvo?: number
          atualizada_em?: string
          id?: string
          mes?: string
          perfil_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "metas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      mudancas: {
        Row: {
          campo: string
          cliente_id: string
          criada_em: string
          decidida_em: string | null
          decidida_por: string | null
          id: string
          leitura_id: string
          motivo: string
          situacao: string
          trecho: string
          valor_anterior: Json | null
          valor_novo: Json | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          cliente_id: string
          criada_em?: string
          decidida_em?: string | null
          decidida_por?: string | null
          id?: string
          leitura_id: string
          motivo?: string
          situacao: string
          trecho?: string
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Update: {
          campo?: string
          cliente_id?: string
          criada_em?: string
          decidida_em?: string | null
          decidida_por?: string | null
          id?: string
          leitura_id?: string
          motivo?: string
          situacao?: string
          trecho?: string
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "mudancas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mudancas_decidida_por_fkey"
            columns: ["decidida_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mudancas_leitura_id_fkey"
            columns: ["leitura_id"]
            isOneToOne: false
            referencedRelation: "leituras"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          ativo: boolean
          criado_em: string
          foto_em: string | null
          genero: string | null
          id: string
          nome: string
          papel: string
          senha_trocada_em: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          foto_em?: string | null
          genero?: string | null
          id: string
          nome: string
          papel: string
          senha_trocada_em?: string | null
          whatsapp?: string | null
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          foto_em?: string | null
          genero?: string | null
          id?: string
          nome?: string
          papel?: string
          senha_trocada_em?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      tabela_precos: {
        Row: {
          adesao: number
          ate_valor: number
          id: string
          mensalidade: number
        }
        ComputedFields: never
        Insert: {
          adesao: number
          ate_valor: number
          id?: string
          mensalidade: number
        }
        Update: {
          adesao?: number
          ate_valor?: number
          id?: string
          mensalidade?: number
        }
        Relationships: []
      }
      tentativas_de_entrada: {
        Row: {
          chave: string
          em: string
          id: number
        }
        ComputedFields: never
        Insert: {
          chave: string
          em?: string
          id?: never
        }
        Update: {
          chave?: string
          em?: string
          id?: never
        }
        Relationships: []
      }
      uso_ia: {
        Row: {
          dia: string
          leituras: number
          perfil_id: string
        }
        ComputedFields: never
        Insert: {
          dia: string
          leituras?: number
          perfil_id: string
        }
        Update: {
          dia?: string
          leituras?: number
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uso_ia_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculos: {
        Row: {
          ano: number | null
          cliente_id: string
          criado_em: string
          id: string
          marca: string | null
          modelo: string
          placa: string | null
        }
        ComputedFields: never
        Insert: {
          ano?: number | null
          cliente_id: string
          criado_em?: string
          id?: string
          marca?: string | null
          modelo: string
          placa?: string | null
        }
        Update: {
          ano?: number | null
          cliente_id?: string
          criado_em?: string
          id?: string
          marca?: string | null
          modelo?: string
          placa?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_eventos: {
        Row: {
          corpo: NonNullable<Json>
          id: string
          recebido_em: string
        }
        ComputedFields: never
        Insert: {
          corpo: NonNullable<Json>
          id?: string
          recebido_em?: string
        }
        Update: {
          corpo?: NonNullable<Json>
          id?: string
          recebido_em?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consumir_cota: { Args: { p_limite: number }; Returns: number }
      consumir_cota_de: {
        Args: { p_limite: number; p_perfil: string }
        Returns: number
      }
      devolver_cota: { Args: Record<PropertyKey, never>; Returns: undefined }
      devolver_cota_de: { Args: { p_perfil: string }; Returns: undefined }
      encerrar_sessoes: { Args: { p_pessoa: string }; Returns: undefined }
      lista_de_clientes: { Args: { p?: Json }; Returns: Json }
      situacao_da_ia: {
        Args: Record<PropertyKey, never>
        Returns: {
          ultima_falha_de_cota: string
          ultimo_sucesso: string
          usadas: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
