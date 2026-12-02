/** The public URL of a show photo in Supabase Storage, from its storage path. */
export function showPhotoUrl(storagePath: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/show-photos/${storagePath}`
}
