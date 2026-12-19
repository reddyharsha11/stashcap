import { useEffect } from 'react'

interface SeoHeadProps {
  title: string
  description?: string
  image?: string
  canonicalPath?: string
}

export function SeoHead({ title, description, image, canonicalPath }: SeoHeadProps) {
  useEffect(() => {
    document.title = title
    const setMeta = (attr: 'name' | 'property', key: string, value?: string) => {
      if (!value) return
      let el = document.querySelector(`meta[${attr}="${key}"]`)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
      }
      el.setAttribute('content', value)
    }
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:image', image)

    if (canonicalPath) {
      let link = document.querySelector('link[rel="canonical"]')
      if (!link) {
        link = document.createElement('link')
        link.setAttribute('rel', 'canonical')
        document.head.appendChild(link)
      }
      link.setAttribute('href', `${window.location.origin}${canonicalPath}`)
    }
  }, [title, description, image, canonicalPath])

  return null
}
