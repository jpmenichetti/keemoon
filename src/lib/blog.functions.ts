import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchBlogPage, fetchBlogPost } from "./blog.server";

// Public: no sign-in. Both only ever return visible posts' public fields.
export const listBlogPosts = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ language: z.string().nullable(), page: z.number() }).parse(d))
  .handler(({ data }) => fetchBlogPage(data.language, data.page));

export const getBlogPost = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string() }).parse(d))
  .handler(({ data }) => fetchBlogPost(data.slug));
