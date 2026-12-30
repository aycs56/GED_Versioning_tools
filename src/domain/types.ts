export type ReleaseRow = {
  a: string;
  b: string;
  c: string;
  d: string;
  e: string;
};

export type PushRecord = {
  uat: string;
  rb: string;
  at: string;
  result: string;
};

export type SitUatRow = {
  alias: string;
  sit: string;
  uat: string;
  wl: boolean;
  incl: boolean;
  uatNo: string;
  rollbackNo?: string;
  p: PushRecord | null;
  scriptEnvs: Record<string, string>;
};

export type EnvMachineRow = {
  /** Missing in legacy documents means included. */
  incl?: boolean;
  bind: number;
  group: string;
  prod: string;
  wl: string;
  vn: string;
  remark: string;
  upload: string;
  sort: number;
  manual: string;
  noRb: boolean;
};

export type EnvTable = {
  name: string;
  url: string;
  wlL: string;
  vnL: string;
  wlS: string;
  vnS: string;
  rows: EnvMachineRow[];
};

export type OutSel = Record<string, { on: boolean; sort: number }>;

export type WikiTpl = {
  executeOn: string;
  deploy: string;
  deployDb: string;
  group: string;
  panel: string;
  header: string;
  row: string;
  wl: string;
};

export type ReleaseTrmJenkins = {
  dev: string;
  sit: string;
  uat?: string;
  uatProbeJob?: string;
  sitProbeJob?: string;
};
export type TrmTicket = {
  id: string; type: 'PRD'|'SIT'; title: string|null; time: string;
  /** Created tickets keep their own suffix. Null denotes a manually written full title. */
  autoTitleSuffix?: string|null;
  farms: string[]; key: string; pendingLinks: string[];
};
export type TrmComposer = { mode: 'V'|'W'; titleSuffix?: string; sources: (string|null)[]; tickets: TrmTicket[] };
export type TrmTemplate = Pick<TrmComposer, 'mode'|'titleSuffix'|'sources'> & {
  tickets: Pick<TrmTicket, 'type'|'title'|'autoTitleSuffix'|'time'|'farms'>[];
  outSel: OutSel;
};

export type GedDocument = {
  schemaVersion: number;
  fileName: string;
  jiraSrc: string;
  tcgTickets?: string;
  trmTickets?: string;
  trmComposer?: TrmComposer;
  releaseTrmJenkins?: ReleaseTrmJenkins;
  rt: ReleaseRow[];
  su: SitUatRow[];
  envs: EnvTable[];
  outSel: OutSel;
  colWidths: Record<string, Record<string, number>>;
  tplApprove: string;
  tplDev: string;
  tplMarkSu?: string;
  wikiTpl: WikiTpl;
  charLimit: number;
  bakKeep: number;
};

export type GapItem = { i: number; kind: string; t: string };
export type GapResult = { block: GapItem[]; warn: GapItem[]; total: number };
