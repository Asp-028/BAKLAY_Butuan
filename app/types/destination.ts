export interface Destination {
  id: string
  name: string
  location: string
  category: string
  description: string
  image: string
  rating: number
  featured: boolean
  establishmentId: string | null
  isBookable: boolean

  // Optional presentation metadata.
  photos?: string[]
  placeholder?: string
}