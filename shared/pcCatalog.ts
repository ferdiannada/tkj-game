import type { CatalogPart, RoundBlueprint, SlotId } from './types.js';

export const SLOT_LABELS: Record<SlotId, string> = {
  'slot-motherboard': 'Dudukan Motherboard (ATX Standoff)',
  'slot-cpu': 'Soket Prosesor LGA1700',
  'slot-ram': 'Slot Memori DDR5 DIMM (A2 & B2)',
  'slot-m2': 'Slot SSD M.2 NVMe PCIe',
  'slot-gpu': 'Slot PCIe x16 Utama (VGA/GPU)',
  'slot-pcie-x4': 'Slot PCIe x4 Ekspansi (NIC/Jaringan)',
  'slot-sata': 'Braket Drive 2.5 inci SATA',
  'slot-psu': 'Ruang Power Supply (PSU Bay)',
  'slot-cables': 'Konektor Daya ATX 24-Pin, CPU 8-Pin & Kabel',
};

export const PARTS_CATALOG: Record<string, CatalogPart> = {
  mobo_b760: {
    id: 'mobo_b760',
    name: 'Motherboard TJKT Pro B760-A',
    shortName: 'Motherboard B760',
    category: 'motherboard',
    targetSlot: 'slot-motherboard',
    visualModel: 'motherboard_atx',
    specs: 'ATX | LGA1700 | 4x DDR5 DIMM | PCIe 4.0 | M.2 NVMe',
    functionInfo: 'Papan sirkuit utama yang menghubungkan CPU, RAM, penyimpanan, dan daya listrik.',
    prerequisites: [],
    stepOrderHint: 1,
  },
  mobo_creator: {
    id: 'mobo_creator',
    name: 'Motherboard TJKT Z790 Creator',
    shortName: 'Motherboard Z790',
    category: 'motherboard',
    targetSlot: 'slot-motherboard',
    visualModel: 'motherboard_creator',
    specs: 'ATX | LGA1700 | VRM Copper Heatsink | 4x DDR5 | PCIe 5.0',
    functionInfo: 'Motherboard kelas workstation dengan pendingin VRM ekstra untuk CPU performa tinggi dan GPU besar.',
    prerequisites: [],
    stepOrderHint: 1,
  },
  mobo_server: {
    id: 'mobo_server',
    name: 'Motherboard TJKT Server-Ready B760M',
    shortName: 'Motherboard Server',
    category: 'motherboard',
    targetSlot: 'slot-motherboard',
    visualModel: 'motherboard_server',
    specs: 'ATX | LGA1700 | Dual PCIe | 4x SATA Port | 4x DDR5',
    functionInfo: 'Motherboard stabil untuk server lab jaringan, dilengkapi jalur PCIe ekspansi untuk kartu jaringan tambahan.',
    prerequisites: [],
    stepOrderHint: 1,
  },
  cpu_i5: {
    id: 'cpu_i5',
    name: 'Prosesor Core-X i5 14400',
    shortName: 'CPU Core-X i5',
    category: 'cpu',
    targetSlot: 'slot-cpu',
    visualModel: 'cpu_chip',
    specs: '10 Core / 16 Thread | Soket LGA1700 | 65W',
    functionInfo: 'Otak komputer yang memproses seluruh instruksi sistem operasi dan aplikasi.',
    prerequisites: ['mobo_b760', 'mobo_server'],
    stepOrderHint: 2,
  },
  cpu_i7: {
    id: 'cpu_i7',
    name: 'Prosesor Core-X i7 14700K',
    shortName: 'CPU Core-X i7',
    category: 'cpu',
    targetSlot: 'slot-cpu',
    visualModel: 'cpu_chip',
    specs: '20 Core / 28 Thread | Soket LGA1700 | Boost 5.6 GHz',
    functionInfo: 'Prosesor kecepatan tinggi untuk rendering desain grafis, simulasi jaringan, dan komputasi berat.',
    prerequisites: ['mobo_creator'],
    stepOrderHint: 2,
  },
  thermal_paste: {
    id: 'thermal_paste',
    name: 'Pasta Termal Arctic MX-Lab',
    shortName: 'Pasta Termal',
    category: 'thermal_paste',
    targetSlot: 'slot-cpu',
    visualModel: 'thermal_syringe',
    specs: '8.5 W/mK | Non-Konduktif Listrik | Aplikator Spuit',
    functionInfo: 'Mengisi celah mikro antara permukaan CPU dan heatsink agar transfer panas ke pendingin optimal.',
    prerequisites: ['cpu_i5', 'cpu_i7'],
    stepOrderHint: 3,
  },
  cooler_tower: {
    id: 'cooler_tower',
    name: 'CPU Cooler Tower 120mm',
    shortName: 'CPU Cooler 120',
    category: 'cooler',
    targetSlot: 'slot-cpu',
    visualModel: 'cooler_tower',
    specs: '4 Heatpipe Tembaga | Kipas PWM 120mm | 1800 RPM',
    functionInfo: 'Menyerap panas dari prosesor lewat pipa tembaga dan membuangnya melalui sirip aluminium dan kipas.',
    prerequisites: ['thermal_paste'],
    stepOrderHint: 4,
  },
  cooler_dual: {
    id: 'cooler_dual',
    name: 'CPU Cooler Dual-Tower Pro',
    shortName: 'Dual-Tower Cooler',
    category: 'cooler',
    targetSlot: 'slot-cpu',
    visualModel: 'cooler_dual',
    specs: '6 Heatpipe Tembaga | Dual Kipas 120mm | TDP 250W',
    functionInfo: 'Pendingin menara ganda berkapasitas besar untuk menjaga suhu prosesor Core-X i7 tetap stabil.',
    prerequisites: ['thermal_paste'],
    stepOrderHint: 4,
  },
  ram_ddr5_16: {
    id: 'ram_ddr5_16',
    name: 'RAM 16GB DDR5-5600 Dual Channel',
    shortName: 'RAM 16GB DDR5',
    category: 'ram',
    targetSlot: 'slot-ram',
    visualModel: 'ram_ddr5',
    specs: '2 x 8GB DDR5 | 5600 MT/s | Heatsink Aluminium',
    functionInfo: 'Memori akses acak berkecepatan tinggi tempat data program yang sedang berjalan disimpan sementara.',
    prerequisites: ['mobo_b760'],
    stepOrderHint: 5,
  },
  ram_ddr5_32: {
    id: 'ram_ddr5_32',
    name: 'RAM 32GB DDR5-6000 Workstation',
    shortName: 'RAM 32GB DDR5',
    category: 'ram',
    targetSlot: 'slot-ram',
    visualModel: 'ram_ddr5',
    specs: '2 x 16GB DDR5 | 6000 MT/s | Dual Channel A2+B2',
    functionInfo: 'Kapasitas memori besar untuk menjalankan mesin virtual, editor video, dan aplikasi grafis sekaligus.',
    prerequisites: ['mobo_creator', 'mobo_server'],
    stepOrderHint: 5,
  },
  ssd_nvme_1tb: {
    id: 'ssd_nvme_1tb',
    name: 'SSD M.2 NVMe 1TB Gen4',
    shortName: 'SSD NVMe 1TB',
    category: 'ssd',
    targetSlot: 'slot-m2',
    visualModel: 'ssd_nvme',
    specs: 'Form Factor 2280 | PCIe 4.0 x4 | Baca 5000 MB/s',
    functionInfo: 'Media penyimpanan utama berkecepatan tinggi untuk sistem operasi dan aplikasi tanpa kabel tambahan.',
    prerequisites: ['mobo_b760', 'mobo_creator', 'mobo_server'],
    stepOrderHint: 6,
  },
  ssd_sata_2tb: {
    id: 'ssd_sata_2tb',
    name: 'SSD SATA 2.5 inci 2TB Enterprise',
    shortName: 'SSD SATA 2TB',
    category: 'sata_ssd',
    targetSlot: 'slot-sata',
    visualModel: 'ssd_sata',
    specs: '2.5 inci SATA III 6Gb/s | Kapasitas 2TB | Endurance Tinggi',
    functionInfo: 'Penyimpanan sekunder berkapasitas lega untuk arsip data praktikum, ISO lab, dan cadangan server.',
    prerequisites: [],
    stepOrderHint: 7,
  },
  nic_dual_25g: {
    id: 'nic_dual_25g',
    name: 'Kartu Jaringan Dual-Port 2.5GbE PCIe',
    shortName: 'LAN Card Dual 2.5G',
    category: 'nic',
    targetSlot: 'slot-pcie-x4',
    visualModel: 'nic_pcie',
    specs: 'PCIe x4 | 2x RJ45 2.5Gbps | Heatsink Controller',
    functionInfo: 'Kartu jaringan tambahan untuk membuat PC server lab mampu mengelola dua jalur LAN atau routing sekaligus.',
    prerequisites: ['mobo_server'],
    stepOrderHint: 8,
  },
  gpu_rtx4070: {
    id: 'gpu_rtx4070',
    name: 'Kartu Grafis RTX-Sim 4070 Dual',
    shortName: 'GPU RTX-Sim 4070',
    category: 'gpu',
    targetSlot: 'slot-gpu',
    visualModel: 'gpu_dual',
    specs: '12GB GDDR6X | PCIe 4.0 x16 | Dual Fan + Backplate',
    functionInfo: 'Unit pemroses grafis khusus untuk rendering 3D, desain multimedia, dan akselerasi grafis berkecepatan tinggi.',
    prerequisites: ['mobo_creator'],
    stepOrderHint: 8,
  },
  psu_550: {
    id: 'psu_550',
    name: 'Power Supply 550W 80+ Bronze',
    shortName: 'PSU 550W Bronze',
    category: 'psu',
    targetSlot: 'slot-psu',
    visualModel: 'psu_bronze',
    specs: '550 Watt | Sertifikasi 80+ Bronze | Kipas 120mm Senyap',
    functionInfo: 'Mengubah arus AC listrik PLN menjadi arus DC stabil (+12V, +5V, +3.3V) bagi seluruh komponen PC.',
    prerequisites: [],
    stepOrderHint: 7,
  },
  psu_750: {
    id: 'psu_750',
    name: 'Power Supply 750W 80+ Gold Modular',
    shortName: 'PSU 750W Gold',
    category: 'psu',
    targetSlot: 'slot-psu',
    visualModel: 'psu_gold',
    specs: '750 Watt | Efisiensi 80+ Gold | Kabel Braided Lengkap',
    functionInfo: 'PSU berdaya besar dan efisiensi tinggi yang aman menyuplai prosesor i7 dan kartu grafis dedicated.',
    prerequisites: [],
    stepOrderHint: 7,
  },
  cables_basic: {
    id: 'cables_basic',
    name: 'Set Kabel Daya ATX & Panel Depan',
    shortName: 'Kabel Daya PC',
    category: 'cables',
    targetSlot: 'slot-cables',
    visualModel: 'cable_bundle',
    specs: 'ATX 24-Pin | EPS CPU 8-Pin | Kabel Tombol Power',
    functionInfo: 'Menyalurkan daya dari PSU ke motherboard serta menghubungkan tombol power casing agar PC bisa menyala.',
    prerequisites: ['mobo_b760', 'psu_550'],
    stepOrderHint: 8,
  },
  cables_gpu: {
    id: 'cables_gpu',
    name: 'Set Kabel Daya ATX + PCIe GPU',
    shortName: 'Kabel Daya + GPU',
    category: 'cables',
    targetSlot: 'slot-cables',
    visualModel: 'cable_bundle',
    specs: 'ATX 24-Pin | CPU 8-Pin | PCIe 8-Pin GPU | Panel Depan',
    functionInfo: 'Menghubungkan jalur listrik utama motherboard, CPU, serta daya tambahan khusus kartu grafis RTX-Sim.',
    prerequisites: ['mobo_creator', 'psu_750', 'gpu_rtx4070'],
    stepOrderHint: 9,
  },
  cables_server: {
    id: 'cables_server',
    name: 'Set Kabel Daya ATX & Kabel Data SATA',
    shortName: 'Kabel Daya + SATA',
    category: 'cables',
    targetSlot: 'slot-cables',
    visualModel: 'cable_bundle',
    specs: 'ATX 24-Pin | CPU 8-Pin | SATA Power & Data 6Gb/s',
    functionInfo: 'Menyalurkan daya PSU ke motherboard dan menghubungkan SSD SATA 2TB agar terbaca oleh sistem server.',
    prerequisites: ['mobo_server', 'psu_750', 'ssd_sata_2tb'],
    stepOrderHint: 10,
  },
  ram_ddr3_distractor: {
    id: 'ram_ddr3_distractor',
    name: 'RAM 8GB DDR3-1600 Legacy',
    shortName: 'RAM 8GB DDR3',
    category: 'ram',
    targetSlot: 'slot-ram',
    visualModel: 'ram_legacy',
    specs: 'DDR3 240-Pin | 1.5V | Generasi Lama',
    functionInfo: 'Memori komputer generasi lama dengan lekukan pin berbeda dari motherboard modern.',
    isDistractor: true,
    distractorReason: 'Tidak kompatibel: motherboard lab memakai slot DDR5 (288-pin), sedangkan modul ini adalah DDR3 generasi lama.',
    prerequisites: [],
    stepOrderHint: 99,
  },
  hdd_ide_distractor: {
    id: 'hdd_ide_distractor',
    name: 'Hardisk PATA/IDE 80GB Lawas',
    shortName: 'HDD IDE Lawas',
    category: 'ssd',
    targetSlot: 'slot-m2',
    visualModel: 'hdd_ide',
    specs: 'Antarmuka PATA 40-Pin | 5400 RPM',
    functionInfo: 'Media penyimpanan lawas yang masih memakai kabel pita lebar 40-pin.',
    isDistractor: true,
    distractorReason: 'Antarmuka usang: motherboard modern tidak memiliki port PATA/IDE; gunakan SSD M.2 NVMe.',
    prerequisites: [],
    stepOrderHint: 99,
  },
  ram_sodimm_distractor: {
    id: 'ram_sodimm_distractor',
    name: 'RAM Laptop SO-DIMM 16GB',
    shortName: 'RAM SO-DIMM Laptop',
    category: 'ram',
    targetSlot: 'slot-ram',
    visualModel: 'ram_sodimm',
    specs: '262-Pin SO-DIMM | Khusus Laptop / Mini PC',
    functionInfo: 'Modul memori berukuran pendek yang dirancang khusus untuk laptop.',
    isDistractor: true,
    distractorReason: 'Ukuran tidak cocok: slot PC desktop menggunakan modul DIMM panjang, bukan SO-DIMM laptop.',
    prerequisites: [],
    stepOrderHint: 99,
  },
  psu_350_distractor: {
    id: 'psu_350_distractor',
    name: 'PSU 350W Standar Office',
    shortName: 'PSU 350W Standar',
    category: 'psu',
    targetSlot: 'slot-psu',
    visualModel: 'psu_weak',
    specs: '350 Watt | Tanpa Pin PCIe 8-Pin',
    functionInfo: 'Power supply berdaya kecil untuk komputer perkantoran tanpa kartu grafis tambahan.',
    isDistractor: true,
    distractorReason: 'Daya tidak mencukupi: beban CPU kelas tinggi dan GPU/Server membutuhkan PSU 750W 80+ Gold.',
    prerequisites: [],
    stepOrderHint: 99,
  },
  gpu_agp_distractor: {
    id: 'gpu_agp_distractor',
    name: 'Kartu VGA Lawas Slot AGP',
    shortName: 'VGA AGP Lawas',
    category: 'gpu',
    targetSlot: 'slot-gpu',
    visualModel: 'gpu_agp',
    specs: 'Antarmuka AGP 8x | 128MB',
    functionInfo: 'Kartu grafis era awal 2000-an sebelum standar PCI Express hadir.',
    isDistractor: true,
    distractorReason: 'Slot tidak cocok: motherboard modern memakai slot PCIe x16, bukan slot AGP.',
    prerequisites: [],
    stepOrderHint: 99,
  },
};

export const ROUND_BLUEPRINTS: RoundBlueprint[] = [
  {
    roundNumber: 1,
    title: 'Babak 1: Rakit PC Lab TJKT',
    subtitle: 'Pasang 8 komponen inti komputer praktikum dengan urutan dan slot yang tepat. Hati-hati terhadap komponen lama yang tidak kompatibel.',
    badgeLabel: 'Dasar Lab',
    requiredPartIds: [
      'mobo_b760',
      'cpu_i5',
      'thermal_paste',
      'cooler_tower',
      'ram_ddr5_16',
      'ssd_nvme_1tb',
      'psu_550',
      'cables_basic',
    ],
    trayPartIds: [
      'mobo_b760',
      'cpu_i5',
      'thermal_paste',
      'cooler_tower',
      'ram_ddr5_16',
      'ram_ddr3_distractor',
      'ssd_nvme_1tb',
      'hdd_ide_distractor',
      'psu_550',
      'cables_basic',
    ],
  },
  {
    roundNumber: 2,
    title: 'Babak 2: Rakit PC Desain & Gaming',
    subtitle: 'Rakit PC performa tinggi lengkap dengan kartu grafis RTX-Sim dan pendingin ganda. Perhatikan kapasitas PSU dan tipe RAM yang benar.',
    badgeLabel: 'Workstation',
    requiredPartIds: [
      'mobo_creator',
      'cpu_i7',
      'thermal_paste',
      'cooler_dual',
      'ram_ddr5_32',
      'ssd_nvme_1tb',
      'psu_750',
      'gpu_rtx4070',
      'cables_gpu',
    ],
    trayPartIds: [
      'mobo_creator',
      'cpu_i7',
      'thermal_paste',
      'cooler_dual',
      'ram_ddr5_32',
      'ram_sodimm_distractor',
      'ssd_nvme_1tb',
      'psu_750',
      'psu_350_distractor',
      'gpu_rtx4070',
      'gpu_agp_distractor',
      'cables_gpu',
    ],
  },
  {
    roundNumber: 3,
    title: 'Babak 3: Rakit Server Mini TJKT',
    subtitle: 'Tantangan final: rakit server jaringan lab lengkap dengan penyimpanan SATA RAID dan Kartu Jaringan Dual-Port 2.5GbE.',
    badgeLabel: 'Server Jaringan',
    requiredPartIds: [
      'mobo_server',
      'cpu_i5',
      'thermal_paste',
      'cooler_tower',
      'ram_ddr5_32',
      'ssd_nvme_1tb',
      'ssd_sata_2tb',
      'nic_dual_25g',
      'psu_750',
      'cables_server',
    ],
    trayPartIds: [
      'mobo_server',
      'cpu_i5',
      'thermal_paste',
      'cooler_tower',
      'ram_ddr5_32',
      'ram_ddr3_distractor',
      'ssd_nvme_1tb',
      'ssd_sata_2tb',
      'hdd_ide_distractor',
      'nic_dual_25g',
      'psu_750',
      'psu_350_distractor',
      'cables_server',
    ],
  },
];

export function getRoundBlueprint(roundNumber: number): RoundBlueprint {
  return ROUND_BLUEPRINTS.find((r) => r.roundNumber === roundNumber) ?? ROUND_BLUEPRINTS[0];
}

export function getPrerequisiteHint(part: CatalogPart, installedIds: string[]): string | null {
  if (part.prerequisites.length === 0) return null;
  // Motherboard / PSU / CPU prerequisites depend on the round's active variant:
  // If any prerequisite group is satisfied by category or explicit ID:
  if (part.id === 'cables_basic') {
    if (!installedIds.includes('mobo_b760') || !installedIds.includes('psu_550')) {
      return 'Pasang Motherboard dan Power Supply terlebih dahulu sebelum menghubungkan kabel daya.';
    }
    return null;
  }
  if (part.id === 'cables_gpu') {
    if (!installedIds.includes('mobo_creator') || !installedIds.includes('psu_750') || !installedIds.includes('gpu_rtx4070')) {
      return 'Pasang Motherboard, PSU 750W, dan GPU terlebih dahulu sebelum memasang set kabel daya.';
    }
    return null;
  }
  if (part.id === 'cables_server') {
    if (!installedIds.includes('mobo_server') || !installedIds.includes('psu_750') || !installedIds.includes('ssd_sata_2tb')) {
      return 'Pasang Motherboard, PSU 750W, dan SSD SATA 2TB terlebih dahulu sebelum memasang kabel.';
    }
    return null;
  }

  // For parts that accept one of several compatible motherboards/CPUs
  const hasAnyPrereq = part.prerequisites.some((reqId) => installedIds.includes(reqId));
  if (hasAnyPrereq) return null;

  const firstPrereq = PARTS_CATALOG[part.prerequisites[0]];
  if (part.category === 'cpu') {
    return 'Pasang Motherboard ke casing terlebih dahulu sebelum memasang Prosesor.';
  }
  if (part.category === 'thermal_paste') {
    return 'Pasang Prosesor ke soket LGA1700 terlebih dahulu sebelum mengoleskan Pasta Termal.';
  }
  if (part.category === 'cooler') {
    return 'Oleskan Pasta Termal di atas CPU terlebih dahulu sebelum memasang Pendingin CPU.';
  }
  if (part.category === 'ram') {
    return 'Pasang Motherboard terlebih dahulu sebelum memasukkan keping RAM DDR5.';
  }
  if (part.category === 'ssd') {
    return 'Pasang Motherboard terlebih dahulu sebelum memasang SSD M.2 NVMe.';
  }
  if (part.category === 'gpu') {
    return 'Pasang Motherboard terlebih dahulu sebelum memasang Kartu Grafis PCIe.';
  }
  if (part.category === 'nic') {
    return 'Pasang Motherboard terlebih dahulu sebelum memasang Kartu Jaringan PCIe.';
  }
  return `Pasang ${firstPrereq?.shortName ?? 'komponen prasyarat'} terlebih dahulu.`;
}
