import { config, fields, collection, singleton } from '@keystatic/core';



export default config({
  storage: {
  kind: 'cloud',
  },
  cloud: {
    project: 'amirmxc/astro-mxc',
  },

  ui: {
    brand: { name: 'Admin Panel - MXC' },
  },

  singletons: {
    about: singleton({
      label: 'درباره ما (About)',
      path: 'data/pages/about',
      format: { data: 'json' },
      schema: {
        title: fields.text({ label: 'عنوان صفحه', description: 'عنوانی که در تب مرورگر و هدر صفحه نمایش داده می‌شود.' }),
        description: fields.text({ label: 'توضیحات سئو', multiline: true, description: 'این متن برای متاتگ Description و سئوی صفحه استفاده می‌شود.' }),
        
      header: fields.text({
        label: 'عنوان اصلی',
        description: 'عنوان H1 که در ابتدای محتوای صفحه نمایش داده می‌شود.',
      }),

      paragraph: fields.text({
        label: 'متن صفحه',
        multiline: true,
        description: 'متن اصلی صفحه درباره ما.',
      }),

      },
    }),
    faq: singleton({
      label: 'سوالات متداول (FAQ)',
      path: 'data/pages/faq',
      format: { data: 'json' },
      schema: {
        title: fields.text({ label: 'عنوان صفحه', description: 'مثال: سوالات متداول کاربران' }),
        questions: fields.array(
          fields.object({
            question: fields.text({ label: 'سوال', description: 'تیتر سوال' }),
            answer: fields.text({ label: 'جواب', multiline: true, description: 'پاسخ کامل به سوال' }),
          }),
          { label: 'لیست سوالات', itemLabel: (props) => props.fields.question.value }
        ),
      },
    }),
  },

  collections: {
    posts: collection({
      label: 'مقالات (Posts)',
      slugField: 'slug',
      path: `content/posts/**/index`, 
      format: { contentField: 'content' },
      schema: {
        
        
        
        title: fields.text({
          label: 'عنوان مقاله (Title)',
          description: 'تیتر اصلی مقاله که به کاربر نمایش داده می‌شود. (مثال: آموزش جامع ریاضی - درس اول)',
          validation: { length: { max: 60 }, isRequired: true },
        }),
        
        description: fields.text({
          label: 'توضیحات کوتاه (Description)',
          description: 'یک پاراگراف کوتاه برای نمایش در لیست مقالات و سئوی گوگل.',
          validation: { isRequired: true },
          multiline: true,
        }),

        slug: fields.text({
          label: 'آدرس url (Slug)',
          description: `مهم: این فیلد آدرس مقاله را می‌سازد. برای دسته‌بندی تودرتو از اسلش استفاده کنید.
          مثال:
          math/learn/lesson-one (فقط حروف انگلیسی، بدون فاصله)`,
          validation: { isRequired: true }
        }),
        
        publishDate: fields.date({
          label: 'تاریخ انتشار (Publish Date)',
          description: 'تاریخی که در سایت به عنوان زمان انتشار مقاله ثبت می‌شود.',
          validation: { isRequired: true },
        }),
        
        updatedDate: fields.date({
          label: 'تاریخ بروزرسانی (Updated Date)',
          description: '(اختیاری) اگر مقاله را آپدیت کردید، این تاریخ را تنظیم کنید.',
        }),


        coverImage: fields.object({
          src: fields.image({
            label: 'عکس کاور (Cover Image)',
            description: '(اختیاری) عکسی که در بالای مقاله و کارت‌های وبلاگ نمایش داده می‌شود. اگر عکسی آپلود نکنید، چیزی نمایش داده نمی‌شود.',
            directory: 'src/assets/image/posts',
            publicPath: '@/assets/image/posts',
          })
        }),

        tags: fields.array(
          fields.text({ label: 'نام تگ' }),
          { 
            label: 'تگ‌ها (Tags)', 
            description: 'کلمات کلیدی مرتبط با مقاله.',
            itemLabel: (props) => props.value 
          }
        ),


        draft: fields.checkbox({
          label: 'پیش‌نویس (Draft)',
          description: 'اگر تیک بزنید، این مقاله به صورت پیش نویس در سایت نمایش داده خواهد شد.',
          defaultValue: false,
        }),
        
        english: fields.checkbox({
          label: 'مقاله انگلیسی است؟ (English)',
          description: 'اگر تیک بزنید، ساختار مقاله برای زبان انگلیسی (چپ‌چین) تنظیم می‌شود.',
          defaultValue: false,
        }),
        
        pinned: fields.checkbox({
          label: 'پین شود؟ (Pinned)',
          description: 'با زدن این تیک، این مقاله در بالای لیست مقالات سنجاق می‌شود.',
          defaultValue: false,
        }),

        ogImage: fields.image({
          label: 'عکس شبکه‌های اجتماعی (OG Image)',
          description: '(اختیاری) عکسی که هنگام اشتراک‌گذاری لینک در تلگرام، توییتر و... نمایش داده می‌شود.',
          directory: 'src/assets/image/posts',
          publicPath: '@/assets/image/posts',
        }),

        content: fields.markdoc({
          label: 'محتوای اصلی مقاله',
          description: 'متن مقاله خود را اینجا بنویسید. برای آپلود عکس داخل متن، از دکمه اضافه کردن عکس در منو استفاده کنید.',
          extension: 'md',
          options: {
            image: {
              directory: 'src/assets/image/posts',
              publicPath: '@/assets/image/posts',
            },
          },
        }
      ),
      },
    }),
  },
});
