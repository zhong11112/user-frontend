export interface UserSummary {
  id: number;
  login: string;
  displayName: string;
  isAdmin: boolean;
  isActive: boolean;
}

export async function listUsers(): Promise<UserSummary[]> {
  const response = await fetch("/user-directory-api/v1/users", {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return response.json();
}
