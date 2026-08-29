export type ReadingType = "case" | "book_chapter" | "article";
export type ReadingStatus = "unresolved" | "case_found" | "link_found";
export type EventType = "exam" | "deadline" | "appointment" | "other";

// Note: these are `type` aliases, not `interface`s, on purpose. Interfaces
// don't get the implicit index signature that `Record<string, unknown>`
// (used throughout postgrest-js's generic constraints) checks against, so an
// `interface` here silently breaks type inference on every `.insert()` /
// `.update()` call across the app.
export type ParsedReadingItem = {
  due_date: string | null; // ISO date, or null if the syllabus didn't pin one
  type: ReadingType;
  title: string;
  citation: string | null;
  page_range: string | null;
};

type ProfilesRow = {
  id: string;
  email: string;
  display_name: string;
  partner_id: string | null;
  created_at: string;
};

type ClassesRow = {
  id: string;
  owner_id: string;
  name: string;
  professor: string | null;
  term: string | null;
  created_at: string;
};

type SyllabiRow = {
  id: string;
  class_id: string;
  storage_path: string;
  raw_text: string | null;
  parsed_json: ParsedReadingItem[] | null;
  uploaded_at: string;
};

type ReadingAssignmentsRow = {
  id: string;
  class_id: string;
  syllabus_id: string | null;
  due_date: string | null;
  type: ReadingType;
  title: string;
  citation: string | null;
  page_range: string | null;
  resolved_source_url: string | null;
  resolved_text: string | null;
  status: ReadingStatus;
  created_at: string;
};

type DigestsRow = {
  id: string;
  user_id: string;
  reading_assignment_id: string | null;
  content: string;
  ai_feedback: string | null;
  created_at: string;
  updated_at: string;
};

type EventsRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string | null;
  all_day: boolean;
  type: EventType;
  created_at: string;
};

export type HabitsRow = {
  id: string;
  owner_id: string;
  name: string;
  days_of_week: number[];
  archived_at: string | null;
  created_at: string;
};

type HabitCompletionsRow = {
  id: string;
  habit_id: string;
  completed_date: string;
  completed_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfilesRow;
        Insert: Partial<ProfilesRow> & { id: string; email: string };
        Update: Partial<ProfilesRow>;
        Relationships: [];
      };
      classes: {
        Row: ClassesRow;
        Insert: Partial<ClassesRow> & { owner_id: string; name: string };
        Update: Partial<ClassesRow>;
        Relationships: [
          {
            foreignKeyName: "classes_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      syllabi: {
        Row: SyllabiRow;
        Insert: Partial<SyllabiRow> & { class_id: string; storage_path: string };
        Update: Partial<SyllabiRow>;
        Relationships: [
          {
            foreignKeyName: "syllabi_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
        ];
      };
      reading_assignments: {
        Row: ReadingAssignmentsRow;
        Insert: Partial<ReadingAssignmentsRow> & {
          class_id: string;
          type: ReadingType;
          title: string;
        };
        Update: Partial<ReadingAssignmentsRow>;
        Relationships: [
          {
            foreignKeyName: "reading_assignments_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reading_assignments_syllabus_id_fkey";
            columns: ["syllabus_id"];
            isOneToOne: false;
            referencedRelation: "syllabi";
            referencedColumns: ["id"];
          },
        ];
      };
      digests: {
        Row: DigestsRow;
        Insert: Partial<DigestsRow> & { user_id: string; content: string };
        Update: Partial<DigestsRow>;
        Relationships: [
          {
            foreignKeyName: "digests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "digests_reading_assignment_id_fkey";
            columns: ["reading_assignment_id"];
            isOneToOne: false;
            referencedRelation: "reading_assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: EventsRow;
        Insert: Partial<EventsRow> & { owner_id: string; title: string; start_at: string };
        Update: Partial<EventsRow>;
        Relationships: [
          {
            foreignKeyName: "events_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      habits: {
        Row: HabitsRow;
        Insert: Partial<HabitsRow> & { owner_id: string; name: string };
        Update: Partial<HabitsRow>;
        Relationships: [
          {
            foreignKeyName: "habits_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      habit_completions: {
        Row: HabitCompletionsRow;
        Insert: Partial<HabitCompletionsRow> & { habit_id: string; completed_date: string };
        Update: Partial<HabitCompletionsRow>;
        Relationships: [
          {
            foreignKeyName: "habit_completions_habit_id_fkey";
            columns: ["habit_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      reading_type: ReadingType;
      reading_status: ReadingStatus;
      event_type: EventType;
    };
    CompositeTypes: Record<never, never>;
  };
}
