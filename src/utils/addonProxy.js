import { getIdToken } from "firebase/auth";
import { auth } from "../firebase";
import { FUNCTIONS_ORIGIN } from "../firebase";

export async function addonProxyGet(resource, params = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const token = await getIdToken(user);

  const qs = new URLSearchParams({ ...params });
  const url = `${FUNCTIONS_ORIGIN}/addonProxy?${qs.toString()}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Add-on proxy failed (${response.status}): ${body}`);
  }

  return response.json();
}
