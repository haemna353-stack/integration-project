'use client';

import Link from 'next/link';

interface KPICardProps {
  name: string;
  value: string | number;
  icon: string;
  color: string;
  href?: string;
  trend?: { value: number; label: string };
}

export function KPICard({ name, value, icon, color, href, trend }: KPICardProps) {
  const content = (
    <div className="card-hover p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-secondary-600">{name}</p>
          <p className="mt-1 text-2xl font-bold text-secondary-900">{value}</p>
          {trend && (
            <p className="mt-1 text-sm font-medium text-green-600 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              {trend.value > 0 ? '+' : ''}{trend.value}% {trend.label}
            </p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
          </svg>
        </div>
      </div>
    </div>
  );

  if (href) {
    return <Link href={href} className="block">{content}</Link>;
  }

  return <div>{content}</div>;
}