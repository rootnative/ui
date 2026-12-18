import data from './showcase.json'

/**
 * One pattern built from several components. The showcase is the example's
 * dynamic route: `app/showcase/[slug].tsx` exports one page per entry
 * through `generateStaticParams`, from this seeded list.
 */
export interface ShowcaseEntry {
  /** The route segment, `/showcase/<slug>`. */
  slug: string
  title: string
  /** One-line summary, also the page description. */
  description: string
  /** Catalog routes without the leading slash, in the order they are used. */
  components: string[]
}

/**
 * The address of the showcase list, with the final slash. The export writes
 * that route as `showcase/index.html`, and GitHub Pages sends `/showcase`
 * there with a 301. The canonical link, the breadcrumb and the links must
 * name the final address.
 */
export const SHOWCASE_PATH = '/showcase/'

export const showcaseEntries: ShowcaseEntry[] = data

export function findShowcase(slug: string | undefined) {
  return showcaseEntries.find((entry) => entry.slug === slug)
}
