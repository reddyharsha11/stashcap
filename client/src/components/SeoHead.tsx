import { useEffect } from 'react'

interface SeoHeadProps {
  title: string
  description?: string
  image?: string
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function SeoHead({ title, description, image }: SeoHeadProps) {
  useEffect(() => {
    document.title = title
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:type', 'website')
    if (description) {
      setMeta('name', 'description', description)
      setMeta('property', 'og:description', description)
    }
    if (image) {
      setMeta('property', 'og:image', image)
    }
  }, [title, description, image])

  return null
}
