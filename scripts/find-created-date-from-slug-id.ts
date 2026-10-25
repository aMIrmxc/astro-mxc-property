function getCreationDateFromSlug(slug: string): Date {
  // کاراکتر اول 'p' و ۲ کاراکتر آخر رندوم هستند؛ ۶ کاراکتر میانی زمان هستند
  const timeHex = slug.slice(1, -2);
  const timestamp = parseInt(timeHex, 36) * 1000;
  return new Date(timestamp);
}


getCreationDateFromSlug("str");

// مثال:
// const date = getCreationDateFromSlug("pv06y1xa7");
// console.log(date.toLocaleString('fa-IR')); // تاریخ و ساعت دقیق شمسی