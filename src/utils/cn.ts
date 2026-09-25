import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * تابعی برای ترکیب هوشمند کلاس‌های Tailwind و حل تضادهای آن‌ها
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}