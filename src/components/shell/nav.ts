import { LayoutDashboard, Sparkles, CheckCheck, BookOpen, Landmark, ShoppingCart, Truck, Boxes, Warehouse, Factory, Users, UserRound, Receipt, FileText, Building, FolderKanban, BarChart3, LineChart, Settings, Bell, CreditCard, GraduationCap } from 'lucide-react';
import type { ModuleId } from '@/lib/types';

export const NAV: { group: string; items: { id: ModuleId; icon: typeof LayoutDashboard }[] }[] = [
  { group: 'grp.overview', items: [{ id: 'dashboard', icon: LayoutDashboard }, { id: 'ai', icon: Sparkles }, { id: 'approvals', icon: CheckCheck }] },
  { group: 'grp.education', items: [{ id: 'students', icon: GraduationCap }] },
  { group: 'grp.finance', items: [{ id: 'accounting', icon: BookOpen }, { id: 'finance', icon: Landmark }, { id: 'taxes', icon: Receipt }, { id: 'assets', icon: Building }] },
  { group: 'grp.operations', items: [{ id: 'sales', icon: ShoppingCart }, { id: 'purchasing', icon: Truck }, { id: 'inventory', icon: Boxes }, { id: 'warehouse', icon: Warehouse }, { id: 'manufacturing', icon: Factory }] },
  { group: 'grp.people', items: [{ id: 'crm', icon: Users }, { id: 'hr', icon: UserRound }, { id: 'projects', icon: FolderKanban }, { id: 'documents', icon: FileText }] },
  { group: 'grp.insights', items: [{ id: 'reports', icon: BarChart3 }, { id: 'analytics', icon: LineChart }] },
  { group: 'grp.control', items: [{ id: 'notifications', icon: Bell }, { id: 'subscription', icon: CreditCard }, { id: 'settings', icon: Settings }] },
];
export const ICON: Record<string, typeof LayoutDashboard> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, i.icon])));

/**
 * Tashkilot turi → qaysi modullar menyuda ko‘rinadi va **qanday tartibda**.
 * Tushuntirish `src/lib/config/org.ts` da (yagona manba).
 */
import { ORG_TYPE_MAP, type OrgType } from '@/lib/config/org';

export function navForOrg(type: OrgType | null | undefined): typeof NAV {
  if (!type) return NAV;
  const def = ORG_TYPE_MAP[type];
  if (!def) return NAV;
  const order = new Map(def.modules.map((m, i) => [m, i]));
  return NAV
    .map((g) => ({ group: g.group, items: g.items.filter((i) => order.has(i.id)) }))
    .filter((g) => g.items.length > 0)
    .sort((a, b) => {
      const ai = Math.min(...a.items.map((i) => order.get(i.id) ?? 999));
      const bi = Math.min(...b.items.map((i) => order.get(i.id) ?? 999));
      return ai - bi;
    });
}
