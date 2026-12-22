import { useCallback } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function useApi() {
  const { getToken } = useAuth();
  return useCallback(async (method, path, data) => {
    const token = await getToken();
    const res = await axios({ method, url: `${API}${path}`, data, headers: { Authorization: `Bearer ${token}` } });
    return res.data;
  }, [getToken]);
}

export function errMsg(e) {
  const d = e?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => x.msg?.replace("Value error, ", "")).join("; ");
  return d || e?.message || "Something went wrong";
}

export const fmtNrr = (n) => (n == null ? "—" : `${n >= 0 ? "+" : ""}${n.toFixed(3)}`);

export const toBalls = (o) => {
  const [w, p] = String(o).split(".");
  return (parseInt(w, 10) || 0) * 6 + (p ? parseInt(p[0], 10) || 0 : 0);
};

export const ballsToOvers = (b) => `${Math.floor(b / 6)}.${b % 6}`;

export const defaultOutcome = (winner) => ({
  result: "win", winner, mode: "defend", par: 280, margin: 20, chase_overs: "45.0",
});

export function downloadText(filename, content) {
  const blob = new Blob([content], { type: filename.endsWith(".json") ? "application/json" : "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
