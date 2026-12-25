export type Task = {
  brief?: {
    goal: string;
    proof: string;
    probe: string;
    question: string;
    example?: string;
  };
  person: string;
  role: string;
  message: string;
  since: string;
  changed: string;
  scope: string;
  tool: string;
  field: string;
  initial: string;
  options: string[];
  target: string;
  alternative?: string;
  evidence: string;
  check: string;
  failure: string;
  success: string;
  cause: string;
  lesson: string;
  mistake: string;
  term: string;
  definition: string;
  requires?: number[];
  key?: string;
  office?: 1 | 2;
};
export type Day = {
  id: number;
  title: string;
  goal: string;
  news: string;
  tasks: Task[];
  code?: {
    starter: string;
    files: Record<string, string>;
    input?: string;
    solution: string;
    cases: {
      files: Record<string, string>;
      input?: string;
      expected: string;
    }[];
  };
};
