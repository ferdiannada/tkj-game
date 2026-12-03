import type { HardwareVisualModel } from '../../shared/types.js';

export function PartThumbnail2D({ model }: { model: HardwareVisualModel }) {
  switch (model) {
    case 'motherboard_atx':
    case 'motherboard_creator':
    case 'motherboard_server': {
      const pcb = model === 'motherboard_server' ? '#133128' : model === 'motherboard_creator' ? '#171c24' : '#1b2430';
      const vrm = model === 'motherboard_creator' ? '#c26a3d' : '#94a3b8';
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="6" width="48" height="52" rx="3" fill={pcb} stroke="#475569" strokeWidth="1.5" />
          <rect x="12" y="10" width="6" height="18" rx="1" fill="#64748b" />
          <rect x="21" y="10" width="14" height="4" rx="1" fill={vrm} />
          <rect x="21" y="17" width="14" height="14" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
          <rect x="24" y="20" width="8" height="8" rx="0.8" fill="#d4a024" />
          <line x1="40" y1="12" x2="40" y2="30" stroke="#94a3b8" strokeWidth="2" />
          <line x1="44" y1="12" x2="44" y2="30" stroke="#475569" strokeWidth="2" />
          <line x1="48" y1="12" x2="48" y2="30" stroke="#94a3b8" strokeWidth="2" />
          <rect x="14" y="38" width="24" height="3.5" rx="1" fill="#cbd5e1" />
          <rect x="14" y="46" width="16" height="3" rx="1" fill="#475569" />
          <rect x="38" y="39" width="12" height="12" rx="1.5" fill={vrm} />
        </svg>
      );
    }

    case 'cpu_chip':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="4" fill="#0f6b4a" stroke="#0a5037" strokeWidth="1.5" />
          <rect x="16" y="16" width="32" height="32" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <polygon points="18,46 25,46 18,39" fill="#d97706" />
          <rect x="23" y="25" width="18" height="4" rx="1" fill="#334155" />
          <rect x="25" y="32" width="14" height="3" rx="1" fill="#475569" />
        </svg>
      );

    case 'thermal_syringe':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <line x1="12" y1="52" x2="22" y2="42" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <polygon points="20,40 42,18 46,22 24,44" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          <polygon points="26,34 36,24 40,28 30,38" fill="#64748b" />
          <line x1="44" y1="20" x2="52" y2="12" stroke="#0f6b4a" strokeWidth="3" strokeLinecap="round" />
          <line x1="49" y1="9" x2="55" y2="15" stroke="#0f6b4a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'cooler_tower':
    case 'cooler_dual':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="14" y="12" width="36" height="40" rx="4" fill="#334155" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="18" y="16" width="28" height="32" rx="2" fill="#94a3b8" />
          <circle cx="32" cy="32" r="13" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="4" fill="#0f6b4a" />
          <circle cx="20" cy="14" r="2.2" fill="#c26a3d" />
          <circle cx="28" cy="14" r="2.2" fill="#c26a3d" />
          <circle cx="36" cy="14" r="2.2" fill="#c26a3d" />
          <circle cx="44" cy="14" r="2.2" fill="#c26a3d" />
        </svg>
      );

    case 'ram_ddr5':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="18" width="48" height="12" rx="2" fill="#1e293b" />
          <rect x="10" y="19" width="44" height="3" rx="1" fill="#c26a3d" />
          <rect x="8" y="34" width="48" height="12" rx="2" fill="#1e293b" />
          <rect x="10" y="35" width="44" height="3" rx="1" fill="#c26a3d" />
          <rect x="10" y="30" width="18" height="2.5" fill="#eab308" />
          <rect x="32" y="30" width="22" height="2.5" fill="#eab308" />
          <rect x="10" y="46" width="18" height="2.5" fill="#eab308" />
          <rect x="32" y="46" width="22" height="2.5" fill="#eab308" />
        </svg>
      );

    case 'ram_legacy':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="22" width="48" height="18" rx="1.5" fill="#15803d" stroke="#166534" strokeWidth="1.3" />
          <rect x="12" y="26" width="7" height="9" rx="1" fill="#111827" />
          <rect x="22" y="26" width="7" height="9" rx="1" fill="#111827" />
          <rect x="32" y="26" width="7" height="9" rx="1" fill="#111827" />
          <rect x="42" y="26" width="7" height="9" rx="1" fill="#111827" />
          <rect x="10" y="40" width="14" height="3" fill="#eab308" />
          <rect x="27" y="40" width="26" height="3" fill="#eab308" />
        </svg>
      );

    case 'ram_sodimm':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="16" y="20" width="32" height="22" rx="2" fill="#0f6b4a" />
          <rect x="20" y="24" width="10" height="10" rx="1" fill="#111827" />
          <rect x="34" y="24" width="10" height="10" rx="1" fill="#111827" />
          <rect x="18" y="42" width="12" height="3" fill="#eab308" />
          <rect x="33" y="42" width="13" height="3" fill="#eab308" />
        </svg>
      );

    case 'ssd_nvme':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="22" width="46" height="20" rx="2" fill="#111827" stroke="#334155" strokeWidth="1.2" />
          <rect x="14" y="25" width="34" height="14" rx="1.5" fill="#0f6b4a" />
          <rect x="17" y="28" width="20" height="3.5" rx="0.8" fill="#ffffff" />
          <rect x="17" y="34" width="14" height="2.5" rx="0.8" fill="#fde68a" />
          <rect x="52" y="25" width="4" height="14" fill="#eab308" />
        </svg>
      );

    case 'ssd_sata':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <rect x="19" y="16" width="26" height="32" rx="2" fill="#0f6b4a" />
          <rect x="23" y="24" width="18" height="4" rx="1" fill="#ffffff" />
          <rect x="25" y="32" width="14" height="3" rx="1" fill="#fde68a" />
        </svg>
      );

    case 'hdd_ide':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="14" y="8" width="36" height="48" rx="3" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
          <circle cx="32" cy="27" r="11" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="32" cy="27" r="3" fill="#334155" />
          <rect x="20" y="45" width="24" height="5" fill="#1e293b" />
        </svg>
      );

    case 'gpu_dual':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="6" y="18" width="52" height="24" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <rect x="6" y="16" width="4" height="30" rx="1" fill="#cbd5e1" />
          <circle cx="22" cy="30" r="8" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="44" cy="30" r="8" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
          <rect x="16" y="42" width="22" height="3.5" fill="#eab308" />
        </svg>
      );

    case 'gpu_agp':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="20" width="48" height="20" rx="2" fill="#7c2d12" stroke="#431407" strokeWidth="1.4" />
          <circle cx="26" cy="30" r="6" fill="#334155" />
          <rect x="18" y="40" width="20" height="3.5" fill="#d97706" />
        </svg>
      );

    case 'nic_pcie':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="10" y="18" width="44" height="24" rx="2" fill="#0f6b4a" stroke="#0a5037" strokeWidth="1.4" />
          <rect x="8" y="15" width="4" height="32" rx="1" fill="#cbd5e1" />
          <rect x="13" y="21" width="9" height="8" rx="1" fill="#cbd5e1" />
          <rect x="13" y="31" width="9" height="8" rx="1" fill="#cbd5e1" />
          <rect x="28" y="23" width="14" height="14" rx="1.5" fill="#1e293b" />
          <rect x="20" y="42" width="16" height="3.5" fill="#eab308" />
        </svg>
      );

    case 'psu_bronze':
    case 'psu_gold':
    case 'psu_weak': {
      const stripe = model === 'psu_gold' ? '#eab308' : model === 'psu_bronze' ? '#d97706' : '#94a3b8';
      const body = model === 'psu_weak' ? '#64748b' : '#111827';
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <rect x="8" y="15" width="48" height="34" rx="3" fill={body} stroke="#334155" strokeWidth="1.5" />
          <rect x="8" y="15" width="7" height="34" rx="1" fill={stripe} />
          <circle cx="38" cy="32" r="11" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <circle cx="38" cy="32" r="3" fill={stripe} />
        </svg>
      );
    }

    case 'cable_bundle':
      return (
        <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <path d="M12 48 C14 30, 26 24, 46 18" stroke="#1e293b" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M16 52 C22 36, 32 30, 50 26" stroke="#0f6b4a" strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="42" y="12" width="10" height="12" rx="1.5" fill="#111827" />
          <rect x="8" y="44" width="11" height="10" rx="1.5" fill="#111827" />
        </svg>
      );
  }
}

export function ChassisFan2D({
  cx,
  cy,
  r,
  spinning,
}: {
  cx: number;
  cy: number;
  r: number;
  spinning: boolean;
}) {
  const angles = [0, 51.4, 102.8, 154.2, 205.7, 257.1, 308.5];
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle r={r} fill="#141c26" stroke="#334155" strokeWidth="2.5" />
      <circle r={r - 4} fill="none" stroke="#1e293b" strokeWidth="1.5" />
      <g className={spinning ? 'fan-rotor-spinning' : undefined}>
        {angles.map((deg) => (
          <path
            key={deg}
            d={`M 0 0 Q ${r * 0.45} ${-r * 0.25}, ${r * 0.84} ${-r * 0.08} Q ${r * 0.72} ${r * 0.24}, 0 0`}
            fill="#334155"
            stroke="#475569"
            strokeWidth="0.7"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle r={r * 0.26} fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
        <circle r={r * 0.15} fill="#0f6b4a" />
      </g>
    </g>
  );
}
