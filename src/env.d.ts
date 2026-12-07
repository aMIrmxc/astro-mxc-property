import type { Alpine } from "alpinejs";

declare module "@pagefind/default-ui" {
	declare class PagefindUI {
		constructor(arg: unknown);
	}
}

declare global {
	interface Window {
		Alpine: Alpine;
		jalalidatepicker?: JalaliDatePicker;
	}
}

/// <reference types="astro/client" />

interface JalaliDatePickerOptions {
	targetValueInput?: "attr" | string | HTMLElement;
	targetValueType?: "attr" | "gregorian";

	minDate?:
		| "attr"
		| {
				year: number;
				month: number;
				day: number;
		  };

	maxDate?:
		| "attr"
		| {
				year: number;
				month: number;
				day: number;
		  };

	date?: boolean;
	time?: boolean;
	persianDigits?: boolean;

	autoShow?: boolean;
	autoHide?: boolean;
	hideAfterChange?: boolean;
	hideAfterChangeWithTime?: boolean;

	showTodayBtn?: boolean;
	showEmptyBtn?: boolean;
	showCloseBtn?: boolean;
	showSelectTimeBtnAlways?: boolean;

	hasSecond?: boolean;

	position?: "left" | "right" | "center";
	zIndex?: number;

	topSpace?: number;
	bottomSpace?: number;
	overflowSpace?: number;

	mode?: "single" | "range" | "multiple";

	[key: string]: unknown;
}

interface JalaliDatePicker {
	startWatch(options?: JalaliDatePickerOptions): void;
	show(input: HTMLInputElement): void;
	hide(): void;
	updateOptions(options: JalaliDatePickerOptions): void;
}

declare module "@majidh1/jalalidatepicker";
declare module "@majidh1/jalalidatepicker/*";
declare module "@majidh1/jalalidatepicker/dist/jalalidatepicker.min.js";
