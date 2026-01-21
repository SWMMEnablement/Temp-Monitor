export interface IStorage {
  // Add storage methods as needed for the application
}

export class MemStorage implements IStorage {
  constructor() {
    // Initialize storage
  }
}

export const storage = new MemStorage();
