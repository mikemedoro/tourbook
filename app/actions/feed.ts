"use server"

import { getFeedPage, type FeedPage } from "@/lib/queries/feed"

/** Next page of the signed-in feed: you and the people you follow. */
export async function loadMoreFeedShows(offset: number): Promise<FeedPage> {
  return getFeedPage("following", offset)
}

/** Next page of the Everyone view (and signed-out Discover): every public show. */
export async function loadMoreEveryoneShows(offset: number): Promise<FeedPage> {
  return getFeedPage("everyone", offset)
}
