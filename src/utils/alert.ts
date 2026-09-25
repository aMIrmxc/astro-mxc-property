import Swal from 'sweetalert2';
// در صورت نیاز به استایل‌های پیش‌فرض خود کتابخانه (هرچند ما در CSS آن را کاستوم کردیم)
// import 'sweetalert2/dist/sweetalert2.min.css';

// 1. تنظیمات پاپ‌آپ پیش‌فرض (Modal)
export const Modal = Swal.mixin({
	customClass: {
		popup: 'swal2-custom-popup',
	},
	reverseButtons: true, // در فارسی دکمه تایید معمولا سمت چپ/راست متفاوت است
	showClass: {
		popup: 'animate__animated animate__fadeInDown animate__faster'
	},
	hideClass: {
		popup: 'animate__animated animate__fadeOutUp animate__faster'
	}
});

// 2. تنظیمات نوتیفیکیشن‌های کوچک (Toast)
export const Toast = Swal.mixin({
	toast: true,
	position: 'top',
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: (toast) => {
		toast.onmouseenter = Swal.stopTimer;
		toast.onmouseleave = Swal.resumeTimer;
	}
});

// 3. صدور خود Swal برای مواقعی که نیاز به کاستومایز کامل دارید
export default Swal;