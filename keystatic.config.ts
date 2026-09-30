import { config, fields, collection, singleton } from '@keystatic/core';



// لیست استان‌های ایران
const provinces = [
  'آذربایجان‌شرقی', 'آذربایجان‌غربی', 'اردبیل', 'اصفهان', 'البرز', 'ایلام', 'بوشهر', 'تهران',
  'چهارمحال‌و‌بختیاری', 'خراسان‌جنوبی', 'خراسان‌رضوی', 'خراسان‌شمالی', 'خوزستان', 'زنجان',
  'سمنان', 'سیستان‌و‌بلوچستان', 'فارس', 'قزوین', 'قم', 'کردستان', 'کرمان', 'کرمانشاه',
  'کهگیلویه‌و‌بویراحمد', 'گلستان', 'گیلان', 'لرستان', 'مازندران', 'مرکزی', 'هرمزگان', 'همدان', 'یزد'
].map(p => ({ label: p, value: p }));


export default config({
  storage: {
    kind: 'local',
  },


  ui: {
    brand: { name: 'Admin Panel by kara-code.ir' },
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
          description: 'عنوان که در ابتدای محتوای صفحه نمایش داده می‌شود.',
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
            description: 'مثال: اجاره آپارتمان ۱۲۰ متری نیاوران',
            validation: { isRequired: true },
          },
          slug: {
            label: 'کد آگهی (سیستمی - تغییر ندهید)',
            generate: () => Math.random().toString(36).slice(2, 8).padEnd(6, 'X'),
          },
        }),

        propertyType: fields.select({
          label: 'نوع ملک',
          options: [
            { label: 'آپارتمان مسکونی', value: 'آپارتمان' },
            { label: 'ویلا مسکونی', value: 'ویلا' },
            { label: 'تجاری', value: 'تجاری' },
          ],
          defaultValue: 'آپارتمان',
        }),

        area: fields.number({ label: 'متراژ (متر مربع)', validation: { min: 0 , isRequired: true  } }),


        // بخش شرطی معامله
        deal: fields.conditional(
          fields.select({
            label: 'نوع معامله',
            options: [
              { label: 'فروش', value: 'فروش' },
              { label: 'اجاره', value: 'اجاره' },
            ],
            defaultValue: 'فروش',
          }),
          {
            فروش: fields.object({
              price: fields.number({ label: 'قیمت کل (تومان)', validation: { isRequired: true }, step: 1000000  }),
            }),
            اجاره: fields.object({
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

        province: fields.select({
          label: 'استان',
          options: provinces,
          defaultValue: 'تهران',
        }),

        city: fields.text({
          label: 'شهر',
          validation: { isRequired: true },
          description: 'توجه مهم:‌ نام شهر را به دقت وارد کنید.( برای مثال اسلامشهر و اسلام شهر , ۲ شهر متفاوت در سیستم حساب میشوند)'
        }),

        district: fields.text({ label: 'منطقه / محله' }),
        
        latitude: fields.number({ label: 'عرض جغرافیایی (Latitude)' , validation: { isRequired: true } }),
        longitude: fields.number({ label: 'طول جغرافیایی (Longitude)' , validation: { isRequired: true } }),
        
        
        floor: fields.number({ label: 'طبقه' }),
        totalFloors: fields.number({ label: 'تعداد کل طبقات' }),

        rooms: fields.number({ label: 'تعداد اتاق', validation: { min: 0 } }),

        yearBuilt: fields.number({ label: 'سال ساخت' }),


          buildingDirection: fields.select({
            label: 'جهت ساختمان',
            options: [
              { label: 'شمالی', value: 'شمالی' },
              { label: 'جنوبی', value: 'جنوبی' },
              { label: 'شرقی', value: 'شرقی' },
              { label: 'غربی', value: 'غربی' },
              { label: 'نامشخص', value: 'نامشخص' },
            ],
            defaultValue: 'جنوبی',
          }),

        hasParking: fields.checkbox({ label: 'پارکینگ' }),
        hasElevator: fields.checkbox({ label: 'آسانسور' }),
        hasStorage: fields.checkbox({ label: 'انباری' }),
        hasBalcony: fields.checkbox({ label: 'بالکن' }),



        // ==========================================
        // بخش دوم: سایر مشخصات تکمیلی (دسته‌بندی شده)
        // ==========================================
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



        // ==========================================
        // گالری و توضیحات
        // ==========================================
        images: fields.array(
          fields.image({
            label: 'فایل تصویر',
            // مسیر به صورت مستقیم داخل پوشه کُد آگهی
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

        

        // بخش ویرایشگر متن (MDX)
        content: fields.mdx({
          label: 'توضیحات تکمیلی',
          extension: 'md',
          options: {
            image: {
              // مسیر عکس‌های داخل متن، دقیقاً مشابه گالری
              directory: 'src/assets/image/properties',
              publicPath: '@/assets/image/properties',
            },
          },
        }),

      },
    }),
  },
});
