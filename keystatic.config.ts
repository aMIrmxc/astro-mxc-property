import { config, fields, collection, singleton } from '@keystatic/core';
import citiesData from './src/data/cities.json';

// استخراج لیست استان‌ها از فایل JSON
const provinces = citiesData.map(p => ({ label: p.name, value: p.name }));



export default config({
  storage: {
    kind: 'local',
  },

  ui: {
    brand: { name: 'Panel by kara-code.ir' },
  },

  singletons: {
    about: singleton({
      label: 'درباره ما (About)',
      path: 'data/pages/about',
      format: { data: 'json' },
      schema: {
        title: fields.text({ label: 'عنوان صفحه', description: 'عنوانی که در تب مرورگر و هدر صفحه نمایش داده می‌شود.' }),
        description: fields.text({ label: 'توضیحات سئو', multiline: true, description: 'این متن برای متاتگ Description و سئوی صفحه استفاده می‌شود.' }),
        header: fields.text({ label: 'عنوان اصلی', description: 'عنوان که در ابتدای محتوای صفحه نمایش داده می‌شود.' }),
        paragraph: fields.text({ label: 'متن صفحه', multiline: true, description: 'متن اصلی صفحه درباره ما.' }),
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
            description: 'مثال: اجاره آپارتمان ۱۲۰ متری نیاوران',
            validation: { isRequired: true },
          },
          slug: {
            label: 'کد آگهی (سیستمی - تغییر ندهید)',
            // generate: () => Math.random().toString(36).slice(2, 8).padEnd(6, 'X'),
            generate: () => 'p' + Date.now().toString(36).slice(-6),
          },
        }),

        propertyType: fields.select({
          label: 'نوع ملک',
          options: [
            { label: 'آپارتمان مسکونی', value: 'apartment' },
            { label: 'ویلا مسکونی', value: 'villa' },
            { label: 'تجاری', value: 'commercial' },
          ],
          defaultValue: 'apartment',
        }),

        area: fields.number({ label: 'متراژ (متر مربع)', validation: { min: 0, isRequired: true } }),

        deal: fields.conditional(
          fields.select({
            label: 'نوع معامله',
            options: [
              { label: 'فروش', value: 'sale' },
              { label: 'اجاره', value: 'rent' },
            ],
            defaultValue: 'sale',
          }),
          {
            sale: fields.object({
              price: fields.number({ label: 'قیمت کل (تومان)', validation: { isRequired: true }, step: 1000000 }),
            }),
            rent: fields.object({
              deposit: fields.number({ label: 'ودیعه (تومان)', validation: { isRequired: true }, step: 1000000 }),
              monthlyRent: fields.number({ label: 'اجاره ماهانه (تومان)', validation: { isRequired: true }, step: 1000000 }),
            }),
          }
        ),

        publishDate: fields.date({ label: 'تاریخ انتشار', defaultValue: { kind: 'today' } }),

        status: fields.select({
          label: 'وضعیت آگهی',
          options: [
            { label: 'موجود', value: 'موجود' },
            { label: 'فروخته‌شده', value: 'فروخته‌شده' },
            { label: 'اجاره‌رفته', value: 'اجاره‌رفته' },
          ],
          defaultValue: 'موجود',
        }),

        pinned: fields.checkbox({ label: 'آگهی ویژه' }),

        // ==============================
        // بخش شرطی استان و شهر
        // ==============================
                // ==============================
        // بخش ترکیبی استان و شهر (شرطی و هوشمند)
        // ==============================
        region: fields.conditional(
          fields.select({
            label: 'استان',
            options: provinces,
            defaultValue: 'تهران',
          }),
          Object.fromEntries(
            citiesData.map(province => {
              const cityOptions = province.cities.map(c => ({ label: c.name, value: c.name }));
              return [
                province.name,
                fields.select({
                  label: 'شهر',
                  options: cityOptions,
                  defaultValue: cityOptions[0]?.value || '',
                })
              ];
            })
          )
        ),

        district: fields.text({ label: 'منطقه / محله' }),




        coordinates: fields.text({ label: "ورود مختصات به صورت یکجا (آزمایشی)", description: "مثال: 32.632486,51.697940", validation: { isRequired: false } }),

        // latitude: fields.number({ label: 'عرض جغرافیایی (Latitude)', validation: { isRequired: false } }),
        // longitude: fields.number({ label: 'طول جغرافیایی (Longitude)', validation: { isRequired: false } }),



        
        floor: fields.number({ label: 'طبقه' }),
        totalFloors: fields.number({ label: 'تعداد کل طبقات' }),
        rooms: fields.number({ label: 'تعداد اتاق', validation: { min: 0 } }),
        
        // اعمال محدودیت سال ساخت
        yearBuilt: fields.number({ 
          label: 'سال ساخت', 
          validation: { min: 1300, max: 1500 } 
        }),

        hasParking: fields.checkbox({ label: 'پارکینگ' }),
        hasElevator: fields.checkbox({ label: 'آسانسور' }),
        hasStorage: fields.checkbox({ label: 'انباری' }),
        hasBalcony: fields.checkbox({ label: 'بالکن' }),

        additionalFeatures: fields.object({
          coolingHeating: fields.text({ label: 'نوع سرمایش و گرمایش', description: 'مثال: داکت اسپلیت ال‌جی' }),
          floorMaterial: fields.text({ label: 'جنس کف', description: 'مثال: سنگ دهبید ۸۰*۸۰' }),
          restroom: fields.text({ label: 'نوع سرویس بهداشتی', description: 'مثال: ایرانی و فرنگی (وال‌هنگ)' }),
          waterHeater: fields.text({ label: 'نحوه تامین آب گرم', description: 'مثال: پکیج' }),
          documentStatus: fields.text({ label: 'وضعیت سند', description: 'مثال: تک‌برگ آماده انتقال' }),
          amenities: fields.text({ label: 'مشاعات و سایر امکانات', description: 'مثال: لابی مجلل، سرایدار مقیم', multiline: true }),
        }, {
          label: ' مشخصات تکمیلی',
          description: 'جزئیات دقیق‌تر ملک',
        }),

        images: fields.array(
          fields.image({
            label: 'فایل تصویر',
            directory: 'src/assets/image/properties',
            publicPath: '@/assets/image/properties',
          }),
          {
            label: 'گالری تصاویر',
            itemLabel: (props) => {
              const val = props.value;
              if (typeof val === 'string') {
//@ts-ignore
                return val.split('/').pop() || 'تصویر ذخیره شده';
              }
              if (val && typeof val === 'object' && 'filename' in val) {
                return val.filename;
              }
              return 'بدون تصویر (فایلی انتخاب نشده)';
            },
          }
        ),

        indexInSearch: fields.checkbox({
  label: "نمایش در نتایج گوگل (Index)",
  description: "اگر تیک بخورد، آگهی در گوگل ایندکس می‌شود. اگر تیک نخورد , آگهی مخفی می‌ماند.",
  defaultValue: true,
}),


        content: fields.mdx({
          label: 'توضیحات تکمیلی',
          extension: 'md',
          options: {
            image: {
              directory: 'src/assets/image/properties',
              publicPath: '@/assets/image/properties',
            },
          },
        }),


         // فیلد یادداشت شخصی ادمین
        adminNote: fields.text({
          label: 'یادداشت شخصی (فقط ادمین)',
          description: 'این یادداشت در سایت نمایش داده نخواهد شد و فقط برای مدیریت و یادآوری شخصی شماست.',
          multiline: true,
        }),

      },
    }),
  },
});