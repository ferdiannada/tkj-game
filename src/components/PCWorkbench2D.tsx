import { useState } from 'react';
import { PARTS_CATALOG, SLOT_LABELS } from '../../shared/pcCatalog.js';
import type { SlotId } from '../../shared/types.js';
import { ChassisFan2D } from './HardwareArt2D.js';

interface PCWorkbench2DProps {
  roundNumber: number;
  installedPartIds: string[];
  selectedPartId: string | null;
  draggedPartId: string | null;
  poweredOn: boolean;
  disabled?: boolean;
  onSlotDropOrClick: (slotId: SlotId, partIdOverride?: string) => void;
}

interface SlotRect {
  slotId: SlotId;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

const SLOT_RECTS: SlotRect[] = [
  { slotId: 'slot-motherboard', x: 100, y: 64, w: 286, h: 336, label: 'Motherboard ATX' },
  { slotId: 'slot-cpu', x: 164, y: 95, w: 100, h: 96, label: 'Soket CPU' },
  { slotId: 'slot-ram', x: 272, y: 94, w: 64, h: 132, label: 'Slot RAM DDR5' },
  { slotId: 'slot-m2', x: 152, y: 200, w: 112, h: 38, label: 'Slot M.2 NVMe' },
  { slotId: 'slot-gpu', x: 52, y: 242, w: 242, h: 50, label: 'Slot PCIe x16' },
  { slotId: 'slot-pcie-x4', x: 52, y: 300, w: 156, h: 40, label: 'Slot PCIe x4' },
  { slotId: 'slot-sata', x: 398, y: 262, w: 76, h: 118, label: 'Braket SATA 2.5"' },
  { slotId: 'slot-psu', x: 50, y: 418, w: 194, h: 94, label: 'Ruang PSU' },
  { slotId: 'slot-cables', x: 344, y: 120, w: 46, h: 205, label: 'Konektor Kabel' },
];

export function PCWorkbench2D({
  roundNumber,
  installedPartIds,
  selectedPartId,
  draggedPartId,
  poweredOn,
  disabled = false,
  onSlotDropOrClick,
}: PCWorkbench2DProps) {
  const [zoomBoard, setZoomBoard] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<SlotId | null>(null);

  const activePartId = draggedPartId || selectedPartId;

  const moboId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'motherboard');
  const moboVariant =
    moboId === 'mobo_creator' ? 'creator' : moboId === 'mobo_server' ? 'server' : 'b760';

  const cpuId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'cpu');
  const pasteInstalled = installedPartIds.includes('thermal_paste');
  const coolerId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'cooler');
  const ramId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'ram');
  const ssdId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'ssd');
  const sataId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'sata_ssd');
  const gpuId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'gpu');
  const nicId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'nic');
  const psuId = installedPartIds.find((id) => PARTS_CATALOG[id]?.category === 'psu');
  const cablesInstalled = installedPartIds.some((id) => PARTS_CATALOG[id]?.category === 'cables');

  const occupiedNonCpuSlots = new Set<SlotId>();
  installedPartIds.forEach((id) => {
    const part = PARTS_CATALOG[id];
    if (!part) return;
    if (part.targetSlot === 'slot-cpu') {
      if (coolerId) occupiedNonCpuSlots.add('slot-cpu');
    } else {
      occupiedNonCpuSlots.add(part.targetSlot);
    }
  });

  const visibleSlots = SLOT_RECTS.filter((slot) => {
    if (disabled || poweredOn || !activePartId) return false;
    const isBoardSlot =
      slot.slotId === 'slot-cpu' ||
      slot.slotId === 'slot-ram' ||
      slot.slotId === 'slot-m2' ||
      slot.slotId === 'slot-gpu' ||
      slot.slotId === 'slot-pcie-x4' ||
      slot.slotId === 'slot-cables';
    if (isBoardSlot && !moboId) return false;
    if (slot.slotId === 'slot-sata' && roundNumber !== 3) return false;
    return !occupiedNonCpuSlots.has(slot.slotId);
  });

  const viewBox = zoomBoard ? '76 46 340 345' : '0 0 760 560';

  return (
    <div className="viewport-stage-2d" aria-label="Meja perakitan PC 2D interaktif">
      <div className="workbench-2d-toolbar">
        <div className="camera-bar" role="group" aria-label="Tampilan meja perakitan">
          <button
            type="button"
            className="camera-btn"
            aria-pressed={!zoomBoard}
            onClick={() => setZoomBoard(false)}
          >
            Tampilan Penuh
          </button>
          <button
            type="button"
            className="camera-btn"
            aria-pressed={zoomBoard}
            onClick={() => setZoomBoard(true)}
          >
            Zoom Motherboard
          </button>
        </div>

        <span className="workbench-status-badge">
          {poweredOn
            ? 'PC Menyala Normal (POST OK)'
            : activePartId
              ? `Aktif: ${PARTS_CATALOG[activePartId]?.shortName}`
              : 'Pilih komponen di kanan'}
        </span>
      </div>

      <svg
        viewBox={viewBox}
        className="workbench-2d-svg"
        role="img"
        aria-label="Diagram casing PC dan komponen perangkat keras interaktif"
      >
        <defs>
          <linearGradient id="desk-surface" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e4e9f0" />
            <stop offset="100%" stopColor="#cfd7e3" />
          </linearGradient>
          <linearGradient id="steel-chassis" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#283548" />
            <stop offset="50%" stopColor="#1d2736" />
            <stop offset="100%" stopColor="#141c27" />
          </linearGradient>
          <linearGradient id="alu-brushed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="copper-pipe" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e28d5b" />
            <stop offset="50%" stopColor="#b85b2c" />
            <stop offset="100%" stopColor="#8e3e19" />
          </linearGradient>
          <linearGradient id="mobo-pcb-b760" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b2430" />
            <stop offset="100%" stopColor="#121922" />
          </linearGradient>
          <linearGradient id="mobo-pcb-creator" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b1f27" />
            <stop offset="100%" stopColor="#11141a" />
          </linearGradient>
          <linearGradient id="mobo-pcb-server" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#122b23" />
            <stop offset="100%" stopColor="#0b1d17" />
          </linearGradient>
        </defs>

        {/* Workshop Desk & ESD Mat */}
        <rect x="0" y="0" width="760" height="560" fill="url(#desk-surface)" />
        <rect x="14" y="12" width="732" height="536" rx="12" fill="#212d37" stroke="#334155" strokeWidth="2" />
        <rect x="24" y="22" width="712" height="516" rx="8" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />
        <text x="34" y="530" fill="rgba(226,232,240,0.45)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          WORKBENCH ESD // LAB TJKT SMK AL AZHAR SEMPU
        </text>
        {Array.from({ length: 24 }).map((_, i) => (
          <line
            key={i}
            x1={380 + i * 14}
            y1="528"
            x2={380 + i * 14}
            y2={i % 4 === 0 ? 516 : 522}
            stroke="rgba(203,213,225,0.26)"
            strokeWidth="1.3"
          />
        ))}

        {/* Mid-Tower PC Chassis */}
        <g>
          {/* Rubber Case Feet */}
          <rect x="54" y="522" width="38" height="11" rx="3" fill="#0f172a" />
          <rect x="454" y="522" width="38" height="11" rx="3" fill="#0f172a" />

          {/* Outer Steel Chassis */}
          <rect x="34" y="28" width="484" height="496" rx="10" fill="url(#steel-chassis)" stroke="#475569" strokeWidth="2" />
          {/* Top I/O Panel */}
          <rect x="380" y="21" width="106" height="9" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
          <rect x="394" y="24" width="14" height="4" rx="1" fill="#38bdf8" />
          <rect x="414" y="24" width="14" height="4" rx="1" fill="#38bdf8" />
          <circle
            cx="464"
            cy="25.5"
            r="5"
            fill={poweredOn ? '#10b981' : '#334155'}
            stroke={poweredOn ? '#a7f3d0' : '#64748b'}
            strokeWidth="1.4"
          />

          {/* Interior Dark Cavity */}
          <rect x="50" y="46" width="438" height="464" rx="6" fill="#131a24" stroke="#334155" strokeWidth="1.5" />

          {/* Front Mesh Panel & Dual Intake Fans */}
          <rect x="492" y="42" width="18" height="468" rx="3" fill="#0f172a" />
          <ChassisFan2D cx={444} cy={138} r={34} spinning={poweredOn} />
          <ChassisFan2D cx={444} cy={222} r={34} spinning={poweredOn} />

          {/* Rear Exhaust Fan */}
          <ChassisFan2D cx={78} cy={128} r={24} spinning={poweredOn} />

          {/* Motherboard Mounting Tray + Cable Grommets */}
          <rect x="96" y="60" width="298" height="344" rx="4" fill="#18212d" stroke="#283548" strokeWidth="1.5" />
          <rect x="396" y="138" width="10" height="58" rx="4" fill="#0b1017" stroke="#334155" strokeWidth="1" />
          <rect x="396" y="214" width="10" height="58" rx="4" fill="#0b1017" stroke="#334155" strokeWidth="1" />

          {/* 9 Brass ATX Standoffs */}
          {[116, 242, 372].map((sx) =>
            [78, 224, 384].map((sy) => (
              <g key={`${sx}-${sy}`}>
                <circle cx={sx} cy={sy} r="4.5" fill="#d4a024" />
                <circle cx={sx} cy={sy} r="2" fill="#0f172a" />
              </g>
            ))
          )}

          {/* 2.5" SATA Drive Bay (visible in Round 3) */}
          {roundNumber === 3 && (
            <g>
              <rect
                x="402"
                y="266"
                width="68"
                height="110"
                rx="4"
                fill="#1b2430"
                stroke="#475569"
                strokeDasharray="4 3"
                strokeWidth="1.2"
              />
              <text x="411" y="324" fill="#94a3b8" fontSize="8.5" fontWeight="700" fontFamily="monospace">
                BAY 2.5"
              </text>
            </g>
          )}

          {/* PSU Shroud Partition */}
          <rect x="50" y="408" width="438" height="9" fill="#273447" stroke="#475569" strokeWidth="1" />
          <rect x="50" y="417" width="438" height="93" fill="#101720" />
          <rect x="246" y="422" width="234" height="82" rx="4" fill="#18212d" stroke="#283548" strokeWidth="1" />
          <text x="292" y="467" fill="#64748b" fontSize="10" fontWeight="700" fontFamily="monospace">
            RUANG MANAJEMEN KABEL PSU
          </text>
          <rect x="54" y="422" width="186" height="86" rx="4" fill="#0d131b" stroke="#334155" strokeDasharray="4 3" strokeWidth="1.2" />
          {!psuId && (
            <text x="92" y="469" fill="#94a3b8" fontSize="9.5" fontWeight="700" fontFamily="monospace">
              PSU BAY (550W/750W)
            </text>
          )}
        </g>

        {/* LAYER 1: INSTALLED MOTHERBOARD */}
        {moboId && (
          <g className="part-snap-in">
            <rect
              x="104"
              y="66"
              width="280"
              height="332"
              rx="5"
              fill={
                moboVariant === 'server'
                  ? 'url(#mobo-pcb-server)'
                  : moboVariant === 'creator'
                    ? 'url(#mobo-pcb-creator)'
                    : 'url(#mobo-pcb-b760)'
              }
              stroke="#475569"
              strokeWidth="1.5"
            />

            {/* Copper PCB Trace Lines */}
            <g stroke={moboVariant === 'server' ? 'rgba(52,211,153,0.22)' : 'rgba(148,163,184,0.20)'} strokeWidth="1.2" fill="none">
              <path d="M 240 120 H 276 M 240 132 H 276 M 240 144 H 276 M 240 156 H 276" />
              <path d="M 190 182 V 206 M 204 182 V 206 M 218 182 V 206 M 232 182 V 206" />
              <path d="M 164 235 V 252 M 184 235 V 252 M 204 235 V 252" />
            </g>

            {/* 8-Pin CPU EPS Header (top-left) */}
            <rect x="122" y="72" width="32" height="14" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
            {/* Rear I/O Aluminum Armor */}
            <rect x="108" y="88" width="26" height="104" rx="3" fill="url(#alu-brushed)" stroke="#475569" strokeWidth="1" />
            {/* VRM Heatsinks */}
            <rect
              x="160"
              y="74"
              width="94"
              height="18"
              rx="2"
              fill={moboVariant === 'creator' ? 'url(#copper-pipe)' : 'url(#alu-brushed)'}
            />
            <rect
              x="140"
              y="102"
              width="20"
              height="78"
              rx="2"
              fill={moboVariant === 'creator' ? 'url(#copper-pipe)' : 'url(#alu-brushed)'}
            />
            {/* Solid VRM Capacitors */}
            {[106, 118, 130, 142, 154, 166].map((cy) => (
              <circle key={cy} cx="166" cy={cy} r="3.6" fill="#cbd5e1" stroke="#475569" strokeWidth="0.9" />
            ))}

            {/* LGA1700 CPU Socket */}
            <rect x="176" y="104" width="76" height="78" rx="4" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
            <rect x="186" y="114" width="56" height="58" rx="2" fill="#b48a28" stroke="#eab308" strokeWidth="1" />
            <text x="190" y="191" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace" fontWeight="700">
              LGA1700
            </text>

            {/* 4x DDR5 DIMM Slots */}
            {[278, 291, 304, 317].map((dx, idx) => (
              <g key={dx}>
                <rect
                  x={dx}
                  y="98"
                  width="8"
                  height="122"
                  rx="1.5"
                  fill={idx % 2 === 1 ? '#334155' : '#0f172a'}
                  stroke="#64748b"
                  strokeWidth="1"
                />
                <rect x={dx - 1} y="94" width="10" height="5" rx="1" fill="#cbd5e1" />
                <rect x={dx - 1} y="219" width="10" height="5" rx="1" fill="#cbd5e1" />
              </g>
            ))}

            {/* M.2 NVMe Slot */}
            <rect x="158" y="207" width="100" height="24" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <circle cx="166" cy="219" r="3.5" fill="#cbd5e1" />
            <rect x="248" y="207" width="10" height="24" rx="1" fill="#334155" />
            <text x="176" y="222" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
              M.2 NVMe GEN4
            </text>

            {/* 24-Pin ATX Power Header */}
            <rect x="358" y="132" width="16" height="74" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.2" />

            {/* PCIe x16 Reinforced Steel Slot */}
            <rect x="116" y="252" width="144" height="12" rx="2" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.2" />
            <rect x="122" y="256" width="132" height="4" fill="#0f172a" />

            {/* PCIe x4 Lower Slot */}
            <rect x="116" y="312" width="88" height="10" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.1" />

            {/* CR2032 CMOS Silver Battery */}
            <circle cx="236" cy="316" r="14" fill="url(#alu-brushed)" stroke="#334155" strokeWidth="1.5" />
            <text x="225" y="319" fill="#1e293b" fontSize="6.5" fontWeight="800" fontFamily="monospace">
              3V
            </text>

            {/* PCH Chipset Heatsink + Diagnostic LED */}
            <rect x="278" y="276" width="84" height="84" rx="4" fill="#273447" stroke="#64748b" strokeWidth="1.4" />
            <text x="291" y="316" fill="#f8fafc" fontSize="10" fontWeight="800" fontFamily="monospace">
              TJKT LAB
            </text>
            <text x="291" y="331" fill="#94a3b8" fontSize="8" fontWeight="700" fontFamily="monospace">
              {moboVariant === 'creator' ? 'Z790 PRO' : moboVariant === 'server' ? 'SERVER' : 'B760-A'}
            </text>
            <circle
              cx="350"
              cy="244"
              r="4.5"
              fill={poweredOn ? '#10b981' : '#334155'}
              stroke={poweredOn ? '#a7f3d0' : '#475569'}
              strokeWidth="1.2"
            />
            {/* Front Panel Header JFP1 */}
            <rect x="336" y="378" width="26" height="10" rx="1" fill="#0f172a" stroke="#64748b" strokeWidth="1" />

            {/* Mounting Screws */}
            {[116, 242, 372].map((sx) =>
              [78, 224, 384].map((sy) => (
                <circle key={`s-${sx}-${sy}`} cx={sx} cy={sy} r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
              ))
            )}
          </g>
        )}

        {/* LAYER 2: CPU */}
        {cpuId && (
          <g className="part-snap-in">
            <rect x="183" y="111" width="62" height="64" rx="3" fill="#0f6b4a" stroke="#0a5037" strokeWidth="1.4" />
            <rect x="190" y="118" width="48" height="50" rx="3" fill="url(#alu-brushed)" stroke="#475569" strokeWidth="1.2" />
            <polygon points="193,165 202,165 193,156" fill="#d97706" />
            <text x="197" y="140" fill="#1e293b" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
              CORE-X
            </text>
            <text x="197" y="152" fill="#334155" fontSize="7.5" fontWeight="700" fontFamily="monospace">
              {cpuId === 'cpu_i7' ? 'i7 14700K' : 'i5 14400'}
            </text>
          </g>
        )}

        {/* LAYER 3: THERMAL PASTE */}
        {pasteInstalled && (
          <g className="part-snap-in">
            <circle cx="214" cy="143" r="6" fill="#64748b" />
            <circle cx="204" cy="133" r="2.6" fill="#64748b" />
            <circle cx="224" cy="133" r="2.6" fill="#64748b" />
            <circle cx="204" cy="153" r="2.6" fill="#64748b" />
            <circle cx="224" cy="153" r="2.6" fill="#64748b" />
          </g>
        )}

        {/* LAYER 4: CPU COOLER */}
        {coolerId && (
          <g className="part-snap-in">
            <rect
              x="168"
              y="97"
              width="92"
              height="92"
              rx="6"
              fill="#273447"
              stroke="#64748b"
              strokeWidth="1.8"
            />
            <rect x="175" y="104" width="78" height="78" rx="4" fill="url(#alu-brushed)" stroke="#475569" strokeWidth="1.2" />
            {/* Heatpipe Caps */}
            {(coolerId === 'cooler_dual'
              ? [184, 196, 208, 220, 232, 244]
              : [190, 206, 222, 238]
            ).map((hx) => (
              <g key={hx}>
                <circle cx={hx} cy="109" r="3.4" fill="url(#copper-pipe)" stroke="#7c2d12" strokeWidth="0.7" />
                <circle cx={hx} cy="177" r="3.4" fill="url(#copper-pipe)" stroke="#7c2d12" strokeWidth="0.7" />
              </g>
            ))}
            <ChassisFan2D cx={214} cy={143} r={28} spinning={poweredOn} />
          </g>
        )}

        {/* LAYER 5: RAM DDR5 DUAL CHANNEL */}
        {ramId && (
          <g className="part-snap-in">
            {[290, 316].map((rx) => (
              <g key={rx}>
                <rect x={rx} y="96" width="10" height="126" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
                <rect x={rx + 2} y="100" width="3" height="118" rx="1" fill="#c26a3d" />
                <rect x={rx + 6} y="140" width="2.5" height="36" rx="1" fill="#0f6b4a" />
              </g>
            ))}
          </g>
        )}

        {/* LAYER 6: SSD M.2 NVMe */}
        {ssdId && (
          <g className="part-snap-in">
            <rect x="162" y="209" width="92" height="20" rx="2" fill="#111827" stroke="#475569" strokeWidth="1" />
            <rect x="172" y="211" width="72" height="16" rx="1.5" fill="#0f6b4a" />
            <text x="177" y="221.5" fill="#ffffff" fontSize="7.2" fontWeight="800" fontFamily="monospace">
              NVMe GEN4 1TB
            </text>
            <rect x="251" y="211" width="4" height="16" fill="#eab308" />
            <circle cx="166" cy="219" r="3.2" fill="#e2e8f0" stroke="#334155" strokeWidth="0.8" />
          </g>
        )}

        {/* LAYER 7: SSD SATA 2.5" (Round 3) */}
        {sataId && (
          <g className="part-snap-in">
            <rect x="404" y="268" width="64" height="106" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
            <rect x="411" y="278" width="50" height="78" rx="2" fill="#0f6b4a" />
            <text x="417" y="308" fill="#ffffff" fontSize="8" fontWeight="800" fontFamily="monospace">
              SATA 2TB
            </text>
            <text x="417" y="322" fill="#fde68a" fontSize="6.5" fontWeight="700" fontFamily="monospace">
              ENTERPRISE
            </text>
          </g>
        )}

        {/* LAYER 8: GPU DEDICATED (Round 2) */}
        {gpuId && (
          <g className="part-snap-in">
            {/* Rear Steel Bracket */}
            <rect x="48" y="242" width="8" height="46" rx="1" fill="url(#alu-brushed)" stroke="#475569" strokeWidth="1" />
            {/* Main GPU Shroud */}
            <rect x="56" y="246" width="234" height="40" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" />
            <rect x="64" y="250" width="218" height="9" rx="2" fill="url(#alu-brushed)" />
            <rect x="78" y="276" width="180" height="4" rx="1.5" fill="url(#copper-pipe)" />
            <text x="108" y="270" fill="#f8fafc" fontSize="9.5" fontWeight="800" fontFamily="monospace">
              RTX-SIM 4070 DUAL
            </text>
            <rect x="266" y="253" width="16" height="10" rx="1.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
          </g>
        )}

        {/* LAYER 9: NIC DUAL-PORT 2.5GbE (Round 3) */}
        {nicId && (
          <g className="part-snap-in">
            <rect x="48" y="302" width="8" height="34" rx="1" fill="url(#alu-brushed)" stroke="#475569" strokeWidth="1" />
            <rect x="56" y="305" width="144" height="28" rx="3" fill="#0f6b4a" stroke="#0a5037" strokeWidth="1.2" />
            <rect x="64" y="309" width="16" height="10" rx="1" fill="#cbd5e1" />
            <rect x="64" y="321" width="16" height="10" rx="1" fill="#cbd5e1" />
            <circle cx="84" cy="314" r="2.2" fill={poweredOn ? '#22c55e' : '#334155'} />
            <circle cx="84" cy="326" r="2.2" fill={poweredOn ? '#f59e0b' : '#334155'} />
            <rect x="104" y="310" width="40" height="18" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
            <text x="148" y="322" fill="#ffffff" fontSize="7.5" fontWeight="800" fontFamily="monospace">
              2.5GbE
            </text>
          </g>
        )}

        {/* LAYER 10: POWER SUPPLY (PSU) */}
        {psuId && (
          <g className="part-snap-in">
            <rect x="54" y="422" width="186" height="86" rx="4" fill="#111827" stroke="#475569" strokeWidth="1.6" />
            <rect
              x="54"
              y="422"
              width="12"
              height="86"
              rx="2"
              fill={psuId === 'psu_750' ? '#eab308' : '#d97706'}
            />
            <rect x="74" y="432" width="154" height="66" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1" />
            <text x="84" y="454" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="sans-serif">
              {psuId === 'psu_750' ? '750W' : '550W'}
            </text>
            <text
              x="132"
              y="454"
              fill={psuId === 'psu_750' ? '#facc15' : '#fb923c'}
              fontSize="9.5"
              fontWeight="800"
              fontFamily="monospace"
            >
              {psuId === 'psu_750' ? '80+ GOLD' : '80+ BRONZE'}
            </text>
            <rect x="84" y="464" width="134" height="24" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
            <text x="90" y="479" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">
              +12V {psuId === 'psu_750' ? '62.5A' : '45.0A'} | +5V 20A | +3.3V
            </text>
          </g>
        )}

        {/* LAYER 11: BRAIDED CABLES & FRONT PANEL WIRING */}
        {cablesInstalled && (
          <g className="part-snap-in" fill="none" strokeLinecap="round">
            {/* 24-Pin ATX Cable */}
            <path d="M 244 452 C 340 452, 400 320, 400 175 C 400 155, 384 166, 374 166" stroke="#1e293b" strokeWidth="8" />
            <path d="M 244 452 C 340 452, 400 320, 400 175 C 400 155, 384 166, 374 166" stroke="#0f6b4a" strokeWidth="2.5" strokeDasharray="8 6" />
            <rect x="358" y="148" width="16" height="36" rx="2" fill="#111827" stroke="#475569" strokeWidth="1" />

            {/* 8-Pin EPS CPU Cable */}
            <path d="M 244 438 C 310 438, 108 420, 108 110 C 108 78, 126 78, 138 78" stroke="#1e293b" strokeWidth="5.5" />
            <rect x="124" y="72" width="26" height="12" rx="1.5" fill="#111827" stroke="#475569" strokeWidth="1" />

            {/* Front Panel Power Button Cable */}
            <path d="M 464 36 C 464 110, 404 384, 352 384" stroke="#334155" strokeWidth="3" />

            {/* Conditional PCIe 8-Pin GPU Cable */}
            {gpuId && (
              <>
                <path d="M 244 468 C 324 468, 304 295, 274 260" stroke="#0f6b4a" strokeWidth="5" />
                <rect x="266" y="253" width="16" height="10" rx="1.5" fill="#111827" stroke="#94a3b8" strokeWidth="1" />
              </>
            )}

            {/* Conditional SATA Data & Power Cable */}
            {sataId && (
              <path d="M 358 358 C 392 358, 434 398, 434 374" stroke="#0f6b4a" strokeWidth="4" />
            )}
          </g>
        )}

        {/* Desk POST Diagnostic Monitor */}
        <g>
          {/* Stand */}
          <rect x="614" y="394" width="66" height="10" rx="3" fill="#334155" />
          <rect x="639" y="346" width="16" height="50" fill="#475569" />
          {/* Bezel */}
          <rect x="542" y="156" width="204" height="196" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <rect x="551" y="166" width="186" height="172" rx="4" fill="#0f172a" />

          {poweredOn ? (
            <g>
              <rect x="551" y="166" width="186" height="28" rx="3" fill="#0f6b4a" />
              <text x="560" y="184" fill="#ffffff" fontSize="9" fontWeight="800" fontFamily="sans-serif">
                SMK AL AZHAR SEMPU TJKT
              </text>
              <text x="561" y="212" fill="#34d399" fontSize="10.5" fontWeight="800" fontFamily="monospace">
                POST CHECK: OK
              </text>
              <text x="561" y="234" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                CPU  : CORE-X .... DETECTED
              </text>
              <text x="561" y="250" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                MEM  : DDR5 ...... OK
              </text>
              <text x="561" y="266" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                NVMe : GEN4 ...... READY
              </text>
              <text x="561" y="282" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                COOL : 1420 RPM .. NORMAL
              </text>
              <text x="561" y="298" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                PWR  : +12V ...... STABLE
              </text>
              <text x="561" y="324" fill="#fde68a" fontSize="9" fontWeight="800" fontFamily="monospace">
                SISTEM SIAP DIGUNAKAN!
              </text>
            </g>
          ) : (
            <g>
              <text x="596" y="246" fill="#64748b" fontSize="11" fontWeight="700" fontFamily="monospace">
                MONITOR UJI
              </text>
              <text x="576" y="266" fill="#475569" fontSize="8.5" fontFamily="monospace">
                Menunggu PC dinyalakan
              </text>
            </g>
          )}
        </g>

        {/* INTERACTIVE SLOT TARGET OVERLAYS */}
        {visibleSlots.map((slot) => {
          const isHover = hoveredSlot === slot.slotId;
          return (
            <g
              key={slot.slotId}
              className="slot-target-2d"
              role="button"
              tabIndex={0}
              aria-label={`Pasang ke ${SLOT_LABELS[slot.slotId]}`}
              onMouseEnter={() => setHoveredSlot(slot.slotId)}
              onMouseLeave={() => setHoveredSlot((prev) => (prev === slot.slotId ? null : prev))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setHoveredSlot(null);
                  onSlotDropOrClick(slot.slotId);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setHoveredSlot(slot.slotId);
              }}
              onDragLeave={() => setHoveredSlot((prev) => (prev === slot.slotId ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                const droppedPart = e.dataTransfer.getData('text/plain') || draggedPartId || undefined;
                setHoveredSlot(null);
                onSlotDropOrClick(slot.slotId, droppedPart);
              }}
              onClick={() => {
                setHoveredSlot(null);
                onSlotDropOrClick(slot.slotId);
              }}
            >
              <rect
                x={slot.x}
                y={slot.y}
                width={slot.w}
                height={slot.h}
                rx="5"
                fill={isHover ? 'rgba(180, 83, 9, 0.30)' : 'rgba(15, 107, 74, 0.16)'}
                stroke={isHover ? '#f59e0b' : '#34d399'}
                strokeWidth={isHover ? '2.6' : '1.8'}
                strokeDasharray={isHover ? undefined : '6 4'}
              />
              <rect
                x={slot.x + 4}
                y={slot.y + 4}
                width={Math.min(slot.w - 8, slot.label.length * 6.4 + 14)}
                height="18"
                rx="4"
                fill={isHover ? '#b45309' : '#0f6b4a'}
              />
              <text
                x={slot.x + 11}
                y={slot.y + 16}
                fill="#ffffff"
                fontSize="9"
                fontWeight="700"
                fontFamily="sans-serif"
              >
                {slot.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="workbench-2d-footer">
        <span aria-live="polite">
          {poweredOn
            ? 'Semua komponen aktif. Kipas berputar dan monitor menampilkan status POST OK.'
            : hoveredSlot
              ? `Klik atau lepaskan komponen ke: ${SLOT_LABELS[hoveredSlot]}`
              : activePartId
                ? `${PARTS_CATALOG[activePartId]?.name}: ${PARTS_CATALOG[activePartId]?.functionInfo} Ketuk slot yang tepat pada gambar casing.`
                : 'Pilih komponen di daftar kanan, lalu ketuk atau seret ke slot yang tepat pada gambar casing 2D.'}
        </span>
      </div>
    </div>
  );
}
