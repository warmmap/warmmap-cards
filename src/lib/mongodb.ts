import { MongoClient } from "mongodb";
const globalMongo = globalThis as typeof globalThis & { mongoPromise?: Promise<MongoClient> };
export async function database() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MongoDB is not configured");
  if (!globalMongo.mongoPromise) {
    globalMongo.mongoPromise = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 }).connect().catch(error => { globalMongo.mongoPromise = undefined; throw error; });
  }
  return (await globalMongo.mongoPromise).db(process.env.MONGODB_DB || "warmmap_cards");
}
