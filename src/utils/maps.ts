import { lang, type SiteLang } from "@/data/settings";
import { getTranslations } from "@/i18n";

export interface MapLink {
	key: "googleMaps" | "neshan" | "balad" | "openStreetMap";
	label: string;
	href: string;
}

export function getMapEmbedUrl(lat: number, lng: number): string {
	return `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed&hl=${
		lang === "fa" ? "fa" : "en"
	}`;
}

export function getGoogleDirectionsUrl(lat: number, lng: number): string {
	return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

export function getMapLinks(lat: number, lng: number, targetLang: SiteLang = lang): MapLink[] {
	const labels = getTranslations(targetLang).propertyDetails.map;

	const links: MapLink[] = [
		{
			key: "googleMaps",
			label: labels.googleMaps,
			href: `https://www.google.com/maps?q=${lat},${lng}`,
		},
	];

	if (targetLang === "fa") {
		links.push(
			{
				key: "neshan",
				label: labels.neshan,
				href: `https://neshan.org/maps/@${lat},${lng},15z`,
			},
			{
				key: "balad",
				label: labels.balad,
				href: `https://balad.ir/location?latitude=${lat}&longitude=${lng}`,
			},
		);
	} else {
		links.push({
			key: "openStreetMap",
			label: labels.openStreetMap,
			href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
		});
	}

	return links;
}
