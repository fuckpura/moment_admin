import { create, fromBinary } from "@bufbuild/protobuf";
import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { MembershipPolicySchema, MoneySchema, OrderStatus, ProductKind } from "../gen/proto/moment/common/v1/common_pb";
import {
  type AdminEvent,
  type AdminNode,
  type AdminAgentEnrollmentKey,
  type AdminAgentProcess,
  type AdminOrder,
  type AdminPaymentMethod,
  type AdminProduct,
  type AdminServer,
  type AdminSubscriptionPreset,
  type AdminSystemSetting,
  type AdminXrayTemplate,
  type AdminXrayInboundTemplate,
  type ApplyServerXrayConfigResponse,
  type AgentEnrollmentKeyDraft,
  type CreateAgentEnrollmentKeyResponse,
  type CreateUserSubscriptionLinkResponse,
  type SupportTicket,
  type SupportTicketMessage,
  type AdminUser,
  type ClientSubscriptionTemplate,
  type ClientTemplateContextDoc,
  type ClientTemplateHelperDoc,
  type ClientSubscriptionTemplateVersion,
  type CreateNodesFromServerInboundsRequest,
  ClientSubscriptionTemplateSchema,
  ClientProtocolSupportSchema,
  AdminDashboardService,
  AdminManagementService,
  type DiffClientSubscriptionTemplateVersionResponse,
  type DiffXrayTemplateVersionResponse,
  type DeleteXrayTemplateResponse,
  type ExportXrayTemplatePackageResponse,
  type GetBusinessTrendsResponse,
  type GetOnlineUserTrendsResponse,
  type GetTrafficOverviewResponse,
  type GetPulseResponse,
  type ListPaymentMethodsResponse,
  type ListClientSubscriptionTemplatesResponse,
  type ListClientSubscriptionTemplateVersionsResponse,
  type ImportClientSubscriptionTemplatePackageResponse,
  type ListXrayInboundTemplatesResponse,
  type ListXrayTemplateVersionsResponse,
  type ListXrayTemplatesResponse,
  type ListNodesResponse,
  type ListRecentEventsRequest,
  type ListRecentEventsResponse,
  type ListOrdersResponse,
  type ListProductsResponse,
  type ListServersResponse,
  type ListServerXrayTemplateBindingsResponse,
  type ListAgentEnrollmentKeysResponse,
  type ListAgentProcessesResponse,
  type ListUserSubscriptionPresetsResponse,
  type ListUserSubscriptionsResponse,
  type ListSupportTicketsResponse,
  type ListSystemSettingsResponse,
  type ListUsersResponse,
  type PreviewServerXrayConfigResponse,
  type PreviewClientSubscriptionTemplatePackageImportResponse,
  type PreviewClientSubscriptionTemplateResponse,
  type PreviewXrayTemplatePackageImportResponse,
  type PreviewXrayTemplateSubscriptionResponse,
  type ProductDraft,
  type RebaseClientSubscriptionTemplateResponse,
  type RollbackXrayTemplateOnServerResponse,
  type RestoreClientSubscriptionTemplateVersionResponse,
  type RestoreXrayTemplateVersionResponse,
  type ServerDraft,
  ServerDraftSchema,
  type ServerXrayTemplateBinding,
  type ServerXrayTemplateBindingDraft,
  type NodeDraft,
  NodeDraftSchema,
  type ImportXrayTemplatePackageResponse,
  type XrayTemplateDraft,
  type XrayTemplateVersion,
} from "../gen/proto/moment/admin/v1/admin_pb";
import { RealtimeEnvelopeSchema, type RealtimeEnvelope } from "../gen/proto/moment/realtime/v1/realtime_pb";
import { UserPortalService, type GetPublicConfigResponse } from "../gen/proto/moment/user/v1/portal_pb";
import { adminAccessToken, adminRealtimeUrl, apiBaseUrl, runtimeBranding, type MomentBranding } from "./runtime";

const transport = createConnectTransport({
  baseUrl: apiBaseUrl(),
  defaultTimeoutMs: 6_000,
});

export const adminDashboardClient = createClient(AdminDashboardService, transport);
export const adminManagementClient = createClient(AdminManagementService, transport);
export const publicPortalClient = createClient(UserPortalService, transport);

export type PublicConfig = {
  siteDisplayName: string;
  branding: MomentBranding;
};

export type AdminSession = {
  accessToken: string;
  displayName: string;
  email: string;
};

export type AdminPortalDashboard = {
  source: "live" | "partial" | "preview";
  pulse?: GetPulseResponse;
  events: ListRecentEventsResponse["events"];
  users: ListUsersResponse["users"];
  usersPage?: ListUsersResponse["page"];
  products: ListProductsResponse["products"];
  productsPage?: ListProductsResponse["page"];
  orders: ListOrdersResponse["orders"];
  ordersPage?: ListOrdersResponse["page"];
  servers: ListServersResponse["servers"];
  serversPage?: ListServersResponse["page"];
  nodes: ListNodesResponse["nodes"];
  nodesPage?: ListNodesResponse["page"];
  xrayTemplates: ListXrayInboundTemplatesResponse["templates"];
  xrayTemplatesPage?: ListXrayInboundTemplatesResponse["page"];
  xrayConfigTemplates: ListXrayTemplatesResponse["templates"];
  xrayConfigTemplatesPage?: ListXrayTemplatesResponse["page"];
  tickets: ListSupportTicketsResponse["tickets"];
  ticketsPage?: ListSupportTicketsResponse["page"];
  clientTemplates: ListClientSubscriptionTemplatesResponse["templates"];
  clientTemplateHelpers: ListClientSubscriptionTemplatesResponse["helperDocs"];
  clientTemplateContexts: ListClientSubscriptionTemplatesResponse["contextDocs"];
  businessTrends?: GetBusinessTrendsResponse;
  onlineUserTrends?: GetOnlineUserTrendsResponse;
  trafficOverview?: GetTrafficOverviewResponse;
};

export type { ClientTemplateContextDoc, ClientTemplateHelperDoc };

export async function getAdminPublicConfig(signal?: AbortSignal): Promise<PublicConfig> {
  const response = await publicPortalClient.getPublicConfig({}, { signal });
  return normalizePublicConfig(response);
}

export async function loginAdminSession(email: string, password: string): Promise<AdminSession> {
  const response = await publicPortalClient.login({ email, password });
  const session = response.session;
  if (!session?.accessToken) {
    throw new Error("登录失败");
  }
  return {
    accessToken: session.accessToken,
    displayName: session.user?.displayName || "",
    email: session.user?.email || email,
  };
}

export type AdminEventFilters = Partial<Pick<ListRecentEventsRequest, "eventType" | "aggregateType" | "aggregateId" | "actorUserId">> & {
  afterId?: bigint;
  limit?: number;
};

export type AdminServerDraftInput = Pick<ServerDraft, "name" | "address" | "status"> & Partial<Pick<ServerDraft, "agentToken">>;
export type AdminNodeDraftInput = Pick<NodeDraft, "name" | "regionCode" | "status" | "serverId" | "inboundId" | "publicAddressStrategy" | "publicAddress" | "publicPort" | "relayName">;
export type CreateAdminNodesFromServerInboundsInput = Pick<CreateNodesFromServerInboundsRequest, "serverId" | "inboundIds" | "namePattern" | "regionCode" | "publicAddressStrategy" | "publicAddress" | "publicPort" | "relayName" | "status">;

export type AdminBusinessTrendPeriod = "7d" | "30d" | "365d";
export type AdminOnlineTrendPeriod = "1h" | "24h" | "7d";

export async function loadAdminPortalDashboard(signal?: AbortSignal, eventFilters: AdminEventFilters = {}, trendPeriod: AdminBusinessTrendPeriod = "7d", onlineTrendPeriod: AdminOnlineTrendPeriod = "24h"): Promise<AdminPortalDashboard> {
  const token = adminAccessToken();
  if (!token) {
    return { source: "preview", events: [], users: [], products: [], orders: [], servers: [], nodes: [], xrayTemplates: [], xrayConfigTemplates: [], tickets: [], clientTemplates: previewClientTemplates(), clientTemplateHelpers: [], clientTemplateContexts: [] };
  }

  const options = {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  };
  const page = { limit: 8 };
  const [pulse, businessTrends, onlineUserTrends, events, users, products, orders, servers, nodes, xrayTemplates, xrayConfigTemplates, tickets, clientTemplates, trafficOverview] = await Promise.allSettled([
    adminDashboardClient.getPulse({}, options),
    adminDashboardClient.getBusinessTrends({ period: trendPeriod }, options),
    adminDashboardClient.getOnlineUserTrends({ period: onlineTrendPeriod }, options),
    loadAdminRecentEvents({ ...eventFilters, limit: eventFilters.limit ?? 20 }, signal),
    adminManagementClient.listUsers({ page, keyword: "" }, options),
    adminManagementClient.listProducts({ page, kind: ProductKind.UNSPECIFIED }, options),
    adminManagementClient.listOrders({ page, userId: 0n, status: OrderStatus.UNSPECIFIED }, options),
    adminManagementClient.listServers({ page, keyword: "" }, options),
    adminManagementClient.listNodes({ page, keyword: "", status: "", serverId: 0n }, options),
    adminManagementClient.listXrayInboundTemplates({ page, keyword: "", protocol: "", serverId: 0n }, options),
    adminManagementClient.listXrayTemplates({ page, keyword: "", status: "" }, options),
    adminManagementClient.listSupportTickets({ page, status: "", userId: 0n }, options),
    adminManagementClient.listClientSubscriptionTemplates({}, options),
    adminManagementClient.getTrafficOverview({ topLimit: 8 }, options),
  ]);
  const settledResults = [pulse, businessTrends, onlineUserTrends, events, users, products, orders, servers, nodes, xrayTemplates, xrayConfigTemplates, tickets, clientTemplates, trafficOverview];
  if (settledResults.some((result) => result.status === "rejected" && isAdminSessionExpired(result.reason))) {
    throw new Error("admin session expired");
  }

  return {
    source:
      pulse.status === "fulfilled" &&
      businessTrends.status === "fulfilled" &&
      onlineUserTrends.status === "fulfilled" &&
      events.status === "fulfilled" &&
      users.status === "fulfilled" &&
      products.status === "fulfilled" &&
      orders.status === "fulfilled" &&
      servers.status === "fulfilled" &&
      nodes.status === "fulfilled" &&
      xrayTemplates.status === "fulfilled" &&
      xrayConfigTemplates.status === "fulfilled" &&
      tickets.status === "fulfilled" &&
      clientTemplates.status === "fulfilled" &&
      trafficOverview.status === "fulfilled"
        ? "live"
        : "partial",
    pulse: pulse.status === "fulfilled" ? pulse.value : undefined,
    businessTrends: businessTrends.status === "fulfilled" ? businessTrends.value : undefined,
    onlineUserTrends: onlineUserTrends.status === "fulfilled" ? onlineUserTrends.value : undefined,
    events: events.status === "fulfilled" ? events.value.events : [],
    users: users.status === "fulfilled" ? users.value.users : [],
    usersPage: users.status === "fulfilled" ? users.value.page : undefined,
    products: products.status === "fulfilled" ? products.value.products : [],
    productsPage: products.status === "fulfilled" ? products.value.page : undefined,
    orders: orders.status === "fulfilled" ? orders.value.orders : [],
    ordersPage: orders.status === "fulfilled" ? orders.value.page : undefined,
    servers: servers.status === "fulfilled" ? servers.value.servers : [],
    serversPage: servers.status === "fulfilled" ? servers.value.page : undefined,
    nodes: nodes.status === "fulfilled" ? nodes.value.nodes : [],
    nodesPage: nodes.status === "fulfilled" ? nodes.value.page : undefined,
    xrayTemplates: xrayTemplates.status === "fulfilled" ? xrayTemplates.value.templates : [],
    xrayTemplatesPage: xrayTemplates.status === "fulfilled" ? xrayTemplates.value.page : undefined,
    xrayConfigTemplates: xrayConfigTemplates.status === "fulfilled" ? xrayConfigTemplates.value.templates : [],
    xrayConfigTemplatesPage: xrayConfigTemplates.status === "fulfilled" ? xrayConfigTemplates.value.page : undefined,
    tickets: tickets.status === "fulfilled" ? tickets.value.tickets : [],
    ticketsPage: tickets.status === "fulfilled" ? tickets.value.page : undefined,
    clientTemplates: clientTemplates.status === "fulfilled" ? clientTemplates.value.templates : [],
    clientTemplateHelpers: clientTemplates.status === "fulfilled" ? clientTemplates.value.helperDocs : [],
    clientTemplateContexts: clientTemplates.status === "fulfilled" ? clientTemplates.value.contextDocs : [],
    trafficOverview: trafficOverview.status === "fulfilled" ? trafficOverview.value : undefined,
  };
}

function isAdminSessionExpired(reason: unknown): boolean {
  const message = reason instanceof Error ? reason.message : String(reason || "");
  const normalized = message.toLowerCase();
  return normalized.includes("unauthenticated") || normalized.includes("session not found") || normalized.includes("token expired");
}

function previewClientTemplates(): ClientSubscriptionTemplate[] {
  const support = (protocol: string, transport: string, security = "") => create(ClientProtocolSupportSchema, { protocol, transport, security });
  const clashRenderOptionsJson = `{"clash":{"managed_base":false,"mixed_port":7890,"allow_lan":false,"mode":"rule","log_level":"info","external_controller":"127.0.0.1:9090","dns":{"enable":true,"ipv6":false,"enhanced_mode":"fake-ip","nameservers":["223.5.5.5","119.29.29.29"]},"proxy_group_name":"Proxy","auto_group_name":"Auto","auto_enabled":true,"auto_url":"http://www.gstatic.com/generate_204","auto_interval":300,"rules":["MATCH,Proxy"]}}`;
  const templates = [
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["支持 Reality、gRPC、xHTTP 与 Hysteria2，实际可用性取决于客户端内核版本。"],
      description: "YAML 订阅输出，适合作为默认自动识别客户端。",
      enabled: true,
      key: "clash-mihomo",
      name: "Clash / Mihomo",
      outputFormat: "clash",
      renderOptionsJson: clashRenderOptionsJson,
      sortOrder: 10,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "xhttp"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["clash", "mihomo", "metacubex"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["为每个节点生成本地 socks 入站、远端出站和 routing 绑定，端口默认从 127.0.0.1:10800 开始递增。", "支持 HTTPUpgrade 等 Xray 原生传输。"],
      description: "Xray JSON 本地 bridge 配置，保留更完整的传输层细节。",
      enabled: true,
      key: "xray-core",
      name: "Xray Core",
      outputFormat: "xray",
      renderOptionsJson: `{"xray_bridge":{"listen":"127.0.0.1","port_start":10800,"log_level":"warning","udp":true,"sniffing_enabled":false,"sniffing_dest_override":["http","tls","quic"],"domain_strategy":"AsIs","include_direct":true,"direct_tag":"direct"}}`,
      sortOrder: 20,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "xhttp"),
        support("vless", "httpupgrade"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("vmess", "httpupgrade"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("trojan", "httpupgrade"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["xray", "v2ray"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["URI 输出适合节点导入，不适合表达复杂路由。"],
      description: "URI 列表输出，适合 iOS 用户快速导入常见节点。",
      enabled: true,
      key: "shadowrocket",
      name: "Shadowrocket",
      outputFormat: "uri",
      renderOptionsJson: `{"uri":{"include_flow":true,"include_security":true,"include_transport_type":true,"include_xhttp_mode":true,"include_udp":false,"include_tfo":false,"server_name_param":"sni","host_param":"host","path_param":"path","grpc_service_name_param":"serviceName","reality_public_key_param":"pbk","reality_short_id_param":"sid","xhttp_mode_param":"mode"}}`,
      sortOrder: 30,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "xhttp"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("trojan", "tcp"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["shadowrocket"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Quantumult X 原生节点行，适合轻量导入。", "当前只声明 TCP/WS 类节点，保留 Reality 参数输出，但不声明 gRPC、xHTTP 或 Hysteria2 支持。"],
      description: "Quantumult X conf 订阅输出，适合 iOS Quantumult X 原生配置导入。",
      enabled: true,
      key: "quantumult-x",
      name: "Quantumult X",
      outputFormat: "quantumult-x",
      renderOptionsJson: `{"quantumult_x":{"include_header":true,"header":"# Moment Quantumult X Subscription","fast_open":false,"udp_relay_shadowsocks":true,"udp_relay_proxy":false,"tls_verification":true}}`,
      sortOrder: 33,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("shadowsocks", "tcp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["quantumult x", "quantumult-x", "quantumultx"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Quantumult 原生节点行，覆盖客户端稳定支持的协议组合。", "当前只声明 Shadowsocks、VMess TCP/WS 和 Trojan TCP，不下发 VLESS、Reality、gRPC、xHTTP 或 Hysteria2 节点。"],
      description: "Quantumult conf 订阅输出，适合 Quantumult 原生配置导入。",
      enabled: true,
      key: "quantumult",
      name: "Quantumult",
      outputFormat: "quantumult",
      renderOptionsJson: `{"quantumult":{"include_header":true,"header":"# Moment Quantumult Subscription","fast_open":false,"udp_relay_shadowsocks":true,"udp_relay_proxy":false,"tls_verification":true}}`,
      sortOrder: 34,
      supports: [
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("trojan", "tcp"),
        support("shadowsocks", "tcp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["quantumult"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Surge 原生 [Proxy] 节点段，适合直接导入 Surge 配置。", "当前不声明 xHTTP 或 Reality 支持，避免下发 Surge 可能无法识别的能力。"],
      description: "Surge conf 订阅输出，适合 Surge 原生配置导入。",
      enabled: true,
      key: "surge",
      name: "Surge",
      outputFormat: "surge",
      renderOptionsJson: `{"surge":{"managed_base":false,"log_level":"notify","proxy_test_url":"http://www.gstatic.com/generate_204","test_timeout":5,"proxy_group_name":"Proxy","include_direct":false,"udp_relay":true,"tfo":true,"rules":["FINAL,Proxy"]}}`,
      sortOrder: 35,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["surge"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Surge bridge 配置，节点会映射为本地 socks5 代理行。", "需要和 Xray Core 本地 socks 入站端口保持一致，默认从 127.0.0.1:10800 开始递增。"],
      description: "Surge conf bridge 输出，适合 Surge 通过本地 Xray Core 消费复杂协议。",
      enabled: true,
      key: "surge-xray",
      name: "Surge Xray",
      outputFormat: "surge-xray",
      renderOptionsJson: `{"xray_bridge":{"listen":"127.0.0.1","port_start":10800,"log_level":"warning","udp":true,"sniffing_enabled":false,"sniffing_dest_override":["http","tls","quic"],"domain_strategy":"AsIs","include_direct":true,"direct_tag":"direct"},"surge_xray":{"log_level":"notify","proxy_test_url":"http://www.gstatic.com/generate_204","test_timeout":5,"proxy_group_name":"Proxy","include_direct":false,"udp_relay":true,"tfo":true}}`,
      sortOrder: 36,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "xhttp"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["surge-xray", "surge xray"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Surfboard 原生 [Proxy] 节点段。", "当前只声明 VMess WS、Trojan TCP/WS 和 Shadowsocks，避免下发不兼容节点。"],
      description: "Surfboard conf 订阅输出，适合 Android Surfboard 原生配置导入。",
      enabled: true,
      key: "surfboard",
      name: "Surfboard",
      outputFormat: "surfboard",
      renderOptionsJson: `{"surfboard":{"dns_servers":["114.114.114.114","223.5.5.5","system"],"proxy_test_url":"http://www.gstatic.com/generate_204","test_timeout":30,"include_direct":true,"include_reject":true,"udp_relay":true,"vmess_aead":true}}`,
      sortOrder: 37,
      supports: [
        support("vmess", "ws"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("shadowsocks", "tcp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["surfboard"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["使用 Clash/Mihomo 类 YAML 结构以保持较完整的协议覆盖。", "支持 xHTTP 与 Hysteria2，但实际可用性仍取决于用户 Stash 版本。"],
      description: "Stash YAML 订阅输出，沿用 Clash/Mihomo 类结构，适合移动端导入多协议节点。",
      enabled: true,
      key: "stash",
      name: "Stash",
      outputFormat: "clash",
      renderOptionsJson: clashRenderOptionsJson,
      sortOrder: 38,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "xhttp"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["stash"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["使用 Clash/Mihomo 类 YAML 结构以保持多协议覆盖。", "当前不声明 xHTTP 支持，避免下发可能无法识别的 Xray 专有传输。"],
      description: "Egern YAML 订阅输出，适合使用 YAML 配置模型的 iOS 客户端。",
      enabled: true,
      key: "egern",
      name: "Egern",
      outputFormat: "clash",
      renderOptionsJson: clashRenderOptionsJson,
      sortOrder: 40,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["egern"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["生成 Loon 原生 [Proxy] 节点段。", "当前不声明 xHTTP 支持，避免下发可能无法识别的 Xray 专有传输。"],
      description: "Loon conf 订阅输出，适合 Loon 原生配置导入。",
      enabled: true,
      key: "loon",
      name: "Loon",
      outputFormat: "loon",
      renderOptionsJson: `{"loon":{"ip_mode":"v4-only","dns_servers":["system","223.5.5.5"],"proxy_test_url":"http://www.gstatic.com/generate_204","test_timeout":5,"udp":true,"fast_open":true}}`,
      sortOrder: 45,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["loon"],
    }),
    create(ClientSubscriptionTemplateSchema, {
      compatibilityNotes: ["输出 sing-box native JSON，包含 mixed/tun 入站、Proxy/Auto 出站组、DNS、路由和节点 outbounds，支持 HTTPUpgrade。", "当前不声明 xHTTP 支持，避免下发不可识别的 Xray 专有传输。"],
      description: "sing-box JSON 完整基础配置，适合 Hiddify、sing-box 以及同内核客户端。",
      enabled: true,
      key: "sing-box",
      name: "sing-box / Hiddify",
      outputFormat: "sing-box",
      renderOptionsJson: `{"sing_box":{"log_level":"info","mixed_listen":"127.0.0.1","mixed_port":7890,"tun_enabled":true,"tun_addresses":["172.18.0.1/30"],"dns_servers":[{"tag":"local","address":"local"}],"dns_final":"local","dns_strategy":"ipv4_only","selector_tag":"Proxy","auto_tag":"Auto","auto_enabled":true,"auto_url":"http://www.gstatic.com/generate_204","auto_interval":"10m","auto_tolerance":50,"direct_tag":"direct","block_tag":"block","route_final":"Proxy","private_direct":true}}`,
      sortOrder: 50,
      supports: [
        support("vless", "tcp"),
        support("vless", "ws"),
        support("vless", "grpc"),
        support("vless", "httpupgrade"),
        support("vmess", "tcp"),
        support("vmess", "ws"),
        support("vmess", "grpc"),
        support("vmess", "httpupgrade"),
        support("trojan", "tcp"),
        support("trojan", "ws"),
        support("trojan", "grpc"),
        support("trojan", "httpupgrade"),
        support("shadowsocks", "tcp"),
        support("hysteria2", "udp"),
      ],
      updatedAtUnixMs: 0n,
      userAgentHints: ["sing-box", "singbox", "hiddify"],
    }),
  ];
  for (const template of templates) {
    template.supportRulesJson ||= "{}";
    template.templateEngine ||= "go-template";
    template.templateSchemaJson ||= clientTemplateDefaultSchemaJson(template.key, template.outputFormat);
  }
  return templates;
}

export function clientTemplateDefaultSchemaJson(key: string, outputFormat: string): string {
  const commonGroups: Array<Record<string, unknown>> = [
    {
      key: "naming",
      title: "Node naming",
      description: "Controls labels shown in generated client subscriptions.",
      fields: [
        {
          key: "node_name.template",
          label: "Name template",
          type: "text",
          placeholder: "{{ .RegionCode }} {{ .Name }}",
          helper: "Keep user-facing names short and hide inbound internals.",
        },
      ],
    },
    {
      key: "response",
      title: "Response",
      description: "Response metadata returned with the subscription file.",
      fields: [
        { key: "response.filename", label: "Filename", type: "text", placeholder: previewClientTemplateFilename(outputFormat) },
        { key: "response.attachment", label: "Download as attachment", type: "switch", default: false },
        { key: "response.cache_control", label: "Cache-Control", type: "text", placeholder: "max-age=300" },
      ],
    },
    {
      key: "capability",
      title: "Capability filtering",
      description: "Filters obvious unsupported nodes before rendering.",
      fields: [
        { key: "capability.strict", label: "Strict capability filtering", type: "switch", default: true },
        { key: "capability.show_skipped_nodes", label: "Show skipped-node diagnostics", type: "switch", default: true },
      ],
    },
    {
      key: "reality",
      title: "Reality",
      description: "Client-facing Reality fields. Private keys and target are never exposed.",
      fields: [
        { key: "reality.fingerprint", label: "Fingerprint", type: "select", options: ["chrome", "firefox", "safari", "ios", "android", "randomized"], placeholder: "chrome" },
        { key: "reality.include_spider_x", label: "Include spiderX when present", type: "switch", default: true },
      ],
    },
    {
      key: "grpc",
      title: "gRPC",
      description: "gRPC clients usually need serviceName and may need authority fields.",
      fields: [
        {
          key: "grpc.service_name_param",
          label: "Service name parameter",
          type: "text",
          placeholder: "serviceName",
          docs_url: "https://xtls.github.io/config/transports/grpc.html",
          pattern: "^[A-Za-z][A-Za-z0-9_-]*$",
          validation_message: "Use a URI-safe parameter name such as serviceName.",
        },
        { key: "grpc.include_authority", label: "Include authority when present", type: "switch", default: true },
      ],
    },
    {
      key: "xhttp",
      title: "xHTTP",
      description: "Keep xHTTP mode/path visible and fixture-covered.",
      fields: [
        {
          key: "xhttp.mode",
          label: "Mode",
          type: "select",
          options: ["auto", "stream-up", "stream-one", "packet-up"],
          placeholder: "auto",
          docs_url: "https://xtls.github.io/config/transports/xhttp.html",
          pattern: "^(auto|stream-up|stream-one|packet-up)$",
          validation_message: "xHTTP mode must match the template's supported values.",
        },
        { key: "xhttp.include_xmux", label: "Include xmux reuse settings", type: "switch", default: true },
      ],
    },
    {
      key: "uri",
      title: "URI query",
      description: "URI clients can expose client-specific query parameters without editing raw JSON.",
      fields: [
        {
          key: "uri.extra_query",
          label: "Extra query parameters",
          type: "key-value-list",
          key_field: "name",
          value_field: "value",
          key_label: "Parameter",
          value_label: "Value",
          placeholder: "{xhttp_mode}",
          helper: "Each row becomes {name,value}. Use advanced JSON when a parameter must be scoped by protocol, transport, or security.",
        },
      ],
    },
  ];
  if (["clash-mihomo", "stash", "egern"].includes(key)) {
    commonGroups.push({
      key: "proxy_group",
      title: "Proxy groups",
      description: "YAML clients can expose selector and automatic groups.",
      fields: [
        { key: "clash.proxy_group_name", label: "Selector name", type: "text", placeholder: "Proxy" },
        { key: "clash.auto_enabled", label: "Enable automatic group", type: "switch", default: true },
        {
          key: "clash.rules",
          label: "Extra rules",
          type: "string-list",
          rows: 5,
          placeholder: "MATCH,Proxy",
          helper: "One Clash rule per line. This is schema-driven metadata; the template body decides where rules are rendered.",
        },
        {
          key: "clash.extra_proxy_fields",
          label: "Extra proxy fields",
          type: "object-list",
          rows: 6,
          placeholder: '[{"name":"skip-cert-verify","value":"true","value_type":"bool"}]',
          helper: "JSON array for client-specific proxy fields. Keep it fixture-covered before enabling for users.",
          item_fields: [
            { key: "name", label: "Field", type: "text", placeholder: "client-fingerprint", pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]*$", validation_message: "Use a Clash proxy field name without spaces." },
            { key: "value", label: "Value", type: "text", placeholder: "chrome" },
            { key: "value_type", label: "Value type", type: "select", options: ["string", "bool", "int", "float"], placeholder: "string" },
            { key: "protocol", label: "Protocol", type: "select", options: ["vless", "vmess", "trojan", "shadowsocks", "hysteria2"], placeholder: "any" },
            { key: "transport", label: "Transport", type: "select", options: ["tcp", "ws", "grpc", "xhttp", "httpupgrade", "h2"], placeholder: "any" },
            { key: "security", label: "Security", type: "select", options: ["tls", "reality"], placeholder: "any" },
          ],
        },
      ],
    });
    commonGroups.push({
      key: "proxy_group_auto",
      title: "Automatic group",
      description: "Only shown when the template auto group switch is enabled.",
      visible_if: [{ key: "clash.auto_enabled", equals: true }],
      fields: [
        {
          key: "clash.auto_url",
          label: "Auto test URL",
          type: "text",
          placeholder: "http://www.gstatic.com/generate_204",
          pattern: "^https?://[^\\s]+$",
          validation_message: "Auto test URL should be an HTTP or HTTPS URL.",
        },
        {
          key: "clash.auto_interval",
          label: "Auto interval seconds",
          type: "number",
          min: 30,
          max: 86400,
          placeholder: "300",
        },
      ],
    });
  }
  if (["xray-core", "surge-xray"].includes(key)) {
    commonGroups.push({
      key: "bridge",
      title: "Local bridge",
      description: "Bridge clients map every remote node to a local outbound or socks port.",
      fields: [
        { key: "xray_bridge.listen", label: "Listen address", type: "text", placeholder: "127.0.0.1" },
        { key: "xray_bridge.port_start", label: "Start port", type: "number", min: 1, max: 65535, default: 10800 },
        { key: "xray_bridge.include_direct", label: "Include direct outbound", type: "switch", default: true },
        {
          key: "xray_bridge.sniffing_dest_override",
          label: "Sniffing destinations",
          type: "tag-list",
          options: ["http", "tls", "quic", "fakedns"],
          placeholder: "http",
          helper: "Short destination tags passed to Xray sniffing.destOverride for local bridge clients.",
        },
        {
          key: "xray_bridge.outbound_patches",
          label: "Outbound patches",
          type: "object-list",
          rows: 8,
          placeholder: '[{"path":"streamSettings.sockopt.tcpFastOpen","value":"true","value_type":"bool","protocol":"vless"}]',
          helper: "Advanced JSON-array patch list applied to generated local bridge outbounds.",
          item_fields: [
            { key: "path", label: "Path", type: "text", placeholder: "streamSettings.sockopt.tcpFastOpen", pattern: "^[A-Za-z0-9_.-]+$", validation_message: "Use a dot-separated JSON path with simple segments." },
            { key: "value", label: "Value", type: "text", placeholder: "true" },
            { key: "value_type", label: "Value type", type: "select", options: ["string", "bool", "int", "float", "json", "delete"], placeholder: "string" },
            { key: "protocol", label: "Protocol", type: "select", options: ["vless", "vmess", "trojan", "shadowsocks", "hysteria2"], placeholder: "any" },
            { key: "transport", label: "Transport", type: "select", options: ["tcp", "ws", "grpc", "xhttp", "httpupgrade", "h2"], placeholder: "any" },
            { key: "security", label: "Security", type: "select", options: ["tls", "reality"], placeholder: "any" },
          ],
        },
      ],
    });
  }
  if (key === "sing-box") {
    commonGroups.push({
      key: "route",
      title: "Route",
      description: "Common sing-box route options. Advanced route structures can still be handled in template_body.",
      fields: [
        { key: "sing_box.route_final", label: "Final outbound tag", type: "text", placeholder: "Proxy" },
        { key: "sing_box.private_direct", label: "Direct private ranges", type: "switch", default: true },
        {
          key: "sing_box.dns_servers",
          label: "DNS servers",
          type: "object-list",
          rows: 6,
          placeholder: '[{"tag":"remote","address":"https://1.1.1.1/dns-query"}]',
          helper: "JSON array mapped into sing-box DNS server entries.",
          item_fields: [
            { key: "tag", label: "Tag", type: "text", placeholder: "remote", pattern: "^[A-Za-z][A-Za-z0-9_-]*$", validation_message: "Use a short sing-box DNS server tag." },
            { key: "address", label: "Address", type: "text", placeholder: "https://1.1.1.1/dns-query" },
          ],
        },
        {
          key: "sing_box.extra",
          label: "Extra options",
          type: "json",
          rows: 6,
          placeholder: '{"experimental":{}}',
          helper: "JSON object for template-owned extensions. The template body decides whether and how to render it.",
        },
      ],
    });
  }
  return JSON.stringify({
    editor: {
      groups: commonGroups,
      mode: "template-package",
      snippets: ["node-loop", "capability-filter", "vless-reality", "grpc", "xhttp", "hysteria2"],
    },
    profile: key,
    version: 1,
  });
}

function previewClientTemplateFilename(outputFormat: string): string {
  switch (outputFormat) {
    case "clash":
      return "subscription.yaml";
    case "json":
    case "xray":
    case "sing-box":
      return "subscription.json";
    case "surge":
    case "surge-xray":
    case "loon":
    case "surfboard":
    case "quantumult":
    case "quantumult-x":
      return "subscription.conf";
    default:
      return "subscription.txt";
  }
}

export type { AdminAgentEnrollmentKey, AdminAgentProcess, AdminEvent, AdminNode, AdminPaymentMethod, AdminServer, AdminSubscriptionPreset, AdminSystemSetting, AdminXrayInboundTemplate, AdminXrayTemplate, ApplyServerXrayConfigResponse, ClientSubscriptionTemplate, ClientSubscriptionTemplateVersion, DeleteXrayTemplateResponse, DiffXrayTemplateVersionResponse, ExportXrayTemplatePackageResponse, GetBusinessTrendsResponse, GetOnlineUserTrendsResponse, GetTrafficOverviewResponse, ImportClientSubscriptionTemplatePackageResponse, ImportXrayTemplatePackageResponse, ListAgentEnrollmentKeysResponse, ListAgentProcessesResponse, ListServerXrayTemplateBindingsResponse, PreviewClientSubscriptionTemplatePackageImportResponse, PreviewClientSubscriptionTemplateResponse, PreviewServerXrayConfigResponse, PreviewXrayTemplatePackageImportResponse, PreviewXrayTemplateSubscriptionResponse, RebaseClientSubscriptionTemplateResponse, RollbackXrayTemplateOnServerResponse, RestoreXrayTemplateVersionResponse, ServerXrayTemplateBinding, ServerXrayTemplateBindingDraft, SupportTicket, SupportTicketMessage, XrayTemplateDraft, XrayTemplateVersion };

export type AdminSupportTicketThread = {
  ticket: SupportTicket;
  messages: SupportTicketMessage[];
};

export type RealtimeConnectionState = "disabled" | "connecting" | "connected" | "disconnected";

export function subscribeAdminRealtime(onEvent: (event: RealtimeEnvelope) => void, onState?: (state: RealtimeConnectionState) => void): () => void {
  if (!adminAccessToken()) {
    onState?.("disabled");
    return () => undefined;
  }

  let closed = false;
  let socket: WebSocket | undefined;
  let retryTimer: number | undefined;

  const connect = () => {
    if (closed) {
      return;
    }
    onState?.("connecting");
    socket = new WebSocket(adminRealtimeUrl());
    socket.binaryType = "arraybuffer";
    socket.onopen = () => onState?.("connected");
    socket.onmessage = (message) => {
      if (message.data instanceof ArrayBuffer) {
        onEvent(fromBinary(RealtimeEnvelopeSchema, new Uint8Array(message.data)));
      }
    };
    socket.onerror = () => {
      socket?.close();
    };
    socket.onclose = () => {
      if (!closed) {
        onState?.("disconnected");
        retryTimer = window.setTimeout(connect, 2_000);
      }
    };
  };

  connect();
  return () => {
    closed = true;
    if (retryTimer !== undefined) {
      window.clearTimeout(retryTimer);
    }
    socket?.close();
  };
}

export async function loadAdminRecentEvents(filters: AdminEventFilters = {}, signal?: AbortSignal): Promise<ListRecentEventsResponse> {
  const token = adminAccessToken();
  if (!token) {
    return { $typeName: "moment.admin.v1.ListRecentEventsResponse", events: [] };
  }
  return adminDashboardClient.listRecentEvents(
    {
      limit: filters.limit ?? 20,
      eventType: filters.eventType ?? "",
      aggregateType: filters.aggregateType ?? "",
      aggregateId: filters.aggregateId ?? "",
      actorUserId: filters.actorUserId ?? 0n,
      afterId: filters.afterId ?? 0n,
    },
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    },
  );
}

export async function listAdminUsers(options: { cursor?: string; keyword?: string; limit?: number } = {}): Promise<ListUsersResponse> {
  return adminManagementClient.listUsers(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      keyword: options.keyword?.trim() ?? "",
    },
    authenticatedOptions(),
  );
}

export async function getAdminUser(userId: bigint): Promise<AdminUser> {
  const response = await adminManagementClient.getUser({ userId }, authenticatedOptions());
  if (!response.user) {
    throw new Error("用户详情响应缺少用户信息");
  }
  return response.user;
}

export async function listAdminUserSubscriptionPresets(userId: bigint): Promise<ListUserSubscriptionPresetsResponse> {
  return adminManagementClient.listUserSubscriptionPresets({ userId }, authenticatedOptions());
}

export async function listAdminUserSubscriptions(userId: bigint): Promise<ListUserSubscriptionsResponse> {
  return adminManagementClient.listUserSubscriptions({ userId }, authenticatedOptions());
}

export async function createAdminUserSubscriptionLink(options: {
  userId: bigint;
  subscriptionId: bigint;
  presetKey?: string;
  profileKey?: string;
}): Promise<CreateUserSubscriptionLinkResponse> {
  return adminManagementClient.createUserSubscriptionLink(
    {
      userId: options.userId,
      subscriptionId: options.subscriptionId,
      presetKey: options.presetKey?.trim() ?? "",
      profileKey: options.profileKey?.trim() ?? "",
    },
    authenticatedOptions(),
  );
}

export async function listAdminProducts(options: { cursor?: string; kind?: ProductKind; limit?: number } = {}): Promise<ListProductsResponse> {
  return adminManagementClient.listProducts(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      kind: options.kind ?? ProductKind.UNSPECIFIED,
    },
    authenticatedOptions(),
  );
}

export async function getAdminProduct(productId: bigint): Promise<AdminProduct> {
  const response = await adminManagementClient.getProduct({ productId }, authenticatedOptions());
  if (!response.product) {
    throw new Error("商品详情响应缺少商品信息");
  }
  return response.product;
}

export async function listAdminOrders(options: { cursor?: string; limit?: number; userId?: bigint; status?: OrderStatus } = {}): Promise<ListOrdersResponse> {
  return adminManagementClient.listOrders(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      userId: options.userId ?? 0n,
      status: options.status ?? OrderStatus.UNSPECIFIED,
    },
    authenticatedOptions(),
  );
}

export async function listAdminServers(options: { cursor?: string; keyword?: string; limit?: number } = {}): Promise<ListServersResponse> {
  return adminManagementClient.listServers(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      keyword: options.keyword?.trim() ?? "",
    },
    authenticatedOptions(),
  );
}

export async function createAdminServer(server: AdminServerDraftInput): Promise<AdminServer> {
  const response = await adminManagementClient.createServer({ server: create(ServerDraftSchema, server) }, authenticatedOptions());
  if (!response.server) {
    throw new Error("Server response is empty");
  }
  return response.server;
}

export async function updateAdminServer(serverId: bigint, server: AdminServerDraftInput): Promise<AdminServer> {
  const response = await adminManagementClient.updateServer({ serverId, server: create(ServerDraftSchema, server) }, authenticatedOptions());
  if (!response.server) {
    throw new Error("Server response is empty");
  }
  return response.server;
}

export async function deleteAdminServer(serverId: bigint): Promise<bigint> {
  const response = await adminManagementClient.deleteServer({ serverId }, authenticatedOptions());
  return response.serverId;
}

export async function listAdminNodes(options: { cursor?: string; keyword?: string; limit?: number; serverId?: bigint; status?: string } = {}): Promise<ListNodesResponse> {
  return adminManagementClient.listNodes(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      keyword: options.keyword?.trim() ?? "",
      serverId: options.serverId ?? 0n,
      status: options.status ?? "",
    },
    authenticatedOptions(),
  );
}

export async function createAdminNode(node: AdminNodeDraftInput): Promise<AdminNode> {
  const response = await adminManagementClient.createNode({ node: create(NodeDraftSchema, node) }, authenticatedOptions());
  if (!response.node) {
    throw new Error("Node response is empty");
  }
  return response.node;
}

export async function createAdminNodesFromServerInbounds(input: CreateAdminNodesFromServerInboundsInput): Promise<AdminNode[]> {
  const response = await adminManagementClient.createNodesFromServerInbounds(input, authenticatedOptions());
  return response.nodes;
}

export async function updateAdminNode(nodeId: bigint, node: AdminNodeDraftInput): Promise<AdminNode> {
  const response = await adminManagementClient.updateNode({ nodeId, node: create(NodeDraftSchema, node) }, authenticatedOptions());
  if (!response.node) {
    throw new Error("Node response is empty");
  }
  return response.node;
}

export async function deleteAdminNode(nodeId: bigint): Promise<bigint> {
  const response = await adminManagementClient.deleteNode({ nodeId }, authenticatedOptions());
  return response.nodeId;
}

export async function listAdminXrayInboundTemplates(options: { cursor?: string; keyword?: string; limit?: number; protocol?: string; serverId?: bigint } = {}): Promise<ListXrayInboundTemplatesResponse> {
  return adminManagementClient.listXrayInboundTemplates(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      keyword: options.keyword?.trim() ?? "",
      protocol: options.protocol?.trim() ?? "",
      serverId: options.serverId ?? 0n,
    },
    authenticatedOptions(),
  );
}

export async function listAdminXrayTemplates(options: { cursor?: string; keyword?: string; limit?: number; status?: string; templateType?: string } = {}): Promise<ListXrayTemplatesResponse> {
  return adminManagementClient.listXrayTemplates(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      keyword: options.keyword?.trim() ?? "",
      status: options.status?.trim() ?? "",
      templateType: options.templateType?.trim() ?? "",
    },
    authenticatedOptions(),
  );
}

export async function listAllAdminXrayTemplates(options: { keyword?: string; status?: string; templateType?: string } = {}): Promise<AdminXrayTemplate[]> {
  const templates: AdminXrayTemplate[] = [];
  let cursor = "";
  do {
    const response = await listAdminXrayTemplates({
      cursor,
      keyword: options.keyword,
      limit: 100,
      status: options.status,
      templateType: options.templateType,
    });
    templates.push(...response.templates);
    cursor = response.page?.nextCursor || "";
  } while (cursor);
  return templates;
}

export async function generateAdminXrayRealityKeyPair(): Promise<{ privateKey: string; publicKey: string }> {
  const response = await adminManagementClient.generateXrayRealityKeyPair({}, authenticatedOptions());
  if (!response.privateKey || !response.publicKey) {
    throw new Error("生成 Reality 密钥对失败");
  }
  return { privateKey: response.privateKey, publicKey: response.publicKey };
}

export async function createAdminXrayTemplate(template: XrayTemplateDraft): Promise<AdminXrayTemplate> {
  const response = await adminManagementClient.createXrayTemplate({ template }, authenticatedOptions());
  if (!response.template) {
    throw new Error("创建 Xray 组件响应缺少组件信息");
  }
  return response.template;
}

export async function updateAdminXrayTemplate(templateId: bigint, template: XrayTemplateDraft): Promise<AdminXrayTemplate> {
  const response = await adminManagementClient.updateXrayTemplate({ templateId, template }, authenticatedOptions());
  if (!response.template) {
    throw new Error("更新 Xray 组件响应缺少组件信息");
  }
  return response.template;
}

export async function deleteAdminXrayTemplate(templateId: bigint): Promise<DeleteXrayTemplateResponse> {
  return adminManagementClient.deleteXrayTemplate({ templateId }, authenticatedOptions());
}

export async function listAdminXrayTemplateVersions(templateId: bigint, limit = 12): Promise<ListXrayTemplateVersionsResponse> {
  return adminManagementClient.listXrayTemplateVersions({ templateId, limit }, authenticatedOptions());
}

export async function diffAdminXrayTemplateVersion(templateId: bigint, version: number): Promise<DiffXrayTemplateVersionResponse> {
  return adminManagementClient.diffXrayTemplateVersion({ templateId, version }, authenticatedOptions());
}

export async function forkAdminXrayTemplate(templateId: bigint, name = ""): Promise<AdminXrayTemplate> {
  const response = await adminManagementClient.forkXrayTemplate({ templateId, name: name.trim() }, authenticatedOptions());
  if (!response.template) {
    throw new Error("派生 Xray 组件响应缺少组件信息");
  }
  return response.template;
}

export async function restoreAdminXrayTemplateVersion(templateId: bigint, version: number): Promise<RestoreXrayTemplateVersionResponse> {
  const response = await adminManagementClient.restoreXrayTemplateVersion({ templateId, version }, authenticatedOptions());
  if (!response.template) {
    throw new Error("恢复 Xray 组件响应缺少组件信息");
  }
  return response;
}

export async function previewAdminXrayTemplatePackageImport(packageJson: string): Promise<PreviewXrayTemplatePackageImportResponse> {
  return adminManagementClient.previewXrayTemplatePackageImport({ packageJson }, authenticatedOptions());
}

export async function importAdminXrayTemplatePackage(packageJson: string): Promise<ImportXrayTemplatePackageResponse> {
  const response = await adminManagementClient.importXrayTemplatePackage({ packageJson }, authenticatedOptions());
  if (!response.template) {
    throw new Error("导入 Xray 组件包响应缺少组件信息");
  }
  return response;
}

export async function exportAdminXrayTemplatePackage(templateId: bigint): Promise<ExportXrayTemplatePackageResponse> {
  const response = await adminManagementClient.exportXrayTemplatePackage({ templateId }, authenticatedOptions());
  if (!response.packageJson || !response.template) {
    throw new Error("导出 Xray 组件包响应缺少包内容");
  }
  return response;
}

export async function previewAdminXrayTemplateSubscription(template: XrayTemplateDraft): Promise<PreviewXrayTemplateSubscriptionResponse> {
  return adminManagementClient.previewXrayTemplateSubscription({ template }, authenticatedOptions());
}

export async function rollbackAdminXrayTemplateOnServer(serverId: bigint): Promise<RollbackXrayTemplateOnServerResponse> {
  return adminManagementClient.rollbackXrayTemplateOnServer({ serverId }, authenticatedOptions());
}

export async function listAdminAgentEnrollmentKeys(status = ""): Promise<ListAgentEnrollmentKeysResponse> {
  return adminManagementClient.listAgentEnrollmentKeys({ status }, authenticatedOptions());
}

export async function createAdminAgentEnrollmentKey(key: AgentEnrollmentKeyDraft): Promise<CreateAgentEnrollmentKeyResponse> {
  return adminManagementClient.createAgentEnrollmentKey({ key }, authenticatedOptions());
}

export async function updateAdminAgentEnrollmentKey(keyId: bigint, key: AgentEnrollmentKeyDraft): Promise<AdminAgentEnrollmentKey> {
  const response = await adminManagementClient.updateAgentEnrollmentKey({ keyId, key }, authenticatedOptions());
  if (!response.key) {
    throw new Error("接入 Key 更新响应缺少 key");
  }
  return response.key;
}

export async function listAdminAgentProcesses(options: { serverId?: bigint; status?: string } = {}): Promise<ListAgentProcessesResponse> {
  return adminManagementClient.listAgentProcesses({ serverId: options.serverId ?? 0n, status: options.status ?? "" }, authenticatedOptions());
}

export async function approveAdminAgentProcess(processId: bigint, serverId: bigint): Promise<AdminAgentProcess> {
  const response = await adminManagementClient.approveAgentProcess({ processId, serverId }, authenticatedOptions());
  if (!response.process) {
    throw new Error("运行实例确认响应缺少 process");
  }
  return response.process;
}

export async function rejectAdminAgentProcess(processId: bigint): Promise<AdminAgentProcess> {
  const response = await adminManagementClient.rejectAgentProcess({ processId }, authenticatedOptions());
  if (!response.process) {
    throw new Error("运行实例拒绝响应缺少 process");
  }
  return response.process;
}

export async function revokeAdminAgentProcess(processId: bigint): Promise<AdminAgentProcess> {
  const response = await adminManagementClient.revokeAgentProcess({ processId }, authenticatedOptions());
  if (!response.process) {
    throw new Error("运行实例停用响应缺少 process");
  }
  return response.process;
}

export async function deleteAdminAgentProcess(processId: bigint): Promise<bigint> {
  const response = await adminManagementClient.deleteAgentProcess({ processId }, authenticatedOptions());
  return response.processId;
}

export async function listAdminServerXrayTemplateBindings(serverId: bigint, agentProcessId: bigint = 0n): Promise<ListServerXrayTemplateBindingsResponse> {
  return adminManagementClient.listServerXrayTemplateBindings({ serverId, agentProcessId }, authenticatedOptions());
}

export async function saveAdminServerXrayTemplateBindings(serverId: bigint, bindings: ServerXrayTemplateBindingDraft[], agentProcessId: bigint = 0n): Promise<ServerXrayTemplateBinding[]> {
  const response = await adminManagementClient.saveServerXrayTemplateBindings({ serverId, bindings, agentProcessId }, authenticatedOptions());
  return response.bindings;
}

export async function previewAdminServerXrayConfig(serverId: bigint, agentProcessId: bigint = 0n): Promise<PreviewServerXrayConfigResponse> {
  return adminManagementClient.previewServerXrayConfig({ serverId, agentProcessId }, authenticatedOptions());
}

export async function applyAdminServerXrayConfig(serverId: bigint, agentProcessId: bigint = 0n): Promise<AdminXrayInboundTemplate[]> {
  const response = await adminManagementClient.applyServerXrayConfig({ serverId, agentProcessId }, authenticatedOptions());
  return response.templates;
}

export async function getAdminTrafficOverview(options: { topLimit?: number } = {}): Promise<GetTrafficOverviewResponse> {
  return adminManagementClient.getTrafficOverview(
    {
      topLimit: options.topLimit ?? 8,
    },
    authenticatedOptions(),
  );
}

export async function getAdminOrder(orderNo: string): Promise<AdminOrder> {
  const response = await adminManagementClient.getOrder({ orderNo }, authenticatedOptions());
  if (!response.order) {
    throw new Error("订单详情响应缺少订单信息");
  }
  return response.order;
}

export async function listAdminSupportTickets(options: { cursor?: string; limit?: number; status?: string; userId?: bigint } = {}): Promise<ListSupportTicketsResponse> {
  return adminManagementClient.listSupportTickets(
    {
      page: { cursor: options.cursor ?? "", limit: options.limit ?? 8 },
      status: options.status ?? "",
      userId: options.userId ?? 0n,
    },
    authenticatedOptions(),
  );
}

export async function setAdminSupportTicketStatus(ticketId: bigint, status: string): Promise<SupportTicket> {
  const response = await adminManagementClient.setSupportTicketStatus({ ticketId, status }, authenticatedOptions());
  if (!response.ticket) {
    throw new Error("更新工单状态响应缺少工单信息");
  }
  return response.ticket;
}

export async function getAdminSupportTicket(ticketId: bigint): Promise<AdminSupportTicketThread> {
  const response = await adminManagementClient.getSupportTicket({ ticketId }, authenticatedOptions());
  if (!response.ticket) {
    throw new Error("工单详情响应缺少工单信息");
  }
  return { ticket: response.ticket, messages: response.messages };
}

export async function replyAdminSupportTicket(ticketId: bigint, message: string): Promise<AdminSupportTicketThread> {
  const response = await adminManagementClient.replySupportTicket({ ticketId, message }, authenticatedOptions());
  if (!response.ticket) {
    throw new Error("回复工单响应缺少工单信息");
  }
  return { ticket: response.ticket, messages: response.messages };
}

export async function listAdminClientSubscriptionTemplates(signal?: AbortSignal): Promise<ListClientSubscriptionTemplatesResponse> {
  return adminManagementClient.listClientSubscriptionTemplates({}, { ...authenticatedOptions(), signal });
}

export async function listAdminClientSubscriptionTemplateVersions(key: string, limit = 20, signal?: AbortSignal): Promise<ListClientSubscriptionTemplateVersionsResponse> {
  return adminManagementClient.listClientSubscriptionTemplateVersions({ key, limit }, { ...authenticatedOptions(), signal });
}

export async function diffAdminClientSubscriptionTemplateVersion(key: string, version: number): Promise<DiffClientSubscriptionTemplateVersionResponse> {
  return adminManagementClient.diffClientSubscriptionTemplateVersion({ key, version }, authenticatedOptions());
}

export async function listAdminSystemSettings(signal?: AbortSignal): Promise<ListSystemSettingsResponse> {
  return adminManagementClient.listSystemSettings({}, { ...authenticatedOptions(), signal });
}

export async function listAdminPaymentMethods(signal?: AbortSignal): Promise<ListPaymentMethodsResponse> {
  return adminManagementClient.listPaymentMethods({}, { ...authenticatedOptions(), signal });
}

export async function updateAdminSystemSetting(key: string, valueJson: string): Promise<AdminSystemSetting> {
  const response = await adminManagementClient.updateSystemSetting({ key, valueJson }, authenticatedOptions());
  if (!response.setting) {
    throw new Error("更新系统设置响应缺少设置信息");
  }
  return response.setting;
}

export async function resetAdminSystemSetting(key: string): Promise<AdminSystemSetting> {
  const response = await adminManagementClient.resetSystemSetting({ key }, authenticatedOptions());
  if (!response.setting) {
    throw new Error("恢复系统设置响应缺少设置信息");
  }
  return response.setting;
}

export async function updateAdminClientSubscriptionTemplate(
  key: string,
  enabled: boolean,
  sortOrder: number,
  outputFormat: string,
  userAgentHints: string[],
  renderOptionsJson: string,
  supportRulesJson: string,
  extras: Partial<Pick<ClientSubscriptionTemplate, "name" | "description" | "supports" | "compatibilityNotes" | "templateBody" | "templateSchemaJson" | "contentType" | "fileExtension" | "templateEngine" | "source" | "parentTemplateKey">> = {},
): Promise<ClientSubscriptionTemplate> {
  const response = await adminManagementClient.updateClientSubscriptionTemplate({
    key,
    enabled,
    sortOrder,
    outputFormat,
    userAgentHints,
    renderOptionsJson,
    supportRulesJson,
    name: extras.name,
    description: extras.description,
    supports: extras.supports,
    compatibilityNotes: extras.compatibilityNotes,
    templateBody: extras.templateBody,
    templateSchemaJson: extras.templateSchemaJson,
    contentType: extras.contentType,
    fileExtension: extras.fileExtension,
    templateEngine: extras.templateEngine,
    source: extras.source,
    parentTemplateKey: extras.parentTemplateKey,
    clearTemplateBody: extras.templateBody !== undefined && extras.templateBody.trim() === "",
  }, authenticatedOptions());
  if (!response.template) {
    throw new Error("更新客户端订阅模版响应缺少模版信息");
  }
  return response.template;
}

export async function createAdminClientSubscriptionTemplate(options: {
  compatibilityNotes?: string[];
  contentType?: string;
  description?: string;
  enabled: boolean;
  fileExtension?: string;
  key: string;
  name: string;
  outputFormat: string;
  renderOptionsJson: string;
  sortOrder: number;
  supportRulesJson: string;
  supports?: ClientSubscriptionTemplate["supports"];
  templateBody?: string;
  templateEngine?: string;
  templateSchemaJson?: string;
  userAgentHints: string[];
}): Promise<ClientSubscriptionTemplate> {
  const response = await adminManagementClient.createClientSubscriptionTemplate({
    key: options.key,
    name: options.name,
    description: options.description,
    enabled: options.enabled,
    sortOrder: options.sortOrder,
    outputFormat: options.outputFormat,
    userAgentHints: options.userAgentHints,
    supports: options.supports,
    compatibilityNotes: options.compatibilityNotes,
    renderOptionsJson: options.renderOptionsJson,
    supportRulesJson: options.supportRulesJson,
    templateBody: options.templateBody,
    templateSchemaJson: options.templateSchemaJson,
    contentType: options.contentType,
    fileExtension: options.fileExtension,
    templateEngine: options.templateEngine,
  }, authenticatedOptions());
  if (!response.template) {
    throw new Error("创建客户端订阅模版响应缺少模版信息");
  }
  return response.template;
}

export async function restoreAdminClientSubscriptionTemplate(key: string): Promise<ClientSubscriptionTemplate> {
  const response = await adminManagementClient.restoreClientSubscriptionTemplate({ key }, authenticatedOptions());
  if (!response.template) {
    throw new Error("恢复客户端订阅模版响应缺少模版信息");
  }
  return response.template;
}

export async function rebaseAdminClientSubscriptionTemplate(key: string): Promise<RebaseClientSubscriptionTemplateResponse> {
  const response = await adminManagementClient.rebaseClientSubscriptionTemplate({ key }, authenticatedOptions());
  if (!response.template || !response.diff) {
    throw new Error("同步客户端订阅模版响应缺少模版或差异信息");
  }
  return response;
}

export async function restoreAdminClientSubscriptionTemplateVersion(key: string, version: number): Promise<RestoreClientSubscriptionTemplateVersionResponse> {
  const response = await adminManagementClient.restoreClientSubscriptionTemplateVersion({ key, version }, authenticatedOptions());
  if (!response.template || !response.diff) {
    throw new Error("恢复客户端订阅模版版本响应缺少模版或差异信息");
  }
  return response;
}

export async function previewAdminClientSubscriptionTemplate(
  key: string,
  enabled: boolean,
  sortOrder: number,
  outputFormat: string,
  userAgentHints: string[],
  renderOptionsJson: string,
  supportRulesJson: string,
  extras: Partial<Pick<ClientSubscriptionTemplate, "name" | "description" | "supports" | "compatibilityNotes" | "templateBody" | "templateSchemaJson" | "contentType" | "fileExtension" | "templateEngine" | "source" | "parentTemplateKey">> = {},
  previewScope: { nodeIds?: bigint[]; presetKey?: string; profileKey?: string; subscriptionId?: bigint } = {},
): Promise<PreviewClientSubscriptionTemplateResponse> {
  return adminManagementClient.previewClientSubscriptionTemplate({
    key,
    enabled,
    sortOrder,
    outputFormat,
    userAgentHints,
    renderOptionsJson,
    supportRulesJson,
    name: extras.name,
    description: extras.description,
    supports: extras.supports,
    compatibilityNotes: extras.compatibilityNotes,
    templateBody: extras.templateBody,
    templateSchemaJson: extras.templateSchemaJson,
    contentType: extras.contentType,
    fileExtension: extras.fileExtension,
    templateEngine: extras.templateEngine,
    source: extras.source,
    parentTemplateKey: extras.parentTemplateKey,
    clearTemplateBody: extras.templateBody !== undefined && extras.templateBody.trim() === "",
    previewSubscriptionId: previewScope.subscriptionId ?? 0n,
    previewPresetKey: previewScope.presetKey,
    previewProfileKey: previewScope.profileKey,
    previewNodeIds: previewScope.nodeIds ?? [],
  }, authenticatedOptions());
}

export async function previewAdminClientSubscriptionTemplatePackageImport(packageJson: string): Promise<PreviewClientSubscriptionTemplatePackageImportResponse> {
  return adminManagementClient.previewClientSubscriptionTemplatePackageImport({ packageJson }, authenticatedOptions());
}

export async function importAdminClientSubscriptionTemplatePackage(packageJson: string): Promise<ImportClientSubscriptionTemplatePackageResponse> {
  return adminManagementClient.importClientSubscriptionTemplatePackage({ packageJson }, authenticatedOptions());
}

export async function createAdminProduct(product: ProductDraft): Promise<AdminProduct> {
  const response = await adminManagementClient.createProduct({ product }, authenticatedOptions());
  if (!response.product) {
    throw new Error("创建商品响应缺少商品信息");
  }
  return response.product;
}

export async function updateAdminProduct(productId: bigint, product: ProductDraft): Promise<AdminProduct> {
  const response = await adminManagementClient.updateProduct({ productId, product }, authenticatedOptions());
  if (!response.product) {
    throw new Error("更新商品响应缺少商品信息");
  }
  return response.product;
}

export async function cancelAdminOrder(orderNo: string, reason: string): Promise<AdminOrder> {
  const response = await adminManagementClient.cancelOrder({ orderNo, reason }, authenticatedOptions());
  if (!response.order) {
    throw new Error("取消订单响应缺少订单信息");
  }
  return response.order;
}

export async function setAdminUserStatus(userId: bigint, status: string): Promise<AdminUser> {
  const response = await adminManagementClient.setUserStatus({ userId, status }, authenticatedOptions());
  return requireUser(response.user, "更新用户状态响应缺少用户信息");
}

export async function setAdminUserRole(userId: bigint, adminRole: string): Promise<AdminUser> {
  const response = await adminManagementClient.setUserAdminRole({ userId, adminRole }, authenticatedOptions());
  return requireUser(response.user, "更新管理员角色响应缺少用户信息");
}

export async function adjustAdminUserWallet(userId: bigint, amountMinor: bigint, note: string, currency = "USD"): Promise<AdminUser> {
  const response = await adminManagementClient.adjustUserWallet(
    {
      userId,
      delta: create(MoneySchema, { amountMinor, currency }),
      note,
    },
    authenticatedOptions(),
  );
  return requireUser(response.user, "调整钱包响应缺少用户信息");
}

export async function setAdminUserMembership(
  userId: bigint,
  active: boolean,
  expiredAtUnixMs: bigint,
  policy: { activePolicies: string[]; maxSubscriptionExpiryOverrunDays: number; monthlySpendLimitMinor: bigint },
): Promise<AdminUser> {
  const response = await adminManagementClient.setUserMembership(
    {
      userId,
      active,
      expiredAtUnixMs,
      policy: create(MembershipPolicySchema, policy),
    },
    authenticatedOptions(),
  );
  return requireUser(response.user, "设置会员响应缺少用户信息");
}

function authenticatedOptions() {
  const token = adminAccessToken();
  if (!token) {
    throw new Error("请先配置管理员访问令牌");
  }
  return { headers: { Authorization: `Bearer ${token}` } };
}

function requireUser(user: AdminUser | undefined, message: string): AdminUser {
  if (!user) {
    throw new Error(message);
  }
  return user;
}

function normalizePublicConfig(config?: GetPublicConfigResponse): PublicConfig {
  const branding = normalizePublicBranding(config);
  return {
    siteDisplayName: branding.displayName,
    branding,
  };
}

function normalizePublicBranding(config?: GetPublicConfigResponse): MomentBranding {
  const fallback = runtimeBranding();
  const branding = config?.branding;
  const displayName = branding?.displayName?.trim() || config?.siteDisplayName?.trim() || fallback.displayName || "Moment";
  return {
    adminLogoUrl: branding?.adminLogoUrl?.trim() || fallback.adminLogoUrl,
    displayName,
    faviconUrl: branding?.faviconUrl?.trim() || fallback.faviconUrl,
    footerText: branding?.footerText?.trim() || fallback.footerText,
    supportEmail: branding?.supportEmail?.trim() || fallback.supportEmail,
    themeColor: branding?.themeColor?.trim() || fallback.themeColor || "#111827",
    userLogoUrl: branding?.userLogoUrl?.trim() || fallback.userLogoUrl,
  };
}
