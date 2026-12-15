export interface UserSummary {
  id: number;
  login: string;
  displayName: string;
  isAdmin: boolean;
  isActive: boolean;
}

export async function listUsers(name: string, signal: AbortSignal): Promise<UserSummary[]> {
  const query = name ? `?${new URLSearchParams({ name })}` : "";
  const response = await fetch(`/user-directory-api/v1/users${query}`, {
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return response.json();
}

export interface ExcelAnalysisResult {
  analysis: string;
  sheetCount: number;
  sheetsAnalyzed: number;
  limited: boolean;
  outputLimited: boolean;
}

export async function analyzeExcel(file: File, question: string, signal: AbortSignal): Promise<ExcelAnalysisResult> {
  const data = new FormData();
  data.set("file", file);
  data.set("question", question);

  const response = await fetch("/user-directory-api/v1/excel-analysis", {
    method: "POST",
    headers: { Accept: "application/json, application/problem+json" },
    body: data,
    signal,
  }).catch((cause) => {
    if (signal.aborted) throw cause;
    throw new Error("无法连接分析服务，请稍后重试。");
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.title || "分析失败，请稍后重试。");
  }

  return response.json();
}
