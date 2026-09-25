---
title: "یک پست از المان‌های مارک‌داون"
description: "این پست برای آزمایش و فهرست کردن تعدادی از المان‌های مختلف مارک‌داون است"
publishDate: "22 Feb 2023"
updatedDate: 22 Jan 2024
tags: ["تست", "مارک‌داون"]
coverImage:
  src: "@/assets/image/posts/markdown-elements/cover.png"
pinned: true
---

## این یک عنوان H2 است

### این یک عنوان H3 است

#### این یک عنوان H4 است

##### این یک عنوان H5 است

###### این یک عنوان H6 است

## خطوط افقی

---

---

---

## تأکید

**این متن بولد است**

_این متن ایتالیک است_

~~خط‌خورده~~

## نقل قول‌ها

"نقل قول دوتایی" و 'نقل قول تکی'

## نقل قول‌های بلوکی

> نقل قول‌های بلوکی می‌توانند تودرتو هم بشوند...
>
> > ...با استفاده از علامت بزرگ‌ترِ اضافی درست کنار همدیگر...

## ارجاعات

یک مثال حاوی یک ارجاع قابل کلیک[^1] با پیوند به منبع.

مثال دوم حاوی یک ارجاع[^2] با پیوند به منبع.

[^1]: ارجاع اولین پانویس با پیوند بازگشت به محتوا.

[^2]: ارجاع دوم با یک پیوند.

اگر این مثال را در `src/content/post/markdown-elements/index.md` بررسی کنید، متوجه خواهید شد که ارجاعات و عنوان «پانویس‌ها» به انتهای صفحه از طریق پلاگین [remark-rehype](https://github.com/remarkjs/remark-rehype#options) اضافه شده‌اند.

## لیست‌ها

نامرتب

- با شروع یک خط با `+`، `-` یا `*` یک لیست بسازید
- زیرلیست‌ها با دو فاصله تورفتگی ساخته می‌شوند:
  - تغییر کاراکتر نشانه‌گذار، شروع لیست جدید را اجباری می‌کند:
    - Ac tristique libero volutpat at
    - Facilisis in pretium nisl aliquet
    - Nulla volutpat aliquam velit
- خیلی آسان!

مرتب

1. Lorem ipsum dolor sit amet
2. Consectetur adipiscing elit
3. Integer molestie lorem at massa

4. می‌توانید از شماره‌های ترتیبی استفاده کنید...
5. ...یا همهٔ شماره‌ها را به صورت `1.` نگه دارید

شروع شماره‌گذاری با آفست:

57. foo
1. bar

## کد

کد درون‌خطی `code`

کد تورفته

    // Some comments
    line 1 of code
    line 2 of code
    line 3 of code

حصارهای بلوک کد

```
Sample text here...
```

رنگ‌آمیزی نحوی

```js
var foo = function (bar) {
	return bar++;
};

console.log(foo(5));
```

### مثال‌های کد رسا

افزودن یک عنوان

```js title="file.js"
console.log("Title example");
```

یک ترمینال bash

```bash
echo "A base terminal example"
```

برجسته‌سازی خطوط کد

```js title="line-markers.js" del={2} ins={3-4} {6}
function demo() {
	console.log("this line is marked as deleted");
	// This line and the next one are marked as inserted
	console.log("this is the second inserted line");

	return "this line uses the neutral default marker type";
}
```

[کد رسا](https://expressive-code.com/) قابلیت‌های بسیار بیشتری از آنچه اینجا نشان داده شد دارد و شامل [شخصی‌سازی](https://expressive-code.com/reference/configuration/) زیادی می‌شود.

## جداول

| گزینه   | توضیحات                                                                                       |
| ------- | --------------------------------------------------------------------------------------------- |
| data    | مسیر فایل‌های داده برای تأمین داده‌ای که به قالب‌ها ارسال می‌شود.                             |
| engine  | موتوری که برای پردازش قالب‌ها استفاده می‌شود. Handlebars پیش‌فرض است.                         |
| ext     | پسوندی که برای فایل‌های مقصد استفاده می‌شود.                                                  |

### ترازبندی جدول

| آیتم         | قیمت | تعداد موجودی |
| ------------ | :--: | -----------: |
| سیب‌های آبدار | 1.99 |          739 |
| موزها        | 1.89 |            6 |

### المان‌های کیبورد

| عملیات                    | میانبر                                     |
| ------------------------- | ------------------------------------------ |
| تقسیم عمودی               | <kbd>Alt+Shift++</kbd>                     |
| تقسیم افقی                | <kbd>Alt+Shift+-</kbd>                     |
| تقسیم خودکار              | <kbd>Alt+Shift+d</kbd>                     |
| جابجایی بین بخش‌های تقسیم | <kbd>Alt</kbd> + کلیدهای جهت‌نما           |
| تغییر اندازهٔ یک بخش      | <kbd>Alt+Shift</kbd> + کلیدهای جهت‌نما     |
| بستن یک بخش               | <kbd>Ctrl+Shift+W</kbd>                    |
| حداکثر کردن یک پنل        | <kbd>Ctrl+Shift+P</kbd> + تغییر حالت زوم پنل |

## تصاویر

تصویر در همان slug پست ها اما در پوشه عکس ها باید قرار داده شود : `"/src/assets/image/posts/markdown-elements/cover.png"`

![عکس کاور](@/assets/image/posts/markdown-elements/cover.png)

## پیوندها

[محتوایی از markdown-it](https://markdown-it.github.io/)