import { getData, patchData, postData, type ApiEnvelope } from "./http";

export type RosterStatus = "DRAFT" | "GENERATED" | "PUBLISHED" | "ARCHIVED";
export type ConflictSeverity = "INFO" | "WARNING" | "ERROR";
export interface RosterSummary { id: string; year: number; month: number; version: number; status: RosterStatus; generatedAt: string | null; publishedAt: string | null; entryCount: number; conflictCount: number }
export interface RosterEntry { id: string; assignmentId: string; date: string; status: "SCHEDULED" | "CANCELLED"; source: "GENERATED" | "MANUAL"; notes: string | null; assignment: { employeeId: string; brandId: string; processId: string; employee: { id: string; firstName: string; lastName: string; employeeCode: string; podId?: string | null; pod?: { id: string; name: string } | null }; brand: { id: string; name: string }; process: { id: string; name: string } } }
export interface RosterConflict { id: string; rosterId: string; employeeId: string | null; assignmentId: string | null; date: string | null; code: string; message: string; severity: ConflictSeverity; isResolved: boolean; employee?: { firstName: string; lastName: string } | null }
export interface RosterDetail extends RosterSummary { entries: RosterEntry[]; conflicts: RosterConflict[] }
export interface RosterListResponse extends ApiEnvelope<RosterSummary[]> { page: number; pageSize: number }

export const rosterApi = {
  list: (params: Record<string, string | number | undefined>) => getData<RosterSummary[]>("/rosters", params),
  get: (id: string) => getData<RosterDetail>(`/rosters/${id}`),
  calendar: (id: string) => getData<{ date: string; entries: { employee: RosterEntry["assignment"]["employee"]; brand: RosterEntry["assignment"]["brand"]; process: RosterEntry["assignment"]["process"]; assignmentId: string; status: string; source: string }[] }[]>(`/rosters/${id}/calendar`),
  generate: (year: number, month: number) => postData<RosterDetail & { solverStatus?: string }>("/rosters/generate", { year, month }),
  publish: (id: string) => postData<RosterDetail>(`/rosters/${id}/publish`),
  archive: (id: string) => postData<RosterDetail>(`/rosters/${id}/archive`),
  repair: (id: string) => postData<{ roster: RosterSummary; conflicts: RosterConflict[]; repairedEntries: number; preservedManualEntries: number }>(`/rosters/${id}/repair`),
  detect: (id: string) => postData<RosterConflict[]>(`/rosters/${id}/conflicts/detect`),
  conflicts: (id: string, params?: { severity?: ConflictSeverity; isResolved?: boolean; code?: string }) => getData<RosterConflict[]>(`/rosters/${id}/conflicts`, { ...params, isResolved: params?.isResolved }),
  resolve: (rosterId: string, conflictId: string) => patchData<RosterConflict>(`/rosters/${rosterId}/conflicts/${conflictId}/resolve`),
  editEntry: (rosterId: string, entryId: string, body: { assignmentId?: string; date?: string; notes?: string | null; status?: "SCHEDULED" | "CANCELLED" }) => patchData<RosterEntry>(`/rosters/${rosterId}/entries/${entryId}`, body),
  employeeView: (id: string, employeeId: string) => getData<unknown>(`/rosters/${id}/employees/${employeeId}`),
  podView: (id: string, podId: string) => getData<unknown>(`/rosters/${id}/pods/${podId}`),
  brandView: (id: string, brandId: string) => getData<unknown>(`/rosters/${id}/brands/${brandId}`),
  processView: (id: string, processId: string) => getData<unknown>(`/rosters/${id}/processes/${processId}`),
};
