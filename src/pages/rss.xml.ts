import rss from "@astrojs/rss";
import { getAllPosts } from "@/data/post";
import { getSiteData } from "@/data/site-data";

const siteData = getSiteData();


export const GET = async () => {
	const posts = await getAllPosts();

	return rss({
		title: siteData.siteMeta.title,
		description: siteData.siteMeta.description,
		site: import.meta.env.SITE,
		items: posts.map((post) => ({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.publishDate,
			link: `posts/${post.id}/`,
		})),
	});
};
