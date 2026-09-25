import rss from "@astrojs/rss";
import { getAllPosts } from "@/data/post";
import infoData from "../../data/info.json";


export const GET = async () => {
	const posts = await getAllPosts();

	return rss({
		title: infoData.siteMeta.title,
		description: infoData.siteMeta.description,
		site: import.meta.env.SITE,
		items: posts.map((post) => ({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.publishDate,
			link: `posts/${post.id}/`,
		})),
	});
};
