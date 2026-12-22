import { games } from './gaming';
import { byId, departmentOf, inventory, machineIds, type StoreItem } from './store';

// Prefer the same use case across showrooms. Fill spare places from the
// department only where there are too few close alternatives.
const gameIds:string[] = games.map(game=>game.id);
const families = [
  { title: 'Weitere Kaffeemaschinen', ids: [...machineIds] },
  { title: 'Für die Kaffeebar', ids: ['kitchen-kettle', 'buono', 'v60-dripper', 'chemex'] },
  { title: 'Weitere Küchengeräte', ids: ['kitchen-artisan-red', 'kitchen-artisan', 'kitchen-toaster', 'kitchen-kettle'] },
  { title: 'Mehr für deinen Sound', ids: ['speaker', 'otto-speaker', 'headphones', 'otto-tv'], match: ['speaker','otto-speaker','headphones'] },
  { title: 'Für dein Heimkino', ids: ['otto-tv', 'otto-speaker', 'speaker', 'console'], match:['otto-tv'] },
  { title: 'Passend zu Call of Duty', ids: [...gameIds, 'headphones'], match: gameIds },
  { title: 'Für dein Gaming-Setup', ids: ['console', 'monitor', 'headphones', 'stream-deck-mini'], match:['console','monitor','stream-deck-mini'] },
  { title: 'Für deinen Schreibtisch', ids: ['mouse', 'keyboard', 'brio-100', 'monitor', 't7-shield', 'stream-deck-mini'] },
  { title: 'Für dein Wohnzimmer', ids: ['otto-sofa', 'otto-chair', 'otto-table', 'otto-lamp'] },
  { title: 'Weitere Düfte', ids: inventory.perfume.map(p=>p.id) },
  { title: 'Sägen im Vergleich', ids: ['stihl-63','stihl-50','tool-saw','tool-sander'], match: ['stihl-63','stihl-50','tool-saw'] },
  { title: 'Mehr für deine Werkstatt', ids: inventory.tools.map(p=>p.id) },
  { title: 'Mehr aus dem Autohaus', ids: ['avant-423', 'enbergs-arbeitsbuehne', 'wd3', 'felgenreiniger'] },
];

export function recommendationsFor(item: StoreItem) {
  const section=departmentOf(item);
  const family=families.find(group=>(group.match ?? group.ids).includes(item.id));
  const coffee=section==='coffee' && !machineIds.has(item.id);
  const filter=['v60-dripper','chambord','chemex','buono'].includes(item.id);
  const preferred=coffee
    ? [filter?'coffee-filter':'kitchen-dedica', ...machineIds]
    : family?.ids ?? [];
  const title=coffee?'Kaffeemaschinen für dich':family?.title ?? 'Das könnte dir auch gefallen';
  const ids=new Set([...preferred,...inventory[section].map(p=>p.id)]);
  ids.delete(item.id);
  const items=Array.from(ids, id=>byId.get(id)).filter((p):p is StoreItem=>!!p).slice(0,3);
  return {title,items};
}
