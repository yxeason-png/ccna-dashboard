import { Question, WrongBookRecord, WrongBookStore, WeaknessKeywordEntry } from '../types';
import { TAKEAWAYS_DATA } from '../data/takeawaysData';
import { COMPARE_MODULES } from '../data/compareData';
import { LAB_MODULES } from '../data/labsData';
import { PITFALL_MODULES } from '../data/pitfallsData';
import { detectConcept } from './quizUtils';

export interface PrecisionKeywordRule {
  id: string;
  keyword: string;
  searchQuery: string;
  moduleId: number;
  patterns: [string, number][];
}

/**
 * Word-boundary-aware matcher so short ASCII acronyms (e.g. "ad", "ef", "ah", "ip")
 * do not falsely trigger inside unrelated English words ("address", "default").
 */
export function matchesToken(text: string, token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed) return false;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startsAlphaNum = /^[a-z0-9]/i.test(trimmed);
  const endsAlphaNum = /[a-z0-9]$/i.test(trimmed);
  const pattern = `${startsAlphaNum ? '(?:^|[^a-z0-9])' : ''}${escaped}${endsAlphaNum ? '(?:$|[^a-z0-9])' : ''}`;
  return new RegExp(pattern, 'i').test(text);
}

/**
 * High-precision CCNA 200-301 v1.1 atomic keyword rules mapped directly to searchable study terms.
 */
export const PRECISION_KEYWORD_RULES: PrecisionKeywordRule[] = [
  // ── Module 0: Network Fundamentals ──
  {
    id: 'late-collision-duplex',
    keyword: 'Late Collision / 雙工不匹配',
    searchQuery: 'Collision',
    moduleId: 0,
    patterns: [
      ['late collision', 12], ['late collisions', 12], ['duplex mismatch', 10],
      ['half-duplex', 8], ['full-duplex', 7], ['csma/cd', 9], ['100-meter', 7], ['duplex', 6]
    ]
  },
  {
    id: 'fiber-optics',
    keyword: '單模 / 多模光纖 (SMF vs MMF)',
    searchQuery: '光纖',
    moduleId: 0,
    patterns: [
      ['single-mode', 10], ['multimode', 10], ['smf', 9], ['mmf', 9],
      ['9-micron', 10], ['50-micron', 8], ['1000base-lx', 9], ['1000base-sx', 9], ['光纖', 7], ['fiber', 6]
    ]
  },
  {
    id: 'cabling-poe',
    keyword: '纜線規格與 PoE (802.3af/at/bt)',
    searchQuery: 'PoE',
    moduleId: 0,
    patterns: [
      ['poe', 9], ['802.3af', 10], ['802.3at', 10], ['802.3bt', 10],
      ['straight-through', 9], ['crossover', 9], ['cat5e', 8], ['cat6a', 8], ['utp', 7]
    ]
  },
  {
    id: 'ipv4-vlsm-subnetting',
    keyword: 'IPv4 子網劃分與 VLSM',
    searchQuery: 'VLSM',
    moduleId: 0,
    patterns: [
      ['vlsm', 10], ['subnet mask', 9], ['usable host', 9], ['usable hosts', 9],
      ['wildcard mask', 9], ['block size', 8], ['cidr', 7], ['/26', 6], ['/27', 6], ['/28', 6], ['/29', 6], ['/30', 6], ['子網', 6]
    ]
  },
  {
    id: 'ipv4-special-ranges',
    keyword: 'RFC 1918 / APIPA / RFC 3021 (/31)',
    searchQuery: 'APIPA',
    moduleId: 0,
    patterns: [
      ['rfc 3021', 12], ['/31', 9], ['rfc 1918', 10], ['apipa', 10], ['169.254', 10],
      ['private ip', 8], ['127.0.0.1', 8], ['loopback', 6], ['私有位址', 8]
    ]
  },
  {
    id: 'ipv6-eui64-slaac',
    keyword: 'IPv6 EUI-64 與 SLAAC',
    searchQuery: 'EUI-64',
    moduleId: 0,
    patterns: [
      ['eui-64', 12], ['slaac', 12], ['fffe', 10], ['router advertisement', 9],
      ['solicited-node', 10], ['ndp', 8], ['stateless', 6]
    ]
  },
  {
    id: 'ipv6-addressing',
    keyword: 'IPv6 位址類型與縮寫規則',
    searchQuery: 'IPv6',
    moduleId: 0,
    patterns: [
      ['ff02::1', 10], ['ff02::2', 10], ['ff02::', 9], ['fe80::', 10], ['link-local', 8],
      ['2001:', 7], ['fc00::', 9], ['fd00::', 9], ['compressed form', 9], ['unique local', 9], ['global unicast', 9], ['ipv6', 5]
    ]
  },
  {
    id: 'tcp-udp-osi',
    keyword: 'TCP/UDP 埠號與 OSI 封裝',
    searchQuery: 'TCP',
    moduleId: 0,
    patterns: [
      ['three-way handshake', 11], ['syn-ack', 10], ['tcp', 6], ['udp', 6],
      ['pdu', 8], ['encapsulation', 7], ['segment', 6], ['osi', 6], ['三向交握', 10], ['windowing', 8]
    ]
  },
  {
    id: 'cloud-virtualization',
    keyword: '虛擬化 Hypervisor 與雲端架構',
    searchQuery: 'Hypervisor',
    moduleId: 0,
    patterns: [
      ['hypervisor', 11], ['esxi', 9], ['type 1', 8], ['type 2', 8], ['container', 8], ['containers', 8],
      ['docker', 9], ['iaas', 9], ['paas', 9], ['saas', 9], ['hybrid cloud', 10], ['虛擬化', 8]
    ]
  },
  {
    id: 'topology-arp-dns',
    keyword: 'Spine-Leaf 拓撲 / ARP / DNS',
    searchQuery: 'ARP',
    moduleId: 0,
    patterns: [
      ['spine-leaf', 11], ['spine', 8], ['leaf', 8], ['full mesh', 9],
      ['arp request', 10], ['arp cache', 10], ['default gateway', 8], ['arp', 7], ['mx record', 9], ['dns', 6]
    ]
  },

  // ── Module 1: Network Access ──
  {
    id: 'native-vlan-trunk',
    keyword: '802.1Q Trunk 與 Native VLAN',
    searchQuery: 'Native VLAN',
    moduleId: 1,
    patterns: [
      ['native vlan', 12], ['802.1q', 10], ['allowed vlan', 9], ['vlan hopping', 11],
      ['tag native', 10], ['trunk', 6], ['voice vlan', 9]
    ]
  },
  {
    id: 'dtp-vtp',
    keyword: 'DTP 協商模式與 VTP',
    searchQuery: 'DTP',
    moduleId: 1,
    patterns: [
      ['dtp', 11], ['nonegotiate', 10], ['dynamic auto', 10], ['dynamic desirable', 10],
      ['vtp', 10], ['transparent', 7], ['revision number', 9]
    ]
  },
  {
    id: 'stp-root-election',
    keyword: 'STP/RSTP 根橋選舉與埠角色',
    searchQuery: 'STP',
    moduleId: 1,
    patterns: [
      ['root bridge', 10], ['bridge priority', 10], ['alternate port', 10], ['backup port', 10],
      ['root port', 9], ['designated port', 9], ['rstp', 8], ['802.1w', 10], ['24576', 9], ['28672', 9], ['stp', 6], ['spanning-tree', 6]
    ]
  },
  {
    id: 'stp-guards-portfast',
    keyword: 'BPDU Guard / Root Guard / PortFast',
    searchQuery: 'BPDU',
    moduleId: 1,
    patterns: [
      ['bpdu guard', 12], ['bpduguard', 12], ['root guard', 12], ['loop guard', 12],
      ['portfast', 10], ['superior bpdu', 11], ['err-disabled', 8], ['errdisable', 8]
    ]
  },
  {
    id: 'etherchannel-lacp-pagp',
    keyword: 'EtherChannel (LACP vs PAgP)',
    searchQuery: 'EtherChannel',
    moduleId: 1,
    patterns: [
      ['etherchannel', 11], ['lacp', 10], ['pagp', 10], ['802.3ad', 10],
      ['channel-group', 10], ['port-channel', 9], ['min-links', 10], ['(su)', 9]
    ]
  },
  {
    id: 'wlc-capwap-splitmac',
    keyword: 'WLC Split-MAC 與 CAPWAP 隧道',
    searchQuery: 'CAPWAP',
    moduleId: 1,
    patterns: [
      ['capwap', 12], ['split-mac', 12], ['lightweight', 9], ['autonomous', 9],
      ['wlc', 9], ['5246', 10], ['5247', 10], ['flexconnect', 11], ['oeap', 10]
    ]
  },
  {
    id: 'wireless-security-rf',
    keyword: 'WPA2/WPA3-SAE 與無線通道/漫遊',
    searchQuery: 'WPA3',
    moduleId: 1,
    patterns: [
      ['wpa3', 11], ['wpa2', 9], ['sae', 10], ['dragonfly', 11], ['802.11', 8],
      ['2.4 ghz', 9], ['5 ghz', 9], ['channels 1, 6, and 11', 11], ['roaming', 9],
      ['reassociation', 10], ['rrm', 9], ['rssi', 9], ['band select', 10], ['aaa override', 10], ['ssid', 7]
    ]
  },
  {
    id: 'cdp-lldp-switching',
    keyword: 'CDP / LLDP 探索與 CAM 轉發',
    searchQuery: 'CDP',
    moduleId: 1,
    patterns: [
      ['cdp', 10], ['lldp', 10], ['802.1ab', 10], ['tlv', 9],
      ['mac address table', 9], ['cam table', 9], ['unknown unicast', 10], ['flooding', 7]
    ]
  },

  // ── Module 2: IP Connectivity ──
  {
    id: 'routing-lpm-ad',
    keyword: '路由仲裁 (LPM / AD / Metric)',
    searchQuery: 'AD',
    moduleId: 2,
    patterns: [
      ['longest prefix match', 12], ['lpm', 10], ['administrative distance', 11],
      ['ad', 7], ['show ip route', 8], ['rib', 8], ['fib', 8], ['metric', 6]
    ]
  },
  {
    id: 'static-floating-route',
    keyword: '靜態路由與浮動靜態路由',
    searchQuery: '靜態路由',
    moduleId: 2,
    patterns: [
      ['floating static', 12], ['static route', 10], ['default route', 9],
      ['0.0.0.0 0.0.0.0', 10], ['gateway of last resort', 10], ['s*', 9], ['浮動靜態', 11]
    ]
  },
  {
    id: 'ospf-exstart-states',
    keyword: 'OSPF 狀態機 (ExStart / 2-Way / MTU)',
    searchQuery: 'ExStart',
    moduleId: 2,
    patterns: [
      ['exstart', 12], ['2-way', 10], ['exchange', 7], ['loading', 6], ['mtu', 9],
      ['duplicate router', 10], ['stuck in', 9]
    ]
  },
  {
    id: 'ospf-neighbor-dr',
    keyword: 'OSPF 鄰居條件 / DR-BDR / Router-ID',
    searchQuery: 'OSPF',
    moduleId: 2,
    patterns: [
      ['dr/bdr', 11], ['224.0.0.5', 10], ['224.0.0.6', 10], ['router-id', 9], ['router id', 9],
      ['hello and dead', 11], ['area 0', 8], ['ospfv3', 9], ['ospfv2', 9], ['ospf', 6]
    ]
  },
  {
    id: 'ospf-cost-passive',
    keyword: 'OSPF Cost / Passive / Default-Info',
    searchQuery: 'reference-bandwidth',
    moduleId: 2,
    patterns: [
      ['reference-bandwidth', 12], ['passive-interface', 11], ['default-information originate', 12],
      ['ip ospf cost', 11], ['lsa', 8], ['auto-cost', 11]
    ]
  },
  {
    id: 'inter-vlan-roas-svi',
    keyword: '跨 VLAN 路由 (ROAS / SVI)',
    searchQuery: 'ROAS',
    moduleId: 2,
    patterns: [
      ['router-on-a-stick', 12], ['roas', 11], ['subinterface', 10], ['encapsulation dot1q', 10],
      ['svi', 10], ['interface vlan', 10], ['ip routing', 9]
    ]
  },
  {
    id: 'fhrp-hsrp-vrrp',
    keyword: 'FHRP 備援 (HSRP / VRRP / GLBP)',
    searchQuery: 'HSRP',
    moduleId: 2,
    patterns: [
      ['hsrp', 10], ['vrrp', 10], ['glbp', 10], ['fhrp', 10], ['standby preempt', 12],
      ['standby', 8], ['0000.0c07.ac', 12], ['0000.5e00.01', 12], ['0000.0c9f.f', 12], ['virtual mac', 9]
    ]
  },

  // ── Module 3: IP Services ──
  {
    id: 'nat-pat-overload',
    keyword: 'NAT / PAT Overload 位址轉換',
    searchQuery: 'NAT',
    moduleId: 3,
    patterns: [
      ['inside local', 11], ['inside global', 11], ['outside local', 10], ['outside global', 10],
      ['overload', 10], ['pat', 9], ['static nat', 10], ['dynamic nat', 10], ['ip nat inside', 10], ['nat', 6]
    ]
  },
  {
    id: 'dhcp-dora-relay',
    keyword: 'DHCP DORA 與 Relay (ip helper-address)',
    searchQuery: 'DHCP',
    moduleId: 3,
    patterns: [
      ['ip helper-address', 12], ['dora', 11], ['giaddr', 11], ['udp 67', 9], ['udp 68', 9],
      ['option 43', 11], ['option 150', 11], ['option 66', 10], ['dhcp relay', 11], ['dhcp', 6]
    ]
  },
  {
    id: 'ntp-stratum',
    keyword: 'NTP 時間同步與 Stratum',
    searchQuery: 'NTP',
    moduleId: 3,
    patterns: [
      ['ntp master', 11], ['stratum', 11], ['ntp', 9], ['udp 123', 10], ['synchronized', 7]
    ]
  },
  {
    id: 'syslog-severity',
    keyword: 'Syslog 嚴重度等級 (0–7)',
    searchQuery: 'Syslog',
    moduleId: 3,
    patterns: [
      ['syslog', 11], ['logging trap', 11], ['severity', 9], ['udp 514', 10],
      ['emergency', 7], ['debugging', 7]
    ]
  },
  {
    id: 'snmpv3-monitoring',
    keyword: 'SNMPv3 (authPriv / USM / Inform)',
    searchQuery: 'SNMP',
    moduleId: 3,
    patterns: [
      ['snmpv3', 12], ['snmpv2c', 10], ['snmp', 8], ['authpriv', 11], ['authnopriv', 11],
      ['getbulk', 10], ['inform', 8], ['mib', 8], ['oid', 8], ['usm', 9]
    ]
  },
  {
    id: 'qos-dscp-shaping',
    keyword: 'QoS (DSCP EF / Policing vs Shaping)',
    searchQuery: 'QoS',
    moduleId: 3,
    patterns: [
      ['qos', 10], ['dscp', 10], ['cos', 9], ['expedited forwarding', 12], ['ef', 8],
      ['af31', 10], ['policing', 10], ['shaping', 10], ['trust boundary', 11]
    ]
  },

  // ── Module 4: Security Fundamentals ──
  {
    id: 'port-security',
    keyword: 'Port Security 與違規模式',
    searchQuery: 'Port Security',
    moduleId: 4,
    patterns: [
      ['port security', 12], ['port-security', 12], ['sticky', 10], ['violation', 8],
      ['protect', 6], ['restrict', 6], ['cam overflow', 10], ['mac flooding', 10]
    ]
  },
  {
    id: 'dhcp-snooping-dai',
    keyword: 'DHCP Snooping 與 DAI 防護',
    searchQuery: 'Snooping',
    moduleId: 4,
    patterns: [
      ['dhcp snooping', 12], ['dynamic arp inspection', 12], ['dai', 10],
      ['arp spoofing', 10], ['untrusted', 9], ['snooping binding', 11], ['ipsg', 10]
    ]
  },
  {
    id: 'acl-filtering',
    keyword: 'ACL (Standard / Extended / Implicit Deny)',
    searchQuery: 'ACL',
    moduleId: 4,
    patterns: [
      ['access-list', 10], ['standard acl', 11], ['extended acl', 11], ['named acl', 10],
      ['implicit deny', 12], ['ip access-group', 11], ['access-class', 11], ['acl', 7]
    ]
  },
  {
    id: 'aaa-tacacs-radius',
    keyword: 'AAA (TACACS+ vs RADIUS)',
    searchQuery: 'TACACS',
    moduleId: 4,
    patterns: [
      ['tacacs+', 12], ['tacacs', 11], ['radius', 11], ['tcp 49', 10], ['udp 1812', 10],
      ['aaa', 8], ['accounting', 7], ['authorization', 7]
    ]
  },
  {
    id: '8021x-passwords-ssh',
    keyword: '802.1X / 密碼雜湊 (Type 9) / SSH',
    searchQuery: '802.1X',
    moduleId: 4,
    patterns: [
      ['802.1x', 12], ['supplicant', 10], ['authenticator', 10], ['algorithm-type scrypt', 12],
      ['type 9', 10], ['type 8', 10], ['type 7', 10], ['type 5', 9], ['enable secret', 10],
      ['service password-encryption', 10], ['transport input ssh', 10], ['mfa', 9]
    ]
  },
  {
    id: 'vpn-ipsec-threats',
    keyword: 'IPsec VPN (Tunnel / ESP / AH) 與威脅防禦',
    searchQuery: 'IPsec',
    moduleId: 4,
    patterns: [
      ['ipsec', 11], ['tunnel mode', 11], ['transport mode', 11], ['esp', 9], ['ah', 8],
      ['ike', 9], ['site-to-site', 9], ['vpn', 7], ['symmetric', 8], ['asymmetric', 8],
      ['phishing', 10], ['ransomware', 10], ['social engineering', 10], ['ips', 7], ['ids', 7]
    ]
  },

  // ── Module 5: Automation & Programmability ──
  {
    id: 'sdn-dnac-planes',
    keyword: 'SDN 三平面與 Cisco DNA / Catalyst Center',
    searchQuery: 'DNA',
    moduleId: 5,
    patterns: [
      ['dna center', 12], ['catalyst center', 12], ['sdn', 10], ['intent-based', 10],
      ['control plane', 9], ['data plane', 9], ['management plane', 9], ['assurance', 9], ['lisp', 9], ['vxlan', 9]
    ]
  },
  {
    id: 'rest-api-http-codes',
    keyword: 'REST API 動詞與 HTTP 狀態碼 (401/403/201)',
    searchQuery: 'REST',
    moduleId: 5,
    patterns: [
      ['rest api', 11], ['northbound', 10], ['southbound', 10], ['401', 10], ['403', 10],
      ['201', 9], ['204', 10], ['404', 8], ['500', 8], ['crud', 9], ['postman', 9], ['rest', 6]
    ]
  },
  {
    id: 'data-formats-netconf',
    keyword: 'JSON / YAML / NETCONF / RESTCONF / YANG',
    searchQuery: 'NETCONF',
    moduleId: 5,
    patterns: [
      ['netconf', 12], ['restconf', 12], ['yang', 11], ['tcp 830', 11],
      ['json', 8], ['yaml', 9], ['xml', 8], ['json.loads', 10]
    ]
  },
  {
    id: 'ansible-terraform-iac',
    keyword: 'Ansible / Terraform (IaC) / Puppet / Chef',
    searchQuery: 'Ansible',
    moduleId: 5,
    patterns: [
      ['ansible', 12], ['playbook', 10], ['agentless', 10], ['terraform', 12],
      ['iac', 10], ['puppet', 10], ['chef', 10], ['netmiko', 10], ['inventory', 8]
    ]
  }
];

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ');
}

/**
 * Counts how many items across Takeaways, Compare Tables, IOS Labs, Pitfalls, and Quiz Bank
 * actually match a given keyword search query or rule.
 */
export function countKeywordResources(searchQuery: string, allQuestions: Question[], rule?: PrecisionKeywordRule) {
  const kw = searchQuery.toLowerCase();

  let takeaways = 0;
  for (const mod of TAKEAWAYS_DATA) {
    for (const c of mod.cards) {
      const text = `${c.question} ${stripHtml(c.answer)}`.toLowerCase();
      if (text.includes(kw)) takeaways++;
    }
  }

  let tables = 0;
  for (const mod of COMPARE_MODULES) {
    for (const tbl of mod.tables) {
      const hitTitle = tbl.title.toLowerCase().includes(kw);
      const hitRow = tbl.rows.some(r => r.some(cell => stripHtml(cell).toLowerCase().includes(kw)));
      if (hitTitle || hitRow) tables++;
    }
  }

  let labs = 0;
  for (const mod of LAB_MODULES) {
    for (const lab of mod.items) {
      if (
        lab.title.toLowerCase().includes(kw) ||
        lab.cfg.toLowerCase().includes(kw) ||
        lab.verify.toLowerCase().includes(kw)
      ) {
        labs++;
      }
    }
  }

  let pitfalls = 0;
  for (const mod of PITFALL_MODULES) {
    for (const pit of mod.items) {
      if (
        pit.title.toLowerCase().includes(kw) ||
        pit.scenario.toLowerCase().includes(kw) ||
        stripHtml(pit.solution).toLowerCase().includes(kw) ||
        pit.mnemonic.toLowerCase().includes(kw)
      ) {
        pitfalls++;
      }
    }
  }

  const quizTotal = allQuestions.filter(q => questionMatchesKeyword(q, rule ? rule.id : searchQuery)).length;

  return { takeaways, tables, labs, pitfalls, quizTotal };
}

/**
 * Checks whether a question matches a precision keyword rule ID or arbitrary search query.
 */
export function questionMatchesKeyword(
  q: { q: string; e?: string; o?: string[]; m?: number },
  keywordIdOrQuery: string
): boolean {
  const rule = PRECISION_KEYWORD_RULES.find(
    r => r.id === keywordIdOrQuery || r.keyword === keywordIdOrQuery || r.searchQuery.toLowerCase() === keywordIdOrQuery.toLowerCase()
  );
  const fullText = `${q.q} ${(q.o || []).join(' ')} ${q.e || ''}`;

  if (rule) {
    let score = 0;
    for (const [token, weight] of rule.patterns) {
      if (matchesToken(fullText, token)) {
        score += weight;
      }
    }
    if (score >= 8) return true;
    // Also check direct searchQuery match within same module
    if (typeof q.m === 'number' && q.m === rule.moduleId && matchesToken(fullText, rule.searchQuery)) {
      return true;
    }
    return false;
  }

  return matchesToken(fullText, keywordIdOrQuery) || fullText.toLowerCase().includes(keywordIdOrQuery.toLowerCase());
}

/**
 * Extracts the top 1-2 most specific matching precision keywords for a single wrong question record.
 */
export function extractMatchedKeywordsForRecord(record: WrongBookRecord): {
  rule: PrecisionKeywordRule;
  score: number;
  matchedTerms: string[];
}[] {
  const text = `${record.q} ${record.e} ${record.correct}`;
  const scored: { rule: PrecisionKeywordRule; score: number; matchedTerms: string[] }[] = [];

  for (const rule of PRECISION_KEYWORD_RULES) {
    let score = 0;
    const matchedTerms: string[] = [];

    for (const [token, weight] of rule.patterns) {
      if (matchesToken(text, token)) {
        score += weight;
        matchedTerms.push(token);
      }
    }

    if (matchedTerms.length > 0) {
      // Bonus for matching the question's own CCNA module
      if (rule.moduleId === record.m) {
        score += 4;
      }
      if (score >= 8) {
        scored.push({ rule, score, matchedTerms });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Return top match, plus second match only if strongly relevant (>= 70% of top score and >= 12)
  if (scored.length === 0) return [];
  const primary = scored[0];
  const results = [primary];
  if (scored.length > 1 && scored[1].score >= Math.max(12, primary.score * 0.72)) {
    results.push(scored[1]);
  }
  return results;
}

/**
 * Builds a complete, ranked keyword-level weakness report from the user's wrongbook.
 */
export function buildWeaknessKeywordReport(
  wrongbook: WrongBookStore,
  allQuestions: Question[]
): WeaknessKeywordEntry[] {
  const map = new Map<
    string,
    {
      rule: PrecisionKeywordRule;
      conceptName: string;
      unresolved: number;
      totalWrongs: number;
      matchedTerms: Set<string>;
      records: { key: string; record: WrongBookRecord }[];
    }
  >();

  Object.entries(wrongbook).forEach(([key, record]) => {
    const matches = extractMatchedKeywordsForRecord(record);
    const conceptName = detectConcept(record, record.m);

    if (matches.length === 0) {
      // Fallback to module-level concept entry if no atomic rule triggered
      const fallbackId = `concept-${record.m}-${conceptName.slice(0, 12)}`;
      const fallbackRule: PrecisionKeywordRule = {
        id: fallbackId,
        keyword: conceptName.split('(')[0].trim(),
        searchQuery: conceptName.match(/\(([^/)]+)/)?.[1]?.trim() || conceptName.slice(4, 10),
        moduleId: record.m,
        patterns: []
      };
      const existing = map.get(fallbackId);
      if (!existing) {
        map.set(fallbackId, {
          rule: fallbackRule,
          conceptName,
          unresolved: record.resolved ? 0 : 1,
          totalWrongs: record.count || 1,
          matchedTerms: new Set(),
          records: [{ key, record }]
        });
      } else {
        existing.totalWrongs += record.count || 1;
        if (!record.resolved) existing.unresolved += 1;
        existing.records.push({ key, record });
      }
      return;
    }

    matches.forEach(({ rule, matchedTerms }) => {
      const existing = map.get(rule.id);
      if (!existing) {
        map.set(rule.id, {
          rule,
          conceptName,
          unresolved: record.resolved ? 0 : 1,
          totalWrongs: record.count || 1,
          matchedTerms: new Set(matchedTerms),
          records: [{ key, record }]
        });
      } else {
        existing.totalWrongs += record.count || 1;
        if (!record.resolved) existing.unresolved += 1;
        matchedTerms.forEach(t => existing.matchedTerms.add(t));
        if (!existing.records.some(r => r.key === key)) {
          existing.records.push({ key, record });
        }
      }
    });
  });

  const entries: WeaknessKeywordEntry[] = Array.from(map.values()).map(item => {
    const severity = item.unresolved * 3 + item.totalWrongs * 1.5;
    const resources = countKeywordResources(item.rule.searchQuery, allQuestions, item.rule.patterns.length > 0 ? item.rule : undefined);

    return {
      id: item.rule.id,
      keyword: item.rule.keyword,
      searchQuery: item.rule.searchQuery,
      moduleId: item.rule.moduleId,
      conceptName: item.conceptName,
      unresolved: item.unresolved,
      totalWrongs: item.totalWrongs,
      severity,
      matchedTerms: Array.from(item.matchedTerms).slice(0, 6),
      records: item.records.sort((a, b) => (b.record.count || 1) - (a.record.count || 1)),
      resources
    };
  });

  return entries.sort(
    (a, b) => b.unresolved - a.unresolved || b.severity - a.severity || b.totalWrongs - a.totalWrongs
  );
}
