import createClient from "openapi-fetch";
import type { paths, components } from "./schema";
export type Models = components["schemas"];
export function plannerClient(baseUrl: string, token?: string) {
  return createClient<paths>({
    baseUrl,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}
export type PlannerClient = ReturnType<typeof plannerClient>;
