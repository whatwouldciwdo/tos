import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: LucideIcon;
}

interface PageBreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function PageBreadcrumb({ items }: PageBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] min-w-0">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        const Icon = item.icon;
        const content = (
          <span
            className={`inline-flex items-center gap-2 min-w-0 ${
              isLast
                ? "text-[#111827] font-medium"
                : "text-[#71717a] hover:text-[#111827] transition-colors"
            }`}
          >
            {Icon && (
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                  isLast
                    ? "bg-[#e4e4e7] text-[#52525b]"
                    : "bg-[#f4f4f5] text-[#71717a]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.9} aria-hidden="true" />
              </span>
            )}
            <span className="truncate">{item.label}</span>
          </span>
        );

        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-2 min-w-0">
            {idx > 0 && (
              <ChevronRight
                className="w-3.5 h-3.5 text-[#a1a1aa] shrink-0"
                aria-hidden="true"
              />
            )}
            {item.href && !isLast ? (
              <Link href={item.href} className="inline-flex items-center min-w-0">
                {content}
              </Link>
            ) : (
              content
            )}
          </span>
        );
      })}
    </nav>
  );
}
