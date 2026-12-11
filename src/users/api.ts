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
