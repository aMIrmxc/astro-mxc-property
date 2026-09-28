import { config, fields, collection, singleton } from '@keystatic/core';

export default config({
  storage: {
    kind: 'local',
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
    properties: collection({
      label: 'آگهی‌های املاک',
      slugField: 'title',
      path: 'content/properties/*/index',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({
          name: {
            label: 'عنوان آگهی',
            description: 'عنوان آگهی را وارد کنید. کد آگهی به صورت خودکار تولید می‌شود.',
          },
          slug: {
            label: 'کد آگهی (سیستمی - تغییر ندهید)',
            generate: () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
          },
        }),

        listingType: fields.select({
          label: 'نوع آگهی',
          options: [
            { label: 'فروش', value: 'sale' },
            { label: 'اجاره', value: 'rent' },
          ],
          defaultValue: 'sale',
        }),

        propertyType: fields.select({
          label: 'نوع ملک',
          options: [
            { label: 'آپارتمان مسکونی', value: 'residential-apartment' },
            { label: 'ویلا مسکونی', value: 'residential-villa' },
            { label: 'تجاری', value: 'commercial' },
          ],
          defaultValue: 'residential-apartment',
        }),

        publishDate: fields.date({
          label: 'تاریخ انتشار',
          defaultValue: { kind: 'today' },
        }),

        expireDate: fields.date({
          label: 'تاریخ انقضا',
          description: '(اختیاری) تاریخ پایان اعتبار آگهی',
        }),

        status: fields.select({
          label: 'وضعیت آگهی',
          options: [
            { label: 'موجود', value: 'available' },
            { label: 'رزرو', value: 'reserved' },
            { label: 'فروخته‌شده', value: 'sold' },
            { label: 'اجاره‌رفته', value: 'rented' },
          ],
          defaultValue: 'available',
        }),

        pinned: fields.checkbox({
          label: 'آگهی ویژه',
          description: 'آگهی‌های ویژه در بالای لیست نمایش داده می‌شوند.',
          defaultValue: false,
        }),

        province: fields.text({
          label: 'استان',
          validation: { isRequired: true },
        }),

        city: fields.text({
          label: 'شهر',
          validation: { isRequired: true },
        }),

        district: fields.text({
          label: 'منطقه',
        }),

        neighborhood: fields.text({
          label: 'محله',
        }),

        lat: fields.number({
          label: 'عرض جغرافیایی (Latitude)',
          validation: { isRequired: true },
          step: 0.000001,
        }),

        lng: fields.number({
          label: 'طول جغرافیایی (Longitude)',
          validation: { isRequired: true },
          step: 0.000001,
        }),

        area: fields.number({
          label: 'متراژ (متر مربع)',
          validation: { isRequired: true, min: 0 },
        }),

        rooms: fields.number({
          label: 'تعداد اتاق',
          validation: { isRequired: true, min: 0 },
        }),

        floor: fields.number({
          label: 'طبقه',
        }),

        totalFloors: fields.number({
          label: 'تعداد کل طبقات',
        }),

        year: fields.number({
          label: 'سال ساخت',
        }),

        price: fields.number({
          label: 'قیمت کل (میلیون تومان)',
        }),

        deposit: fields.number({
          label: 'ودیعه (میلیون تومان)',
        }),

        monthlyRent: fields.number({
          label: 'اجاره ماهانه (میلیون تومان)',
        }),

        hasParking: fields.checkbox({
          label: 'پارکینگ',
          defaultValue: false,
        }),

        hasElevator: fields.checkbox({
          label: 'آسانسور',
          defaultValue: false,
        }),

        hasStorage: fields.checkbox({
          label: 'انباری',
          defaultValue: false,
        }),

        hasBalcony: fields.checkbox({
          label: 'بالکن',
          defaultValue: false,
        }),

        coverImage: fields.array(
          fields.image({
            label: 'تصویر آگهی',
            directory: 'content/properties',
            publicPath: '@/assets/image/properties',
          }),
          {
            label: 'تصاویر آگهی',
            description: 'حداقل یک تصویر برای آگهی آپلود کنید.',
            itemLabel: (props) => props.value?.filename ?? 'تصویر',
            validation: { length: { min: 1 } },
          }
        ),

        content: fields.mdx({
          label: 'توضیحات تکمیلی',
          description: 'توضیحات کامل و جزئیات ملک را اینجا بنویسید.',
          extension: 'md',
        }),
      },
    }),
  },
});
