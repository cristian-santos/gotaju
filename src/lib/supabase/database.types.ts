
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
            "access_logs": {
                  Row: {
                    "action": string,"created_at": string,"id": number,"ip": unknown,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: never,"ip"?: unknown,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: never,"ip"?: unknown,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"collection_sites": {
                  Row: {
                    "active": boolean,"address": string,"city": string,"id": string,"name": string,"neighborhood": string,"opening_hours": string,"short_name": string,"slug": string,"sort_order": number,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"address": string,"city": string,"id"?: string,"name": string,"neighborhood": string,"opening_hours": string,"short_name": string,"slug": string,"sort_order"?: number,"website"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"address"?: string,"city"?: string,"id"?: string,"name"?: string,"neighborhood"?: string,"opening_hours"?: string,"short_name"?: string,"slug"?: string,"sort_order"?: number,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"donations": {
                  Row: {
                    "created_at": string,"donated_on": string,"id": string,"next_eligible_on": string,"reminder_sent_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"donated_on": string,"id"?: string,"next_eligible_on": string,"reminder_sent_at"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"donated_on"?: string,"id"?: string,"next_eligible_on"?: string,"reminder_sent_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "donations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pledges": {
                  Row: {
                    "created_at": string,"request_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"request_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"request_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pledges_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pledges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "adult_declared_at": string | null,"blood_type": string | null,"city": string | null,"created_at": string,"health_consent_at": string | null,"id": string,"reminder_enabled": boolean,"sex": string | null,"terms_accepted_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adult_declared_at"?: string | null,"blood_type"?: string | null,"city"?: string | null,"created_at"?: string,"health_consent_at"?: string | null,"id": string,"reminder_enabled"?: boolean,"sex"?: string | null,"terms_accepted_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "adult_declared_at"?: string | null,"blood_type"?: string | null,"city"?: string | null,"created_at"?: string,"health_consent_at"?: string | null,"id"?: string,"reminder_enabled"?: boolean,"sex"?: string | null,"terms_accepted_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"reason": string,"request_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"reason": string,"request_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"reason"?: string,"request_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"request_private": {
                  Row: {
                    "authorization_declared_at": string,"notes": string | null,"patient_name": string,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "authorization_declared_at"?: string,"notes"?: string | null,"patient_name": string,"request_id": string
                  }
                  Update: {
                    "authorization_declared_at"?: string,"notes"?: string | null,"patient_name"?: string,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_private_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "requests"
      referencedColumns: ["id"]
    }
                  ]
                },"requests": {
                  Row: {
                    "author_id": string | null,"blood_type": string,"closed_at": string | null,"created_at": string,"deadline": string,"donors_needed": number,"id": string,"pledge_count": number,"report_count": number,"site_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"blood_type": string,"closed_at"?: string | null,"created_at"?: string,"deadline": string,"donors_needed": number,"id"?: string,"pledge_count"?: number,"report_count"?: number,"site_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"blood_type"?: string,"closed_at"?: string | null,"created_at"?: string,"deadline"?: string,"donors_needed"?: number,"id"?: string,"pledge_count"?: number,"report_count"?: number,"site_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "requests_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "requests_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "collection_sites"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "description": string,"key": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string,"value": number
                  }
                  Update: {
                    "description"?: string,"key"?: string,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "anonymize_requests":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"can_interact_with_request":
{ Args: { "p_request": string }; Returns: boolean
                           },
"close_request":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"create_request":
{ Args: { "p_authorization": boolean,"p_blood_type": string,"p_deadline": string,"p_donors_needed": number,"p_notes": string,"p_patient_name": string,"p_site_id": string }; Returns: string
                           },
"expire_requests":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"has_pledged":
{ Args: { "p_request": string }; Returns: boolean
                           },
"impact_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"is_request_author":
{ Args: { "p_request": string }; Returns: boolean
                           },
"my_requests":
{ Args: Record<PropertyKey, never>; Returns: {
              "blood_type": string,"closed_at": string,"created_at": string,"deadline": string,"donors_needed": number,"id": string,"pledge_count": number,"site_id": string,"status": string
            }[]
                           },
"purge_access_logs":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"registration_complete":
{ Args: { "p_user": string }; Returns: boolean
                           },
"require_complete_registration":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"setting":
{ Args: { "p_key": string }; Returns: number
                           },
"today_sergipe":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"update_request":
{ Args: { "p_blood_type": string,"p_deadline": string,"p_donors_needed": number,"p_notes": string,"p_patient_name": string,"p_request_id": string,"p_site_id": string }; Returns: undefined
                           },
"validate_request_data":
{ Args: { "p_blood_type": string,"p_site_id": string }; Returns: undefined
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
            
          }
        }
} as const
