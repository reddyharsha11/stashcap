const videoModules = import.meta.glob('/src/assets/videos/*', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const imageModules = import.meta.glob('/src/assets/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

function findBySuffix(map: Record<string, string>, filename: string): string | undefined {
  const entry = Object.entries(map).find(([key]) => key.endsWith(`/${filename}`))
  return entry?.[1]
}

export const localMedia = {
  heroDesktopMp4: findBySuffix(videoModules, 'hero-desktop.mp4') || '',
  heroDesktopWebm: findBySuffix(videoModules, 'hero-desktop.webm') || '',
  heroMobileMp4: findBySuffix(videoModules, 'hero-mobile.mp4') || '',
  heroMobileWebm: findBySuffix(videoModules, 'hero-mobile.webm') || '',
  heroPoster: findBySuffix(videoModules, 'hero-poster.jpg') || '',
  creatorPortrait:
    findBySuffix(imageModules, 'creator.png') ||
    findBySuffix(imageModules, 'creator.webp') ||
    findBySuffix(imageModules, 'creator.jpg') ||
    ''
}
