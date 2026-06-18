export type MomentBranding = {
  adminLogoUrl: string;
  displayName: string;
  faviconUrl: string;
  footerText: string;
  supportEmail: string;
  themeColor: string;
  userLogoUrl: string;
};

export type MomentRuntimeBrandConfig = Partial<MomentBranding> & {
  name?: string;
};

export type MomentAdminRuntimeConfig = {
  agentServerUrl?: string;
  apiBaseUrl?: string;
  adminAccessToken?: string;
  brand?: MomentRuntimeBrandConfig;
};

declare global {
  interface Window {
    __MOMENT_CONFIG__?: MomentAdminRuntimeConfig;
    __APP_CONFIG__?: MomentAdminRuntimeConfig;
  }
}

const adminTokenKey = "moment.admin.accessToken";
const adminRealtimeCursorPrefix = "moment.admin.realtime.lastOutboxId.";

export function apiBaseUrl(): string {
  const configured = runtimeConfig().apiBaseUrl?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return window.location.origin;
}

export function agentServerUrl(): string {
  const config = runtimeConfig();
  const configured = config.agentServerUrl?.trim() || config.apiBaseUrl?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if ((window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") && window.location.port === "3301") {
    return `${window.location.protocol}//${window.location.hostname}:28080`;
  }
  return window.location.origin;
}

export function adminAccessToken(): string {
  return localStorage.getItem(adminTokenKey) || runtimeConfig().adminAccessToken?.trim() || "";
}

export function adminRealtimeUrl(): string {
  const url = new URL("/v1/admin/realtime", apiBaseUrl());
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const token = adminAccessToken();
  if (token) {
    url.searchParams.set("token", token);
  }
  return url.toString();
}

export function adminRealtimeCursor(): bigint {
  const raw = localStorage.getItem(adminRealtimeCursorKey(adminAccessToken()))?.trim();
  if (!raw) {
    return 0n;
  }
  try {
    const value = BigInt(raw);
    return value > 0n ? value : 0n;
  } catch {
    return 0n;
  }
}

export function storeAdminRealtimeCursor(cursor: bigint): void {
  const key = adminRealtimeCursorKey(adminAccessToken());
  if (cursor > 0n) {
    localStorage.setItem(key, cursor.toString());
  } else {
    localStorage.removeItem(key);
  }
}

export function storeAdminAccessToken(token: string): void {
  const normalized = token.trim();
  if (normalized) {
    localStorage.setItem(adminTokenKey, normalized);
  } else {
    storeAdminRealtimeCursor(0n);
    localStorage.removeItem(adminTokenKey);
  }
}

export function runtimeBranding(): MomentBranding {
  return normalizeBranding(runtimeConfig().brand);
}

export function applyDocumentBranding(branding: MomentBranding, titleSuffix = ""): void {
  const displayName = branding.displayName || "Moment";
  document.title = titleSuffix ? `${displayName} ${titleSuffix}` : displayName;
  setFavicon(branding.faviconUrl);
  setThemeColor(branding.themeColor);
}

export function runtimeConfig(): MomentAdminRuntimeConfig {
  return window.__MOMENT_CONFIG__ || window.__APP_CONFIG__ || {};
}

function normalizeBranding(brand?: MomentRuntimeBrandConfig): MomentBranding {
  return {
    adminLogoUrl: brand?.adminLogoUrl?.trim() || "",
    displayName: brand?.displayName?.trim() || brand?.name?.trim() || "Moment",
    faviconUrl: brand?.faviconUrl?.trim() || "",
    footerText: brand?.footerText?.trim() || "",
    supportEmail: brand?.supportEmail?.trim() || "",
    themeColor: brand?.themeColor?.trim() || "#111827",
    userLogoUrl: brand?.userLogoUrl?.trim() || "",
  };
}

function setFavicon(faviconUrl: string): void {
  const normalized = faviconUrl.trim();
  if (!normalized) {
    return;
  }
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = normalized;
}

function setThemeColor(themeColor: string): void {
  const normalized = themeColor.trim();
  if (!normalized) {
    return;
  }
  let meta = document.querySelector<HTMLMetaElement>("meta[name='theme-color']");
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = normalized;
}

function adminRealtimeCursorKey(token: string): string {
  const normalized = token.trim();
  if (!normalized) {
    return `${adminRealtimeCursorPrefix}anonymous`;
  }
  return `${adminRealtimeCursorPrefix}${fingerprintToken(normalized)}`;
}

function fingerprintToken(token: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
