import { apiClient } from "@/lib/api-client";

export async function createBranchSupplySnapshot(
  token: string,
): Promise<{ message?: string }> {
  return apiClient.post<{ message?: string }>("/branch/supply", undefined, {
    token,
  });
}
