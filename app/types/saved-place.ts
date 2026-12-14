export interface SavedPlace {
  id: string
  userId: string
  destinationId: string
  createdAt: string
}

export interface CreateSavedPlacePayload {
  userId: string
  destinationId: string
}