import { CountUp, type CountUpOptions } from "countup.js";

const instances = new Map<HTMLElement, CountUp>();

export type CountUpElementOptions = Pick<
	CountUpOptions,
	| "startVal"
	| "decimalPlaces"
	| "duration"
	| "useGrouping"
	| "useIndianSeparators"
	| "useEasing"
	| "smartEasingThreshold"
	| "smartEasingAmount"
	| "separator"
	| "decimal"
	| "prefix"
	| "suffix"
	| "numerals"
	| "autoAnimate"
	| "autoAnimateDelay"
	| "autoAnimateOnce"
>;

function parseOptions(element: HTMLElement): CountUpElementOptions {
	const raw = element.dataset.countupOptions;

	if (!raw) {
		return {};
	}

	try {
		return JSON.parse(raw) as CountUpElementOptions;
	} catch (error) {
		console.error("[CountUp] Invalid options:", error);
		return {};
	}
}

function createCountUp(element: HTMLElement): CountUp | null {
	if (instances.has(element)) {
		return instances.get(element) ?? null;
	}

	const endValue = Number(element.dataset.countupEnd);

	if (!Number.isFinite(endValue)) {
		console.error(
			`[CountUp] Invalid end value: "${element.dataset.countupEnd}"`,
			element,
		);

		return null;
	}

	const countUp = new CountUp(
		element,
		endValue,
		parseOptions(element),
	);

	if (countUp.error) {
		console.error("[CountUp]", countUp.error, element);
		return null;
	}

	instances.set(element, countUp);

	return countUp;
}

export function initCountUps(root: ParentNode = document): void {
	const elements = root.querySelectorAll<HTMLElement>("[data-countup]");

	for (const element of elements) {
		const countUp = createCountUp(element);

		if (!countUp) {
			continue;
		}

		/*
		 * CountUp handles the animation itself when autoAnimate is enabled.
		 * Do not call start() in that case.
		 */
		const options = parseOptions(element);

		if (!options.autoAnimate) {
			countUp.start();
		}
	}
}

export function destroyCountUps(): void {
	for (const countUp of instances.values()) {
		countUp.onDestroy();
	}

	instances.clear();
}