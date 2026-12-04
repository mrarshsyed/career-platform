import { MoreVertical } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useId } from 'react';

interface ChartWidgetProps {
  title: string;
  subtitle?: string;
  data: any[];
  dataKey: string;
  xAxisKey: string;
  height?: number;
  showActions?: boolean;
}

export function ChartWidget({
  title,
  subtitle,
  data,
  dataKey,
  xAxisKey,
  height = 300,
  showActions = true
}: ChartWidgetProps) {
  // Generate unique gradient ID for each chart instance using React's useId
  // Replace colons and special characters to make it SVG-safe
  const uniqueId = useId();
  const gradientId = `gradient-${uniqueId.replace(/:/g, '-')}`;

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-neutral-200">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
          {subtitle && <p className="text-sm text-neutral-500 mt-1">{subtitle}</p>}
        </div>
        {showActions && (
          <button className="p-1 hover:bg-neutral-100 rounded-md transition-colors">
            <MoreVertical className="w-5 h-5 text-neutral-500" />
          </button>
        )}
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} key={uniqueId}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} key={`${gradientId}-stop-1`} />
              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} key={`${gradientId}-stop-2`} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" key={`${uniqueId}-grid`} />
          <XAxis
            key={`${uniqueId}-xaxis`}
            dataKey={xAxisKey}
            stroke="#78716c"
            style={{ fontSize: '12px' }}
            tickLine={false}
          />
          <YAxis
            key={`${uniqueId}-yaxis`}
            stroke="#78716c"
            style={{ fontSize: '12px' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            key={`${uniqueId}-tooltip`}
            contentStyle={{
              backgroundColor: '#ffffff',
              border: '1px solid #e7e5e4',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              fontSize: '14px'
            }}
          />
          <Area
            key={`${uniqueId}-area`}
            type="monotone"
            dataKey={dataKey}
            stroke="#4f46e5"
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
