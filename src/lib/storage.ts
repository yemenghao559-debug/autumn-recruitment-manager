import { JOB_STATUSES, SCHEDULE_TYPES, type AppData, type Job, type JobPrep, type JobStatus, type PrepModule, type PrepQA, type Priority, type ScheduleItem } from "../types";

export const STORAGE_KEY = "autumn-recruitment-app-data";
export const APP_DATA_VERSION = "0.3.0";

export const createEmptyPrep = (): JobPrep => ({
  generalQuestions: [],
  projectPrep: [],
  businessCases: [],
  reverseQuestions: [],
});

export const getDefaultAppData = (): AppData => ({
  version: APP_DATA_VERSION,
  jobs: [],
  schedules: [],
  generalPrep: [],
  materials: [],
  resumes: [],
  settings: { theme: "light" },
});

const PREP_MODULES: PrepModule[] = ["generalQuestions", "projectPrep", "businessCases", "reverseQuestions"];
const PREP_SOURCES: PrepQA["source"][] = ["manual", "json_import", "general_prep", "material", "resume"];
const PREP_SOURCE_TYPES: NonNullable<PrepQA["sourceRef"]>["type"][] = ["generalPrep", "material", "resume", ""];

const normalizePrepQA = (value: Partial<PrepQA>, module: PrepModule, job: Job): PrepQA => {
  const sourceRef = value.sourceRef && typeof value.sourceRef.id === "string" && PREP_SOURCE_TYPES.includes(value.sourceRef.type)
    ? { type: value.sourceRef.type, id: value.sourceRef.id }
    : undefined;
  return {
    id: typeof value.id === "string" && value.id ? value.id : createId("prep"),
    module: PREP_MODULES.includes(value.module as PrepModule) ? value.module as PrepModule : module,
    projectName: typeof value.projectName === "string" && value.projectName ? value.projectName : undefined,
    question: typeof value.question === "string" ? value.question : "",
    answer: typeof value.answer === "string" ? value.answer : "",
    tags: Array.isArray(value.tags) ? value.tags.filter((tag): tag is string => typeof tag === "string") : [],
    status: value.status === "done" || value.status === "needs_update" || value.status === "draft" ? value.status : "draft",
    source: PREP_SOURCES.includes(value.source as PrepQA["source"]) ? value.source as PrepQA["source"] : "manual",
    sourceRef,
    isSavedToMaterialLibrary: value.isSavedToMaterialLibrary === true,
    isSavedToGeneralPrep: value.isSavedToGeneralPrep === true,
    aiSuggestions: Array.isArray(value.aiSuggestions) ? value.aiSuggestions.filter((item): item is string => typeof item === "string") : undefined,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : job.createdAt,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : job.updatedAt,
  };
};

const normalizeJob = (job: Job): Job => {
  const prep = job.prep ?? createEmptyPrep();
  return ({
  ...job,
  applicationUrl: job.applicationUrl ?? "",
  jd: job.jd ?? {},
  prep: {
    generalQuestions: Array.isArray(prep.generalQuestions) ? prep.generalQuestions.map((item) => normalizePrepQA(item, "generalQuestions", job)) : [],
    projectPrep: Array.isArray(prep.projectPrep) ? prep.projectPrep.map((item) => normalizePrepQA(item, "projectPrep", job)) : [],
    businessCases: Array.isArray(prep.businessCases) ? prep.businessCases.map((item) => normalizePrepQA(item, "businessCases", job)) : [],
    reverseQuestions: Array.isArray(prep.reverseQuestions) ? prep.reverseQuestions.map((item) => normalizePrepQA(item, "reverseQuestions", job)) : [],
  },
  prepProjectGroups: Array.isArray(job.prepProjectGroups) ? job.prepProjectGroups : [],
  timeline: Array.isArray(job.timeline) ? job.timeline : [],
  });
};

const normalizeSchedule = (schedule: ScheduleItem): ScheduleItem => ({
  ...schedule,
  jobIds: Array.isArray(schedule.jobIds) ? schedule.jobIds : [],
  displayTime: schedule.startTime || schedule.deadline || undefined,
});

export function getAppData(): AppData {
  if (typeof window === "undefined") return getDefaultAppData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAppData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return normalizeAppData(parsed);
  } catch {
    return getDefaultAppData();
  }
}

export function normalizeAppData(parsed: Partial<AppData>): AppData {
  return {
    version: APP_DATA_VERSION,
    exportedAt: parsed.exportedAt,
    jobs: Array.isArray(parsed.jobs) ? parsed.jobs.map((job) => normalizeJob(job)) : [],
    schedules: Array.isArray(parsed.schedules) ? parsed.schedules.map((schedule) => normalizeSchedule(schedule)) : [],
    generalPrep: Array.isArray(parsed.generalPrep) ? parsed.generalPrep : [],
    materials: Array.isArray(parsed.materials) ? parsed.materials : [],
    resumes: Array.isArray(parsed.resumes) ? parsed.resumes.map((resume) => ({ ...resume, relatedJobIds: Array.isArray(resume.relatedJobIds) ? resume.relatedJobIds : [] })) : [],
    settings: { theme: "light", ...(parsed.settings ?? {}) },
  };
}

export function saveAppData(data: AppData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function createId(prefix = "item"): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function getNowISOString(): string {
  return new Date().toISOString();
}

export function updateJobStatus(job: Job, status: JobStatus, now = getNowISOString()): Job {
  if (status === job.status) return job;
  return {
    ...job,
    status,
    lastStatusUpdatedAt: now,
    updatedAt: now,
    timeline: [{
      id: createId("timeline"),
      type: "status_change",
      title: `状态更新：${job.status} → ${status}`,
      date: now,
      note: "",
    }, ...(job.timeline ?? [])],
  };
}

export function calculateAppliedDays(appliedDate?: string): number | null {
  if (!appliedDate) return null;
  const start = new Date(`${appliedDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.floor((today.getTime() - start.getTime()) / 86_400_000));
}

export function getScheduleDisplayTime(schedule: ScheduleItem): string {
  const value = getScheduleTimeValue(schedule);
  if (!value) return "时间待定";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: value.includes("T") ? "2-digit" : undefined,
    minute: value.includes("T") ? "2-digit" : undefined,
  }).format(date);
}

export function getScheduleTimeValue(schedule: ScheduleItem): string | undefined {
  return schedule.startTime || schedule.deadline || undefined;
}

export function getSchedulePriority(schedule: ScheduleItem, jobs: Job[] = []): Priority {
  const related = jobs.filter((job) => schedule.jobIds?.includes(job.id));
  if (related.length > 0) {
    return related.sort((a, b) => getPriorityRank(a.priority) - getPriorityRank(b.priority))[0]?.priority ?? "";
  }
  return schedule.priority ?? "";
}

export function getPriorityRank(priority?: Priority): number {
  return priority === "A" ? 0 : priority === "B" ? 1 : priority === "C" ? 2 : 3;
}

export function isValidAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<AppData>;
  return typeof data.version === "string"
    && data.version.trim().length > 0
    && Array.isArray(data.jobs)
    && data.jobs.every((job) => !!job && typeof job === "object" && typeof job.id === "string" && typeof job.company === "string" && typeof job.position === "string" && JOB_STATUSES.includes(job.status))
    && Array.isArray(data.schedules)
    && data.schedules.every((item) => !!item && typeof item === "object" && typeof item.id === "string" && typeof item.title === "string" && SCHEDULE_TYPES.includes(item.type));
}
