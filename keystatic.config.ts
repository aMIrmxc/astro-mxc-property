import { config, fields, collection, singleton } from '@keystatic/core';
import citiesData from './src/data/cities.json';

import agentsData from "./data/agents.json";

// استخراج داینامیک لیست مشاورین جهت نمایش در فرم ثبت ملک
const agentOptions = [
  { label: "پیش‌فرض سایت (بدون مشاور اختصاصی)", value: "default" },
  ...(Array.isArray(agentsData?.agents)
    ? agentsData.agents.map((agent: any) => ({
        label: `${agent.name} (${agent.id})`,
        value: agent.id,
      }))
    : []),
];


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
    // ==============================
    // سینگلتون اطلاعات پایه و تنظیمات سایت (data/info.json)
    // ==============================
    info: singleton({
      label: 'اطلاعات و تنظیمات سایت (Info)',
      path: 'data/info',
      format: { data: 'json' },
      schema: {
        siteMeta: fields.object(
          {
            title: fields.text({
              label: 'عنوان سایت',
              validation: { isRequired: true },
            }),
            description: fields.text({
              label: 'توضیحات سئو سایت',
              multiline: true,
              validation: { isRequired: true },
            }),
            phone: fields.text({
              label: 'شماره تماس اصلی',
              validation: { isRequired: true },
            }),
            email: fields.text({
              label: 'ایمیل',
            }),
            logo: fields.image({
              label: 'فایل لوگو (logo.png یا logo.svg)',
              directory: 'src/assets/',
              publicPath: '@/assets',
              validation: { isRequired: true },
            }),
            heroImage: fields.image({
              label: 'تصویر هیرو',
              directory: 'src/assets/',
              publicPath: '@/assets',
              validation: { isRequired: true },
            }),
          },
          { label: 'اطلاعات عمومی (Site Meta)' }
        ),

        moreInfo: fields.object(
          {
            workingHours: fields.text({ label: 'ساعات کاری دفتر', description: 'مثال: شنبه تا پنجشنبه، ۹:۰۰ صبح تا ۸:۰۰ شب' }),
            shortAbout: fields.text({ label: 'توضیح کوتاه درباره مجموعه', multiline: true }),
            address: fields.text({ label: 'آدرس فیزیکی دفتر', multiline: true }),
            mapCoordinates: fields.text({
              label: 'مختصات جغرافیایی دفتر روی نقشه',
              description: 'طول و عرض جغرافیایی (مثال: 32.6539, 51.6660)',
            }),
          },
          { label: 'اطلاعات تکمیلی و موقعیت مکانی' }
        ),

        social: fields.object(
          {
            telegram: fields.object(
              {
                pv: fields.text({ label: 'لینک ارتباط مستقیم تلگرام (PV)' }),
                channel: fields.text({ label: 'لینک کانال تلگرام' }),
              },
              { label: 'تلگرام' }
            ),
            whatsapp: fields.object(
              {
                pv: fields.text({ label: 'لینک شماره شخصی واتساپ' }),
                channel: fields.text({ label: 'لینک کانال واتساپ' }),
              },
              { label: 'واتساپ' }
            ),
            bale: fields.object(
              {
                pv: fields.text({ label: 'لینک ارتباط بله' }),
                channel: fields.text({ label: 'لینک کانال بله' }),
              },
              { label: 'بله' }
            ),
            eitaa: fields.object(
              {
                pv: fields.text({ label: 'لینک ارتباط ایتا' }),
                channel: fields.text({ label: 'لینک کانال ایتا' }),
              },
              { label: 'ایتا' }
            ),
            instagram: fields.object(
              {
                url: fields.text({ label: 'لینک صفحه اینستاگرام' }),
              },
              { label: 'اینستاگرام' }
            ),
          },
          { label: 'شبکه‌های اجتماعی و پیام‌رسان‌ها' }
        ),

        ui: fields.object(
          {
            defaultTheme: fields.select({
              label: 'تم پیش‌فرض',
              options: [
                { label: 'روشن (Light)', value: 'light' },
                { label: 'تاریک (Dark)', value: 'dark' },
              ],
              defaultValue: 'light',
            }),
            colors: fields.object(
              {
                light: fields.object(
                  {
                    brandPrimary: fields.text({ label: 'رنگ اصلی (HEX)', defaultValue: '#0284c7' }),
                    brandSecondary: fields.text({ label: 'رنگ ثانویه (HEX)', defaultValue: '#111827' }),
                  },
                  { label: 'رنگ‌های تم روشن' }
                ),
                dark: fields.object(
                  {
                    brandPrimary: fields.text({ label: 'رنگ اصلی (HEX)', defaultValue: '#38bdf8' }),
                    brandSecondary: fields.text({ label: 'رنگ ثانویه (HEX)', defaultValue: '#f9fafb' }),
                  },
                  { label: 'رنگ‌های تم تاریک' }
                ),
              },
              { label: 'رنگ‌بندی رابط کاربری' }
            ),
          },
          { label: 'تنظیمات ظاهری (UI)' }
        ),
      },
    }),
    agents: singleton({
      label: "مشاورین املاک",
      path: "data/agents",
      format: { data: "json" },
      schema: {
        agents: fields.array(
          fields.object({
            id: fields.text({
              label: "شناسه یکتا مشاور (انگلیسی و بدون فاصله، مثلاً: rezaei یا agent1)",
              validation: { isRequired: true },
            }),
            name: fields.text({
              label: "نام و نام خانوادگی",
              validation: { isRequired: true },
            }),
            phone: fields.text({ label: "شماره تماس همراه" }),
            telegram: fields.text({ label: "آیدی یا لینک تلگرام" }),
            bale: fields.text({ label: "آیدی یا لینک بله" }),
            whatsapp: fields.text({ label: "شماره یا لینک واتساپ" }),
          }),
          {
            itemLabel: (props) =>
              props.fields.name.value
                ? `${props.fields.name.value} (${props.fields.id.value || "بدون شناسه"})`
                : "مشاور جدید",
            label: "فهرست مشاورین مجموعه",
          }
        ),
      },
    }),
    about: singleton({
      label: 'درباره ما (About)',
      path: 'data/pages/about',
      format: { contentField: 'content' },
      schema: {
        content: fields.mdx({
          label: 'محتوای صفحه',
          extension: 'mdx',
          options: {
            image: {
              directory: 'src/assets/image',
              publicPath: '@/assets/image',
            },
          },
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
            description: 'مثال: اجاره آپارتمان ۱۲۰ متری نیاوران',
            validation: { isRequired: true },
          },
          slug: {
            label: 'کد آگهی (سیستمی - تغییر ندهید)',
            // ! ساخت شناسه یکتا شامل زمان دقیق (بر حسب ثانیه) + ۲ کاراکتر رندوم برای جلوگیری از تداخل
            generate: () => {
              const timePart = Math.floor(Date.now() / 1000).toString(36); // ۶ رقم زمان دقیق
              const randomPart = Math.random().toString(36).substring(2, 4); // ۲ رقم رندوم
              return randomPart + timePart ;
            },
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

        district: fields.number({ label: 'منطقه' , validation: { isRequired: true } }),
        coordinates: fields.text({ label: "ورود مختصات به صورت یکجا (آزمایشی)", description: "مثال: 32.632486,51.697940", validation: { isRequired: false } }),
        
        floor: fields.number({ label: 'طبقه' }),
        totalFloors: fields.number({ label: 'تعداد کل طبقات' }),
        rooms: fields.number({ label: 'تعداد اتاق', validation: { min: 0 } }),
        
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

                // ! فیلد انتخاب مشاور اختصاصی از میان مشاورین تعریف‌شده
        agent: fields.select({
          label: "مشاور مسئول ملک",
          description: "در صورت انتخاب نکردن، اطلاعات اصلی سایت نمایش داده خواهد شد.",
          options: agentOptions,
          defaultValue: "default",
        }),

        images: fields.array(
          fields.image({
            label: "⚠️ عکس ها را به صورت فشرده شده ارسال کنید.",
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


           





        instagramVideoLink: fields.url({
    label: 'لینک معرفی ویدیویی اینستاگرام',
    description: 'لینک پست یا ریلز اینستاگرام این ملک را وارد کنید',
}),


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

        adminNote: fields.text({
          label: 'یادداشت شخصی (فقط ادمین)',
          description: 'این یادداشت در سایت نمایش داده نخواهد شد و فقط برای مدیریت و یادآوری شخصی شماست.',
          multiline: true,
        }),
      },
    }),
  },
});