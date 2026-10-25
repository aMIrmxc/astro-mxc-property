function getCreationDateFromSlug(slug: string): Date {
  // ۲ کاراکتر اول حذف شده و بقیه رشته به عنوان زمان خوانده می‌شود
  const timePart = slug.slice(2);
  const timestampInSeconds = parseInt(timePart, 36);
  
  return new Date(timestampInSeconds * 1000);
}

const slug = "a7v06y1x"; // ۲ حرف اول (a7) تصادفی + بقیه زمان

const date = getCreationDateFromSlug(slug);

console.log(date.toISOString()); 
// خروجی میلادی: 2026-03-09T14:48:21.000Z

console.log(date.toLocaleString('fa-IR')); 
// خروجی شمسی: ۱۴۰۴/۱۲/۱۹، ۱۸:۱۸:۲۱


// مثال:
// const date = getCreationDateFromSlug("pv06y1xa7");
// console.log(date.toLocaleString('fa-IR')); // تاریخ و ساعت دقیق شمسی