import React from 'react';
import { Clock, Terminal, Save, CheckCircle2, ShieldCheck } from 'lucide-react';

export const ExamGuideView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="pb-5 border-b border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
          考前 48 小時終極指南
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          CCNA 200-301 v1.1 考場應試配速、Lab 排查 SOP 與官方六大領域自我驗收清單
        </p>
      </div>

      {/* 48 Hours Strategy Panel */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-sm font-semibold text-slate-100 mb-3">
          考前 48 小時核心策略：不做全新題，聚焦三大確認事項
        </h2>
        <ol className="text-xs text-slate-300 leading-relaxed space-y-2 list-decimal pl-4">
          <li>
            <strong className="text-slate-100">重跑錯題本與核心 Lab</strong>：針對 OSPF、VLAN Trunk、ACL、NAT 等配置盲點重敲指令，維持指令語法肌肉記憶。
          </li>
          <li>
            <strong className="text-slate-100">高頻翻卡快篩</strong>：快速過濾各模組重點卡片，鎖定協定埠號、Timer、AD 值與 WLAN 相關題型。
          </li>
          <li>
            <strong className="text-slate-100">考場證件確認</strong>：Pearson VUE 考場嚴格要求<strong className="text-slate-100">雙證件</strong>（主要證件：效期內護照或身分證；次要證件：健保卡 / 駕照 / 信用卡，須含英文姓名拼音或本人簽名）。
          </li>
        </ol>
      </div>

      {/* 4 Tactics Hairline Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-900">
        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 mb-2">
            <Clock className="h-4 w-4" />
            <span>考場配速原則</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-2">
            CCNA 正式考試<strong className="text-slate-100">沒有 Previous 返回按鈕</strong>，提交後即無法修改：
          </p>
          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
            <li>單選 / 多選題：控制在 <strong className="text-slate-200">60–90 秒 / 題</strong>。</li>
            <li>實作題（Labs）：預留 <strong className="text-slate-200">6–8 分鐘 / 題</strong>。</li>
          </ul>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
            <Terminal className="h-4 w-4" />
            <span>實作答題 SOP</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-2">
            進入實機題畫面建議依四步排查順序進行：
          </p>
          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
            <li><strong className="text-slate-200">摸底</strong>：先執行 <code>show run</code> 與 <code>show ip int br</code>。</li>
            <li><strong className="text-slate-200">防呆</strong>：確認介面 <code>no shut</code> 與 VLAN 已建立。</li>
            <li><strong className="text-slate-200">配置</strong>：逐項鍵入題目要求指令。</li>
            <li><strong className="text-slate-200">驗證</strong>：雙向 Ping 與 <code>show</code> 確認狀態。</li>
          </ul>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 mb-2">
            <Save className="h-4 w-4" />
            <span>實作題存檔步驟</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-2">
            未寫入 Startup Config 的組態可能無法被閱卷系統正確判定：
          </p>
          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
            <li>每完成一台設備配置，在特權模式（#）執行：</li>
            <li className="font-mono text-amber-400">copy run start 或 wr</li>
            <li>提交前再次確認每台設備均已存檔。</li>
          </ul>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 mb-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>多選題審題重點</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-2">
            多選題（Choose 2 / 3）約佔 15%–20%，答題前需確認：
          </p>
          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
            <li><strong className="text-slate-200">動詞要求</strong>：區分 Configure、Verify 與 Describe。</li>
            <li><strong className="text-slate-200">絕對詞警覺</strong>：留意 Always、Never、Only 等字眼。</li>
            <li><strong className="text-slate-200">協定層級</strong>：核對題目範圍屬 L2、L3 或 L4。</li>
          </ul>
        </div>
      </div>

      {/* 6 Domains Verification Matrix Table */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            CCNA 200-301 v1.1 官方 6 大領域自我驗收矩陣
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                <th className="py-3 px-4 w-1/4">考綱領域與權重</th>
                <th className="py-3 px-4 w-1/2">核心必備考點</th>
                <th className="py-3 px-4 w-1/4">關鍵驗證指令 (Verify CLI)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 leading-relaxed">
              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">1. Network Fundamentals</div>
                  <span className="text-[11px] font-mono text-sky-400">權重 20%</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• IPv4 VLSM Block Size 速算（含 /31 點對點與 /32 主機）</div>
                  <div>• IPv6 縮寫規範（RFC 5952）、分類（Global 2000::/3, Link-Local fe80::/10）</div>
                  <div>• TCP 三向交握、常見 Port 埠號、單模 (SMF) vs 多模 (MMF) 光纖</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>show version</div>
                  <div>show interfaces [status]</div>
                  <div>show ipv6 interface brief</div>
                </td>
              </tr>

              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">2. Network Access</div>
                  <span className="text-[11px] font-mono text-sky-400">權重 20%</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• 802.1Q Trunk 封裝、Native VLAN 不打標與安全隔離</div>
                  <div>• Rapid PVST+ 根橋選舉（最低 Priority &gt; 最低 MAC）、PortFast / BPDU Guard</div>
                  <div>• EtherChannel 模式匹配（LACP active/passive vs PAgP desirable/auto）</div>
                  <div>• WLC 與 AP 架構（Split-MAC、CAPWAP、WPA3-SAE Dragonfly 握手）</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>show vlan brief</div>
                  <div>show interfaces trunk</div>
                  <div>show spanning-tree vlan X</div>
                  <div>show etherchannel summary</div>
                </td>
              </tr>

              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">3. IP Connectivity</div>
                  <span className="text-[11px] font-mono text-emerald-400 font-semibold">權重 25%（最高）</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• 路由仲裁順序：<strong className="text-slate-100">最長前綴匹配 (LPM) &gt; AD 值 &gt; Metric</strong></div>
                  <div>• 靜態路由（下一跳 IP vs 出介面）、浮動靜態路由備援設計</div>
                  <div>• Single-Area OSPFv2/v3 鄰居 7 大必要條件、DR/BDR 選舉（非搶佔性）、Cost 計算</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>show ip route [prefix]</div>
                  <div>show ip ospf neighbor</div>
                  <div>show ip ospf interface brief</div>
                  <div>show standby brief</div>
                </td>
              </tr>

              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">4. IP Services</div>
                  <span className="text-[11px] font-mono text-sky-400">權重 10%</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• NAT / PAT 轉換邏輯（overload 關鍵字、Inside Local vs Inside Global）</div>
                  <div>• DHCP DORA 四步驟、跨網段 ip helper-address（轉單播至 UDP 67）</div>
                  <div>• NTP Stratum 階層、Syslog 嚴重度等級（0 Emergency ~ 7 Debugging）、QoS CoS (L2) vs DSCP (L3)</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>show ip nat translations</div>
                  <div>show ip dhcp binding</div>
                  <div>show ntp status</div>
                  <div>show logging</div>
                </td>
              </tr>

              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">5. Security Fundamentals</div>
                  <span className="text-[11px] font-mono text-sky-400">權重 15%</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• Layer 2 防禦四件套：Port Security（Protect / Restrict / Shutdown）、DHCP Snooping、DAI、IPSG</div>
                  <div>• ACL 匹配規則（Top-Down 逐條比對、末端隱含 Deny Any、Standard 靠目的 vs Extended 靠來源）</div>
                  <div>• AAA 架構（TACACS+ TCP 49 全加密 vs RADIUS UDP 1812 密碼加密）、SSH 安全登入配置</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>show port-security interface</div>
                  <div>show ip dhcp snooping binding</div>
                  <div>show ip arp inspection</div>
                  <div>show access-lists</div>
                </td>
              </tr>

              <tr className="hover:bg-slate-800/20">
                <td className="py-3.5 px-4 align-top">
                  <div className="font-semibold text-slate-100">6. Automation &amp; Programmability</div>
                  <span className="text-[11px] font-mono text-sky-400">權重 10%</span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 space-y-1 align-top">
                  <div>• Controller-Based SDN 架構（Catalyst Center / DNA-C）、三平面職責（Control vs Data vs Management）</div>
                  <div>• 北向 API（REST / JSON）vs 南向 API（NETCONF XML/SSH 830, RESTCONF HTTPS 443）</div>
                  <div>• REST API CRUD 動詞映射與 HTTP 狀態碼（200 OK, 201 Created, 401 Unauthorized, 404 Not Found）</div>
                  <div>• 自動化組態工具定位（Ansible: Agentless / Push / YAML vs Terraform: IaC / HCL）</div>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-400 space-y-1 align-top">
                  <div>curl / Postman API 呼叫</div>
                  <div>JSON / YAML 語法校驗</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
