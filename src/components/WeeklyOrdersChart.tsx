import { FormEvent, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import {
  DrinkSizeOption,
  MenuItem,
  OrderEvent,
  formatHNL,
  getDrinkSizes,
} from '../data/menu';
import { formatLocalDayKey } from '../services/cmsService';

interface WeeklyOrdersChartProps {
  items: MenuItem[];
  orderEvents: OrderEvent[];
  saving: boolean;
  onLogCounterOrder: (item: MenuItem, size: DrinkSizeOption) => Promise<void>;
  onDeleteOrderEvent: (id: string) => Promise<void>;
  onClearAllOrders: () => Promise<void>;
}

interface ProductRankingDatum {
  name: string;
  shortName: string;
  orders: number;
  revenue: number;
  whatsapp: number;
  barra: number;
}

interface DailyTrendDatum {
  dayKey: string;
  label: string;
  orders: number;
  revenue: number;
}

const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function buildLastSevenDays(): Array<{ dayKey: string; label: string }> {
  const days: Array<{ dayKey: string; label: string }> = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dayKey = formatLocalDayKey(d);
    const weekday = WEEKDAY_SHORT[d.getDay()];
    const dayNum = String(d.getDate()).padStart(2, '0');
    days.push({ dayKey, label: `${weekday} ${dayNum}` });
  }
  return days;
}

function truncateLabel(text: string, maxLen = 20): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function WeeklyOrdersChart({
  items,
  orderEvents,
  saving,
  onLogCounterOrder,
  onDeleteOrderEvent,
  onClearAllOrders,
}: WeeklyOrdersChartProps) {
  const [selectedItemId, setSelectedItemId] = useState<string>(items[0]?.id ?? '');
  const [selectedSizeLabel, setSelectedSizeLabel] = useState<string>('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const lastSevenDays = useMemo(() => buildLastSevenDays(), []);
  const weekDaySet = useMemo(
    () => new Set(lastSevenDays.map((d) => d.dayKey)),
    [lastSevenDays]
  );

  const weeklyEvents = useMemo(
    () => orderEvents.filter((evt) => weekDaySet.has(evt.dayKey)),
    [orderEvents, weekDaySet]
  );

  const topProductsData = useMemo<ProductRankingDatum[]>(() => {
    const grouped = new Map<string, ProductRankingDatum>();
    for (const evt of weeklyEvents) {
      const key = evt.itemName.trim();
      const existing = grouped.get(key) ?? {
        name: key,
        shortName: truncateLabel(key, 22),
        orders: 0,
        revenue: 0,
        whatsapp: 0,
        barra: 0,
      };
      existing.orders += 1;
      existing.revenue += evt.price;
      if (evt.source === 'barra') {
        existing.barra += 1;
      } else {
        existing.whatsapp += 1;
      }
      grouped.set(key, existing);
    }
    return Array.from(grouped.values()).sort(
      (a, b) => b.orders - a.orders || b.revenue - a.revenue
    );
  }, [weeklyEvents]);

  const dailyTrendData = useMemo<DailyTrendDatum[]>(() => {
    const byDay = new Map<string, { orders: number; revenue: number }>();
    for (const evt of weeklyEvents) {
      const curr = byDay.get(evt.dayKey) ?? { orders: 0, revenue: 0 };
      curr.orders += 1;
      curr.revenue += evt.price;
      byDay.set(evt.dayKey, curr);
    }
    return lastSevenDays.map((day) => {
      const stats = byDay.get(day.dayKey) ?? { orders: 0, revenue: 0 };
      return {
        dayKey: day.dayKey,
        label: day.label,
        orders: stats.orders,
        revenue: stats.revenue,
      };
    });
  }, [weeklyEvents, lastSevenDays]);

  const totalWeeklyOrders = weeklyEvents.length;
  const totalWeeklyRevenue = weeklyEvents.reduce((sum, evt) => sum + evt.price, 0);
  const topProduct = topProductsData[0] ?? null;

  const activeLogDrink =
    items.find((i) => i.id === selectedItemId) ?? items[0] ?? null;
  const activeLogSizes = activeLogDrink ? getDrinkSizes(activeLogDrink) : [];
  const effectiveSizeOption =
    activeLogSizes.find((s) => s.label === selectedSizeLabel) ?? activeLogSizes[0] ?? null;

  const handleCounterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeLogDrink || !effectiveSizeOption) return;
    await onLogCounterOrder(activeLogDrink, effectiveSizeOption);
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Pedidos (7 días)
          </p>
          <p className="font-display text-2xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {totalWeeklyOrders}
          </p>
        </div>
        <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Producto líder
          </p>
          <p className="font-display text-base font-bold text-[var(--ink-primary)] mt-1 truncate">
            {topProduct ? topProduct.name : 'Sin pedidos aún'}
          </p>
          {topProduct && (
            <p className="text-xs text-[var(--ink-secondary)] tabular-nums">
              {topProduct.orders} {topProduct.orders === 1 ? 'pedido' : 'pedidos'}
            </p>
          )}
        </div>
        <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Estimado semanal
          </p>
          <p className="font-display text-2xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {formatHNL(totalWeeklyRevenue)}
          </p>
        </div>
      </div>

      {/* Primary Recharts Visualization: Most Ordered Products This Week */}
      <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
            Productos más pedidos en la semana
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Ranking en vivo de los últimos 7 días entre pedidos por WhatsApp y barra.
          </p>
        </div>

        {topProductsData.length === 0 ? (
          <div className="py-10 px-4 text-center border border-dashed border-[var(--border-hairline)] rounded-xl bg-white">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Todavía no hay pedidos registrados esta semana
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-md mx-auto leading-relaxed">
              Las gráficas se actualizan automáticamente cada vez que un cliente presiona Pedir por WhatsApp en el menú o cuando registras una venta en barra abajo.
            </p>
          </div>
        ) : (
          <div
            className="w-full"
            style={{ height: Math.max(200, topProductsData.length * 48 + 36) }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProductsData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#71717A', fontSize: 11 }}
                  axisLine={{ stroke: '#E4E4E7' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={136}
                  tick={{ fill: '#0D0E12', fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(20, 71, 198, 0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const datum = payload[0].payload as ProductRankingDatum;
                    return (
                      <div className="bg-white border border-[#E4E4E7] rounded-xl px-3.5 py-2.5 shadow-lg text-xs">
                        <p className="font-bold text-[#0D0E12] mb-1">{datum.name}</p>
                        <p className="text-[#4B5563] tabular-nums">
                          Total: <span className="font-semibold text-[#0D0E12]">{datum.orders}</span> pedidos ({formatHNL(datum.revenue)})
                        </p>
                        <p className="text-[#71717A] tabular-nums mt-0.5">
                          WhatsApp: {datum.whatsapp} / Barra: {datum.barra}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="orders" radius={[0, 6, 6, 0]} barSize={24}>
                  {topProductsData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx === 0 ? '#1447C6' : idx === 1 ? '#3B82F6' : '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Secondary Recharts Visualization: 7-Day Daily Trend */}
      <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
            Actividad diaria (últimos 7 días)
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Distribución de pedidos por día para identificar tus jornadas de mayor demanda.
          </p>
        </div>

        <div className="w-full h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dailyTrendData}
              margin={{ top: 8, right: 8, left: -20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#71717A', fontSize: 11 }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#71717A', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(20, 71, 198, 0.06)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const datum = payload[0].payload as DailyTrendDatum;
                  return (
                    <div className="bg-white border border-[#E4E4E7] rounded-xl px-3 py-2 shadow-lg text-xs">
                      <p className="font-bold text-[#0D0E12]">{datum.label}</p>
                      <p className="text-[#4B5563] tabular-nums">
                        {datum.orders} {datum.orders === 1 ? 'pedido' : 'pedidos'} ({formatHNL(datum.revenue)})
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="orders" fill="#1447C6" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Counter Order Logger (real walk-in sales at the coffee bar) */}
      {items.length > 0 && (
        <form
          onSubmit={handleCounterSubmit}
          className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3"
        >
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
              Registrar pedido en barra
            </h3>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Suma al instante ventas atendidas directamente en mostrador.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={activeLogDrink?.id ?? ''}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                setSelectedSizeLabel('');
              }}
              aria-label="Producto vendido"
              className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={effectiveSizeOption?.label ?? ''}
              onChange={(e) => setSelectedSizeLabel(e.target.value)}
              aria-label="Tamaño vendido"
              className="w-full sm:w-36 px-3 py-2 text-xs sm:text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
            >
              {activeLogSizes.map((s) => (
                <option key={s.label} value={s.label}>
                  {s.label} ({formatHNL(s.price)})
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={saving || !activeLogDrink || !effectiveSizeOption}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Registrar</span>
            </button>
          </div>
        </form>
      )}

      {/* Recent Order Log History */}
      {weeklyEvents.length > 0 && (
        <div className="border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              Últimos movimientos ({weeklyEvents.length})
            </p>
            {confirmClearAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    await onClearAllOrders();
                    setConfirmClearAll(false);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-rose-700 text-white rounded-md cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] rounded-md cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="text-[11px] font-semibold text-[var(--ink-muted)] hover:text-rose-700 cursor-pointer"
              >
                Vaciar historial
              </button>
            )}
          </div>
          <div className="divide-y divide-[var(--border-hairline)] max-h-56 overflow-y-auto bg-white">
            {weeklyEvents.slice(0, 12).map((evt) => (
              <div
                key={evt.id}
                className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--ink-primary)] truncate">
                    {evt.itemName} ({evt.sizeLabel})
                  </p>
                  <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {evt.dayKey} / {evt.source === 'barra' ? 'Barra' : 'WhatsApp'} /{' '}
                    {formatHNL(evt.price)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onDeleteOrderEvent(evt.id)}
                  title="Eliminar registro"
                  aria-label={`Eliminar registro de ${evt.itemName}`}
                  className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-rose-700 hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
