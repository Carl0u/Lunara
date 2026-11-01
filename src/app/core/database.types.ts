
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "auditoria": {
                  Row: {
                    "accion": Database["public"]['Enums']["auditoria_accion"],"clinica_id": string,"detalle": Json | null,"id": number,"paciente_id": string | null,"registrado_en": string,"registro_id": string | null,"tabla": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": Database["public"]['Enums']["auditoria_accion"],"clinica_id": string,"detalle"?: Json | null,"id"?: never,"paciente_id"?: string | null,"registrado_en"?: string,"registro_id"?: string | null,"tabla": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: Database["public"]['Enums']["auditoria_accion"],"clinica_id"?: string,"detalle"?: Json | null,"id"?: never,"paciente_id"?: string | null,"registrado_en"?: string,"registro_id"?: string | null,"tabla"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_paciente_id_fkey"
      columns: ["paciente_id"]
isOneToOne: false
      referencedRelation: "paciente"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    }
                  ]
                },"clinica": {
                  Row: {
                    "ciudad": string | null,"creado_en": string,"direccion": string | null,"encabezado_linea_1": string | null,"encabezado_linea_2": string | null,"id": string,"logo_ruta": string | null,"nombre_comercial": string,"pausa_fin": string | null,"pausa_inicio": string | null,"telefono": string | null,"ultimo_numero_historia": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ciudad"?: string | null,"creado_en"?: string,"direccion"?: string | null,"encabezado_linea_1"?: string | null,"encabezado_linea_2"?: string | null,"id"?: string,"logo_ruta"?: string | null,"nombre_comercial": string,"pausa_fin"?: string | null,"pausa_inicio"?: string | null,"telefono"?: string | null,"ultimo_numero_historia"?: number
                  }
                  Update: {
                    "ciudad"?: string | null,"creado_en"?: string,"direccion"?: string | null,"encabezado_linea_1"?: string | null,"encabezado_linea_2"?: string | null,"id"?: string,"logo_ruta"?: string | null,"nombre_comercial"?: string,"pausa_fin"?: string | null,"pausa_inicio"?: string | null,"telefono"?: string | null,"ultimo_numero_historia"?: number
                  }
                  Relationships: [
                    
                  ]
                },"firma": {
                  Row: {
                    "antecedentes": Json | null,"clinica_id": string,"firmado_en": string,"id": string,"paciente_id": string,"registrado_por": string | null,"ruta": string,"tipo": Database["public"]['Enums']["firma_tipo"]
                  }
                  ComputedFields: never
                  Insert: {
                    "antecedentes"?: Json | null,"clinica_id"?: string,"firmado_en"?: string,"id"?: string,"paciente_id": string,"registrado_por"?: string | null,"ruta": string,"tipo": Database["public"]['Enums']["firma_tipo"]
                  }
                  Update: {
                    "antecedentes"?: Json | null,"clinica_id"?: string,"firmado_en"?: string,"id"?: string,"paciente_id"?: string,"registrado_por"?: string | null,"ruta"?: string,"tipo"?: Database["public"]['Enums']["firma_tipo"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "firma_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "firma_paciente_id_fkey"
      columns: ["paciente_id"]
isOneToOne: false
      referencedRelation: "paciente"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "firma_registrado_por_fkey"
      columns: ["registrado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    }
                  ]
                },"historia_clinica": {
                  Row: {
                    "actualizado_en": string | null,"actualizado_por": string | null,"alergias": boolean | null,"alergias_detalle": string | null,"antecedentes_familiares": string | null,"atm": string | null,"calculo": number | null,"carrillos": string | null,"clinica_id": string,"creado_en": string,"creado_por": string | null,"diabetes": boolean | null,"embarazada": boolean | null,"enfermedad_actual": string | null,"enfermedad_importante": boolean | null,"enfermedad_importante_detalle": string | null,"enfermedad_periodontal": Database["public"]['Enums']["enfermedad_periodontal"] | null,"enfermedades_cardiacas": boolean | null,"enfermedades_cardiacas_detalle": string | null,"epilepsia": boolean | null,"examen_observaciones": string | null,"fecha_apertura": string,"fluorosis": string | null,"ganglios": string | null,"gingivitis": number | null,"glandulas_salivales": string | null,"hepatitis": boolean | null,"hipertension": boolean | null,"id": string,"labios": string | null,"lengua": string | null,"mala_oclusion": string | null,"maxilar_inferior": string | null,"maxilar_superior": string | null,"mejillas": string | null,"motivo_consulta": string | null,"paciente_id": string,"paladar": string | null,"piso": string | null,"placa": number | null,"problemas_cicatrizacion": boolean | null,"signos_vitales": string | null,"total_dientes": number | null,"trastornos_gastrointestinales": boolean | null,"tratamiento_medico": boolean | null,"tratamiento_medico_detalle": string | null,"vih_sida": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string | null,"actualizado_por"?: string | null,"alergias"?: boolean | null,"alergias_detalle"?: string | null,"antecedentes_familiares"?: string | null,"atm"?: string | null,"calculo"?: number | null,"carrillos"?: string | null,"clinica_id"?: string,"creado_en"?: string,"creado_por"?: string | null,"diabetes"?: boolean | null,"embarazada"?: boolean | null,"enfermedad_actual"?: string | null,"enfermedad_importante"?: boolean | null,"enfermedad_importante_detalle"?: string | null,"enfermedad_periodontal"?: Database["public"]['Enums']["enfermedad_periodontal"] | null,"enfermedades_cardiacas"?: boolean | null,"enfermedades_cardiacas_detalle"?: string | null,"epilepsia"?: boolean | null,"examen_observaciones"?: string | null,"fecha_apertura"?: string,"fluorosis"?: string | null,"ganglios"?: string | null,"gingivitis"?: number | null,"glandulas_salivales"?: string | null,"hepatitis"?: boolean | null,"hipertension"?: boolean | null,"id"?: string,"labios"?: string | null,"lengua"?: string | null,"mala_oclusion"?: string | null,"maxilar_inferior"?: string | null,"maxilar_superior"?: string | null,"mejillas"?: string | null,"motivo_consulta"?: string | null,"paciente_id": string,"paladar"?: string | null,"piso"?: string | null,"placa"?: number | null,"problemas_cicatrizacion"?: boolean | null,"signos_vitales"?: string | null,"total_dientes"?: number | null,"trastornos_gastrointestinales"?: boolean | null,"tratamiento_medico"?: boolean | null,"tratamiento_medico_detalle"?: string | null,"vih_sida"?: boolean | null
                  }
                  Update: {
                    "actualizado_en"?: string | null,"actualizado_por"?: string | null,"alergias"?: boolean | null,"alergias_detalle"?: string | null,"antecedentes_familiares"?: string | null,"atm"?: string | null,"calculo"?: number | null,"carrillos"?: string | null,"clinica_id"?: string,"creado_en"?: string,"creado_por"?: string | null,"diabetes"?: boolean | null,"embarazada"?: boolean | null,"enfermedad_actual"?: string | null,"enfermedad_importante"?: boolean | null,"enfermedad_importante_detalle"?: string | null,"enfermedad_periodontal"?: Database["public"]['Enums']["enfermedad_periodontal"] | null,"enfermedades_cardiacas"?: boolean | null,"enfermedades_cardiacas_detalle"?: string | null,"epilepsia"?: boolean | null,"examen_observaciones"?: string | null,"fecha_apertura"?: string,"fluorosis"?: string | null,"ganglios"?: string | null,"gingivitis"?: number | null,"glandulas_salivales"?: string | null,"hepatitis"?: boolean | null,"hipertension"?: boolean | null,"id"?: string,"labios"?: string | null,"lengua"?: string | null,"mala_oclusion"?: string | null,"maxilar_inferior"?: string | null,"maxilar_superior"?: string | null,"mejillas"?: string | null,"motivo_consulta"?: string | null,"paciente_id"?: string,"paladar"?: string | null,"piso"?: string | null,"placa"?: number | null,"problemas_cicatrizacion"?: boolean | null,"signos_vitales"?: string | null,"total_dientes"?: number | null,"trastornos_gastrointestinales"?: boolean | null,"tratamiento_medico"?: boolean | null,"tratamiento_medico_detalle"?: string | null,"vih_sida"?: boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "historia_clinica_actualizado_por_fkey"
      columns: ["actualizado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "historia_clinica_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "historia_clinica_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "historia_clinica_paciente_id_fkey"
      columns: ["paciente_id"]
isOneToOne: true
      referencedRelation: "paciente"
      referencedColumns: ["id"]
    }
                  ]
                },"horario_atencion": {
                  Row: {
                    "abre": string,"cierra": string,"clinica_id": string,"dia_semana": number
                  }
                  ComputedFields: never
                  Insert: {
                    "abre": string,"cierra": string,"clinica_id": string,"dia_semana": number
                  }
                  Update: {
                    "abre"?: string,"cierra"?: string,"clinica_id"?: string,"dia_semana"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "horario_atencion_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    }
                  ]
                },"odontograma_registro": {
                  Row: {
                    "anula_a": string | null,"cara": Database["public"]['Enums']["diente_cara"] | null,"clinica_id": string,"diente": number,"diente_hasta": number | null,"estado": Database["public"]['Enums']["odontograma_estado"] | null,"id": string,"paciente_id": string,"registrado_en": string,"registrado_por": string | null,"simbolo": Database["public"]['Enums']["odontograma_simbolo"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anula_a"?: string | null,"cara"?: Database["public"]['Enums']["diente_cara"] | null,"clinica_id"?: string,"diente": number,"diente_hasta"?: number | null,"estado"?: Database["public"]['Enums']["odontograma_estado"] | null,"id"?: string,"paciente_id": string,"registrado_en"?: string,"registrado_por"?: string | null,"simbolo"?: Database["public"]['Enums']["odontograma_simbolo"] | null
                  }
                  Update: {
                    "anula_a"?: string | null,"cara"?: Database["public"]['Enums']["diente_cara"] | null,"clinica_id"?: string,"diente"?: number,"diente_hasta"?: number | null,"estado"?: Database["public"]['Enums']["odontograma_estado"] | null,"id"?: string,"paciente_id"?: string,"registrado_en"?: string,"registrado_por"?: string | null,"simbolo"?: Database["public"]['Enums']["odontograma_simbolo"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "odontograma_registro_anula_a_fkey"
      columns: ["anula_a"]
isOneToOne: false
      referencedRelation: "odontograma_registro"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "odontograma_registro_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "odontograma_registro_paciente_id_fkey"
      columns: ["paciente_id"]
isOneToOne: false
      referencedRelation: "paciente"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "odontograma_registro_registrado_por_fkey"
      columns: ["registrado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    }
                  ]
                },"paciente": {
                  Row: {
                    "activo": boolean,"actualizado_en": string | null,"actualizado_por": string | null,"apellidos": string,"busqueda": string | null,"canal_llegada": Database["public"]['Enums']["canal_llegada"] | null,"celular": string,"clinica_id": string,"correo": string | null,"creado_en": string,"creado_por": string | null,"fecha_nacimiento": string,"id": string,"nombres": string,"numero_documento": string | null,"numero_historia": number,"profesion": string | null,"tipo_documento": Database["public"]['Enums']["tipo_documento"]
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"actualizado_en"?: string | null,"actualizado_por"?: string | null,"apellidos": string,"busqueda"?: never,"canal_llegada"?: Database["public"]['Enums']["canal_llegada"] | null,"celular": string,"clinica_id"?: string,"correo"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"fecha_nacimiento": string,"id"?: string,"nombres": string,"numero_documento"?: string | null,"numero_historia"?: number,"profesion"?: string | null,"tipo_documento": Database["public"]['Enums']["tipo_documento"]
                  }
                  Update: {
                    "activo"?: boolean,"actualizado_en"?: string | null,"actualizado_por"?: string | null,"apellidos"?: string,"busqueda"?: never,"canal_llegada"?: Database["public"]['Enums']["canal_llegada"] | null,"celular"?: string,"clinica_id"?: string,"correo"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"fecha_nacimiento"?: string,"id"?: string,"nombres"?: string,"numero_documento"?: string | null,"numero_historia"?: number,"profesion"?: string | null,"tipo_documento"?: Database["public"]['Enums']["tipo_documento"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "paciente_actualizado_por_fkey"
      columns: ["actualizado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "paciente_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "paciente_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "usuario"
      referencedColumns: ["id"]
    }
                  ]
                },"servicio": {
                  Row: {
                    "activo": boolean,"clinica_id": string,"creado_en": string,"id": string,"nombre": string,"orden": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"clinica_id"?: string,"creado_en"?: string,"id"?: string,"nombre": string,"orden"?: number
                  }
                  Update: {
                    "activo"?: boolean,"clinica_id"?: string,"creado_en"?: string,"id"?: string,"nombre"?: string,"orden"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "servicio_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    }
                  ]
                },"usuario": {
                  Row: {
                    "activo": boolean,"clinica_id": string,"creado_en": string,"debe_cambiar_contrasena": boolean,"es_propietaria": boolean,"id": string,"nombre": string,"nombre_usuario": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"clinica_id": string,"creado_en"?: string,"debe_cambiar_contrasena"?: boolean,"es_propietaria"?: boolean,"id": string,"nombre": string,"nombre_usuario": string
                  }
                  Update: {
                    "activo"?: boolean,"clinica_id"?: string,"creado_en"?: string,"debe_cambiar_contrasena"?: boolean,"es_propietaria"?: boolean,"id"?: string,"nombre"?: string,"nombre_usuario"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "usuario_clinica_id_fkey"
      columns: ["clinica_id"]
isOneToOne: false
      referencedRelation: "clinica"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "guardar_horario":
{ Args: { "p_dias": Json,"p_pausa_fin"?: string,"p_pausa_inicio"?: string }; Returns: undefined
                           },
"registrar_apertura":
{ Args: { "p_paciente": string }; Returns: undefined
                           },
"usuaria_cambiar_estado":
{ Args: { "p_activo": boolean,"p_actor": string,"p_usuaria": string }; Returns: undefined
                           },
"usuaria_contrasena_cambiada":
{ Args: { "p_actor": string }; Returns: undefined
                           },
"usuaria_crear":
{ Args: { "p_actor": string,"p_id": string,"p_nombre": string,"p_nombre_usuario": string }; Returns: undefined
                           },
"usuaria_renombrar":
{ Args: { "p_actor": string,"p_nombre": string }; Returns: undefined
                           },
"usuaria_restablecer":
{ Args: { "p_actor": string,"p_usuaria": string }; Returns: undefined
                           }
          }
          Enums: {
            "auditoria_accion": "crear"|"editar"|"firmar"|"marcar"|"anular"|"abrir"|"desactivar"|"reactivar"|"restablecer"|"cambiar_contrasena","canal_llegada": "whatsapp"|"llamada"|"instagram"|"agenda_online"|"referido","diente_cara": "vestibular"|"lingual"|"mesial"|"distal"|"oclusal","enfermedad_periodontal": "leve"|"moderada"|"severa","firma_tipo": "declaracion","odontograma_estado": "por_hacer"|"realizado","odontograma_simbolo": "caries"|"obturado"|"sellante_necesario"|"sellante_realizado"|"extraccion_indicada"|"perdida_caries"|"perdida_otra_causa"|"endodoncia"|"corona"|"protesis_fija"|"protesis_removible"|"protesis_total","tipo_documento": "cedula"|"pasaporte"|"sin_documento"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "auditoria_accion": ["crear", "editar", "firmar", "marcar", "anular", "abrir", "desactivar", "reactivar", "restablecer", "cambiar_contrasena"],"canal_llegada": ["whatsapp", "llamada", "instagram", "agenda_online", "referido"],"diente_cara": ["vestibular", "lingual", "mesial", "distal", "oclusal"],"enfermedad_periodontal": ["leve", "moderada", "severa"],"firma_tipo": ["declaracion"],"odontograma_estado": ["por_hacer", "realizado"],"odontograma_simbolo": ["caries", "obturado", "sellante_necesario", "sellante_realizado", "extraccion_indicada", "perdida_caries", "perdida_otra_causa", "endodoncia", "corona", "protesis_fija", "protesis_removible", "protesis_total"],"tipo_documento": ["cedula", "pasaporte", "sin_documento"]
          }
        }
} as const
