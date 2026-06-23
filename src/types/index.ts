export const JOB_STATUSES = [
  "待投递",
  "已投递",
  "笔试/测评",
  "一面",
  "二面",
  "三面/终面",
  "HR 面",
  "OC",
  "Offer",
  "已入池",
  "已挂/感谢信",
  "已放弃",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const SCHEDULE_TYPES = ["笔试", "测评", "面试", "准备任务", "投递任务", "其他"] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];
export type Priority = "A" | "B" | "C" | "";
export type PrepModule = "generalQuestions" | "projectPrep" | "businessCases" | "reverseQuestions";

export type AppData = {
  version: string;
  exportedAt?: string;
  jobs: Job[];
  schedules: ScheduleItem[];
  generalPrep: GeneralPrepItem[];
  materials: MaterialItem[];
  resumes: ResumeItem[];
  settings: AppSettings;
};

export type GeneralPrepItem = {
  id: string;
  title: string;
  category: string;
  question?: string;
  answer?: string;
  content?: string;
  tags?: string[];
  source?: "manual" | "job_prep" | "json_import";
  sourceRef?: { type: string; id: string };
  createdAt: string;
  updatedAt: string;
};

export type MaterialItem = {
  id: string;
  title: string;
  category: string;
  content: string;
  tags?: string[];
  relatedCompany?: string;
  relatedProject?: string;
  source?: "manual" | "job_prep" | "json_import";
  sourceRef?: { type: string; id: string };
  createdAt: string;
  updatedAt: string;
};

export type ResumeItem = {
  id: string;
  name: string;
  direction?: string;
  content?: string;
  fileName?: string;
  fileData?: string;
  relatedJobIds?: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type Job = {
  id: string;
  company: string;
  position: string;
  status: JobStatus;
  applicationUrl: string;
  jd: {
    text?: string;
    url?: string;
    summary?: string;
    images?: string[];
    placeholder?: string;
  };
  jdAnalysis?: {
    status: "empty" | "draft" | "done";
    content?: string;
    aiGenerated?: string;
    suggestions?: string[];
  };
  appliedDate?: string;
  priority?: Priority;
  priorityNote?: string;
  lastStatusUpdatedAt?: string;
  prep: JobPrep;
  prepProjectGroups?: string[];
  interviews?: InterviewRecord[];
  timeline: TimelineItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type InterviewRecord = {
  id: string;
  round?: string;
  date?: string;
  summary?: string;
  result?: string;
};

export type JobPrep = {
  generalQuestions: PrepQA[];
  projectPrep: PrepQA[];
  businessCases: PrepQA[];
  reverseQuestions: PrepQA[];
};

export type PrepQA = {
  id: string;
  module: PrepModule;
  projectName?: string;
  question: string;
  answer: string;
  tags?: string[];
  status: "draft" | "done" | "needs_update";
  source: "manual" | "json_import" | "general_prep" | "material" | "resume";
  sourceRef?: {
    type: "generalPrep" | "material" | "resume" | "";
    id: string;
  };
  isSavedToMaterialLibrary?: boolean;
  isSavedToGeneralPrep?: boolean;
  aiSuggestions?: string[];
  createdAt: string;
  updatedAt: string;
};

export type TimelineItem = {
  id: string;
  date: string;
  type: string;
  title: string;
  note?: string;
};

export type ScheduleItem = {
  id: string;
  type: ScheduleType;
  title: string;
  company?: string;
  jobIds?: string[];
  priority?: Priority;
  startTime?: string;
  deadline?: string;
  displayTime?: string;
  locationOrUrl?: string;
  status: "未完成" | "已完成" | "已取消";
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type AppSettings = {
  theme?: string;
};
