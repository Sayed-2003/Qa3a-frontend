export function photoUrls(record) {
  const photos = record.images?.filter(Boolean)
  return photos?.length ? photos : record.image?.trim() ? [record.image.trim()] : []
}
